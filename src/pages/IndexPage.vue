<!-- 地图主页 -->
<script setup lang="ts">
import { createMap, map, mapDom } from 'src/api/mapObj'
import { createUrlTargetController } from 'src/api/urlTarget'
import { isVisitorExpired, questRequest, setUserData } from 'src/service/userRequest'
import { defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { setStorage } from '../api/common'
import { mapLoadConfig, mapPluginConfig } from '../api/config'
import { opIsOfficial } from '../api/operation'
import ExtraBtn from '../components/extraBtn.vue'
import ItemSelector from '../components/itemSelector.vue'
import LevelSwitch from '../components/overlay/levelSwitch.vue'
import PopupWindow from '../components/popupWindow.vue'
import { useMapLayer } from '../hooks/useMapLayer'
import { useMapPopup } from '../hooks/useMapPopup'
import { useCounterStore } from '../stores/exampleStore'

const AreaSelector = defineAsyncComponent(
  () => import('../components/areaSelector.vue'),
)

const route = useRoute()
const router = useRouter()
const mainStore = useCounterStore()
const windowRef = ref<HTMLElement | null>(null)

const popup = useMapPopup()
const {
  popupWindowShow,
  handleLayer,
  openPopup,
  closePopup,
} = popup
const {
  loading,
  teleportState,
  opacityState,
  undergroundOpacity,
  undergroundShow,
  setIconList,
  getItemIcon,
  switchLayergroup,
  refreshLayergroup,
  markCount,
  popupCallback,
  teleportLayerInit,
  teleportSwitch,
  loadSavedata,
  toggleLoading,
  opacitySwitch,
  undergroundOpacitySwitch,
  initBxGroup,
  getBxGroup,
  syncMapTiles,
} = useMapLayer({ popup, windowRef })

// 非响应式运行时对象
let urlTarget: ReturnType<typeof createUrlTargetController> | undefined

onMounted(() => {
  // 在 router.push("/") 清掉 query 之前把参数交给定位控制器
  urlTarget = createUrlTargetController({
    getPopupDom: () => windowRef.value!,
    getItemIcon: item => getItemIcon(item),
    onPopupOpen: (e, layergroup) => {
      openPopup(e, layergroup)
    },
    setLoading: (value) => {
      loading.value = value
    },
  })
  urlTarget.apply(route.query)
  mapLoadConfig().then(() => {
    // 生成地图和点位组 map 对象
    createMap()
    // 获取地图背景所属的对象
    syncMapTiles()
    initBxGroup()
    // 点位缓存
    if (localStorage.getItem('marked_layers') == null) {
      localStorage.setItem('marked_layers', JSON.stringify([]))
    }
    if (localStorage.getItem('marked_timelayers') == null) {
      localStorage.setItem('marked_timelayers', JSON.stringify({}))
    }
    if (localStorage.getItem('marked_count') == null) {
      localStorage.setItem('marked_count', JSON.stringify([]))
    }
    // 回调时，记录用户的 code
    if (route.query.code != undefined) {
      setStorage('_gitee_usercode', route.query.code)
      router.push('/')
    }
    opacitySwitch()
    markCount()
  })

  setInterval(() => {
    if (isVisitorExpired()) {
      questRequest().then((res) => {
        const response = res as { data?: any } | undefined
        setUserData(response?.data || {})
      })
    }
  }, 300e3)
})

watch(() => mainStore.selectedArea, (val) => {
  sessionStorage.setItem('area', val)
})

watch(() => mainStore.selectedChildArea, (val, oldval) => {
  // 首次启动时 queryArea 可能早于配置接口返回，此时 mapTilesConfig
  // 仍为空，直接 createMap 会抛错。等配置就绪后再建图，并取最新地区。
  mapLoadConfig().then(() => {
    const area = mainStore.selectedChildArea || val
    const pluginConfig = (mapPluginConfig.value || {})[area?.code]
    const pluginExtra = (pluginConfig as any)?.extra || []
    const pluginExtraUg = pluginExtra.includes('underground')
    undergroundShow.value = !!pluginExtraUg

    const { redrawMap } = createMap(area?.code)
    const bxGroup = getBxGroup()
    if (redrawMap && bxGroup) {
      bxGroup.addTo(map.value)
    }

    if (undergroundShow.value) {
      syncMapTiles()
    }
    else {
      if (undergroundOpacity.value) {
        undergroundOpacitySwitch()
      }
    }
    // 底图就绪后处理 URL 定位参数（内部保证只执行一次）
    urlTarget?.apply()
  })
})

watch(() => mainStore.changeItem, (val) => {
  switchLayergroup(val!)
})

watch(() => mainStore.teleportList, () => {
  if (teleportState.value) {
    teleportLayerInit()
  }
})
</script>

<template>
  <q-layout class="main">
    <!-- 地图容器 -->
    <div class="map_overlay" />
    <div class="map_containor">
      <div class="stars" />
      <div class="twinkling" />
      <div
        id="map"
        ref="mapDom"
        :class="!opIsOfficial ? 'non-official' : ''"
      />
    </div>
    <!-- 地区选择器 -->
    <AreaSelector />
    <!-- 物品筛选器 -->
    <ItemSelector
      @callback="setIconList"
      @refresh="refreshLayergroup"
    />
    <!-- 地图上点位的弹窗 -->
    <div v-show="popupWindowShow" id="popup_window" ref="windowRef">
      <PopupWindow
        :layer="handleLayer"
        @callback="popupCallback"
        @close="closePopup"
      />
    </div>
    <!-- 左下侧各种开关 -->
    <div class="switch_list">
      <div class="switch row items-center">
        <div
          class="switch_btn"
          :class="{ on: teleportState }"
          @click="teleportSwitch"
        />
        <div class="text">
          传送点位
        </div>
      </div>
      <div class="switch row items-center">
        <div
          class="switch_btn"
          :class="{ on: opacityState }"
          @click="opacitySwitch"
        />
        <div class="text">
          标记点位
        </div>
      </div>
      <div v-if="undergroundShow" class="underground_toggle">
        <div class="switch row items-center">
          <div
            class="switch_btn"
            :class="{ on: undergroundOpacity }"
            @click="undergroundOpacitySwitch"
          />
          <div class="text">
            仅显示分层点位
          </div>
        </div>
      </div>
    </div>
    <!-- 左上侧各种开关 -->
    <ExtraBtn @load="loadSavedata" @loading="toggleLoading" />
    <div class="area_components">
      <LevelSwitch :area="mainStore.selectedChildArea || {}" />
    </div>
    <q-inner-loading :showing="loading" style="z-index: 2000">
      <q-spinner-gears size="50rem" color="primary" />
    </q-inner-loading>
  </q-layout>
</template>

<style lang="scss">
@import url("https://yuanshen.site/css/background.css");
@import "../css/map.scss";
@import "../css/selector.scss";
@import "../css/areaComponent.scss";
.map_containor {
  position: relative;
}
</style>
