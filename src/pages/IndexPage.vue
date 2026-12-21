<!-- 地图主页 -->
<script setup lang="ts">
import * as L from 'leaflet'
import { createMap, map, mapDom, mapLayerMap } from 'src/api/map_obj'
import { createUrlTargetController } from 'src/api/url_target'
import { is_visitor_expired, quest_request, set_user_data } from 'src/service/user_request'
import { defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { set_Storage } from '../api/common'
import { map_plugin_config, mapLoadConfig } from '../api/config'
import {
  layer_mark,
  layer_register,
  layergroup_register,
  subgroup_register,
} from '../api/layer'
import { opIsOfficial } from '../api/operation'
import ExtraBtn from '../components/extra_btn.vue'
import ItemSelector from '../components/item_selector.vue'
import LevelSwitch from '../components/overlay/level_switch.vue'
import PopupWindow from '../components/popup_window.vue'
import { query_itemlayer_byid, query_itemlayer_infolist } from '../service/base_request'
import { useCounterStore } from '../stores/example-store'

const AreaSelector = defineAsyncComponent(
  () => import('../components/area_selector.vue'),
)

const route = useRoute()
const router = useRouter()
const mainStore = useCounterStore()

const loading = ref(false)
const icon_list = ref<any[]>([])
const item_list = ref<any[]>([])
const popup_window_show = ref(false)
const handle_layer = ref<any>(null)
const handle_layergroup = ref<any>(null)
const teleport_state = ref(false)
const opacity_state = ref(true)
const underground_opacity = ref(false)
const underground_show = ref(false)
const windowRef = ref<HTMLElement | null>(null)

// 非响应式运行时对象（原为 data 之外的动态属性）
let urlTarget: ReturnType<typeof createUrlTargetController> | undefined
let map_tiles: any
let teleport_group: any = null
const teleport_map = new Map<string, any>()
let BXGroup: any

function item_selector_callback(value: any[]) {
  icon_list.value = value
}

function get_itemicon(value: any) {
  const icon = icon_list.value.find(item => item.id == value.iconId)
  if (icon != undefined) {
    return icon.url
  }
  return 'https://assets.yuanshen.site/icons/-1.png'
}

// 切换点位的显隐
function switch_layergroup(value: any) {
  // 添加点位组
  if (value.type == 1) {
    // 如果没有点位缓存，则请求点位信息
    if (!mapLayerMap.value?.has(value.item.id)) {
      loading.value = true
      query_itemlayer_infolist({
        typeIdList: [],
        areaIdList: [],
        itemIdList: [value.item.id],
        getBeta: 0,
      }).then((res) => {
        const iconurl = get_itemicon(value.item)
        let layergroup
        if (
          value.item.typeIdList.includes(10)
          || value.item.typeIdList.includes(11)
        ) {
          layergroup = subgroup_register(
            BXGroup,
            res.data.data,
            iconurl,
          )
        }
        else {
          layergroup = layergroup_register(true, res.data.data, iconurl)
        }
        // 为每个点位绑定点击时弹出弹窗函数
        layergroup.eachLayer((layer) => {
          layer.bindPopup(windowRef.value, {
            offset: L.point(0, -35),
          })
          layer.on({
            popupopen: (layer) => {
              handle_layer.value = layer
              popup_window_show.value = true
              handle_layergroup.value = layergroup
            },
          })
          // 检测点位是否已被标记，若标记则为该点位着色
          const arr = JSON.parse(localStorage.getItem('marked_layers') || '[]')
          const layerid = layer.options.data.id
          if (arr.includes(layerid)) {
            layer_mark(layer)
          }
        })
        map.value?.addLayer(layergroup)
        mapLayerMap.value?.set(value.item.id, layergroup)
        loading.value = false
      })
      // 否则使用缓存，直接从点位组map对象中调取队应的点位组
    }
    else {
      const layergroup = mapLayerMap.value?.get(value.item.id)
      layergroup.eachLayer((layer) => {
        layer_mark(layer, 'on')
        const arr = JSON.parse(localStorage.getItem('marked_layers') || '[]')
        const layerid = layer.options.data.id
        if (arr.includes(layerid)) {
          layer_mark(layer)
        }
      })
      map.value?.addLayer(layergroup)
    }
    // 移除点位组
  }
  else {
    const layergroup = mapLayerMap.value?.get(value.item.id)
    map.value?.removeLayer(layergroup)
  }
}

// 刷新点位的状态
function refresh_layergroup() {
  loading.value = true
  for (const i of mapLayerMap.value?.keys()) {
    if (
      mainStore.selected_item_list.find(item => item.id == i)
      != undefined
    ) {
      const layergroup = mapLayerMap.value?.get(i)
      const arr = JSON.parse(localStorage.getItem('marked_layers') || '[]')
      layergroup.eachLayer((layer) => {
        layer_mark(layer, 'on')
        const layerid = layer.options.data.id
        if (arr.includes(layerid)) {
          layer_mark(layer)
        }
      })
      map.value?.addLayer(mapLayerMap.value?.get(i))
    }
  }
  loading.value = false
}

// 点位的计数功能
function mark_count() {
  if (localStorage.getItem('marked_layers') != null) {
    const arr = JSON.parse(localStorage.getItem('marked_layers') || '[]')
    query_itemlayer_byid({
      markerIdList: arr || [],
    }).then((res) => {
      for (const i of res.data.data) {
        for (const j of i.itemList) {
          if (j.count == 1) {
            if (!mainStore.layer_count.get(j.itemId)) {
              mainStore.layer_count.set(j.itemId, 1)
            }
            else {
              mainStore.layer_count.set(
                j.itemId,
                mainStore.layer_count.get(j.itemId)! + 1,
              )
            }
          }
        }
      }
      const count = JSON.stringify([...mainStore.layer_count])
      localStorage.setItem('marked_count', count)
    })
  }
}

// 弹窗的标记功能
function popup_callback(data: any[]) {
  const marklayer = handle_layergroup.value.getLayer(
    data[0].target._leaflet_id,
  )
  layer_mark(marklayer)
  const layerid = data[0].target.options.data.id
  const arr = JSON.parse(localStorage.getItem('marked_layers') || '[]')
  const index = arr.findIndex((item: unknown) => item == layerid)
  if (index == -1) {
    arr.push(layerid)
    localStorage.setItem('marked_layers', JSON.stringify(arr))
  }
  else {
    arr.splice(index, 1)
    localStorage.setItem('marked_layers', JSON.stringify(arr))
  }
  // 物品选择器的计数
  if (data[1]) {
    for (const i of data[0].target.options.data.itemList) {
      if (mainStore.layer_count.get(i.itemId)) {
        mainStore.layer_count.set(
          i.itemId,
          mainStore.layer_count.get(i.itemId)! + i.count,
        )
      }
      else {
        mainStore.layer_count.set(i.itemId, i.count)
      }
    }
  }
  else {
    for (const i of data[0].target.options.data.itemList) {
      mainStore.layer_count.set(
        i.itemId,
        mainStore.layer_count.get(i.itemId)! - i.count,
      )
    }
  }
  const count = JSON.stringify([...mainStore.layer_count])
  localStorage.setItem('marked_count', count)
  // 使用标记功能后，更新此节点的父级聚合点cluster信息
  updateClusterByMarker(data[0].target)
}

// 更新父级聚合点cluster信息
function updateClusterByMarker(marker: any) {
  let parent = marker.__parent
  while (parent) {
    const updateForCluster = parent.silentlyUpdate
    updateForCluster && updateForCluster()
    parent = parent.__parent
  }
}

// 关闭弹窗
function close_popup() {
  map.value?.closePopup()
}

// 查询并生成该地区的传送点
function teleport_layer_init() {
  if (teleport_group != null) {
    map.value?.removeLayer(teleport_group)
  }
  if (
    !teleport_map.has(`${mainStore.selected_child_area.name}`)
  ) {
    // 若无缓存，则从传送点位列表中找到所有传送点位类，由于传送点位有不同的类型（锚点/秘境），需要为不同的点位类型建立不同的对象
    loading.value = true
    const item_list = []
    const icon_list: any[] = []
    for (const i of mainStore.teleport_list) {
      item_list.push(i.id)
      icon_list.push({
        itemId: i.id,
        itemName: i.name,
        iconurl: get_itemicon(i),
      })
    }
    const layergroup = layergroup_register(false)
    // 生成传送点位列表
    query_itemlayer_infolist({
      typeIdList: [],
      areaIdList: [],
      itemIdList: item_list,
      getBeta: 0,
    }).then((res) => {
      for (const i of res.data.data) {
        let iconurl = 'https://assets.yuanshen.site/icons/-1.png'
        let iconname = 'off'
        for (const x of i.itemList) {
          const icon_item = icon_list.find(item => item.itemId == x.itemId)
          if (icon_item) {
            iconurl = icon_list.find(
              item => item.itemId == x.itemId,
            )!.iconurl
            iconname = icon_list.find(
              item => item.itemId == x.itemId,
            )!.itemName
            const marker = layer_register(i, iconurl, iconname)
            layergroup.addLayer(marker)
          }
          else if (!icon_item && i.itemList.length == 1) {
            const marker = layer_register(i, iconurl, iconname)
            layergroup.addLayer(marker)
          }
        }
      }
      layergroup.eachLayer((layer) => {
        layer.bindPopup(windowRef.value, {
          offset: L.point(0, 7),
        })
        layer.on({
          popupopen: (layer) => {
            handle_layer.value = layer
            popup_window_show.value = true
            handle_layergroup.value = layergroup
          },
        })
      })
      teleport_map.set(
        `${mainStore.selected_child_area.name}`,
        layergroup,
      )
      teleport_group = layergroup
      map.value?.addLayer(teleport_group)
      loading.value = false
    })
  }
  else {
    map.value?.removeLayer(teleport_group)
    teleport_group = teleport_map.get(
      `${mainStore.selected_child_area.name}`,
    )
    map.value?.addLayer(teleport_group)
  }
}

// 切换传送点位显隐
function teleport_switch() {
  teleport_state.value = !teleport_state.value
  if (teleport_state.value) {
    teleport_layer_init()
  }
  else {
    map.value?.removeLayer(teleport_group)
  }
}

// 读取存档数据
function load_savedata(data: any) {
  localStorage.setItem('marked_layers', JSON.stringify([]))
  const local_data = new Set(
    JSON.parse(localStorage.getItem('marked_layers') || '[]'),
  )
  let save_data = JSON.parse(data.files.Data_KYJG.content)
  for (const i in save_data) {
    save_data[i] = parseInt(save_data[i])
  }
  save_data = new Set(save_data)
  const new_data = Array.from(new Set([
    ...local_data,
    ...save_data,
  ]))
  localStorage.setItem('marked_layers', JSON.stringify(new_data))
  refresh_layergroup()
  localStorage.setItem('marked_count', JSON.stringify([]))
  mainStore.layer_count = new Map()
  mark_count()
}

// 切换地图的加载状态
function toggle_loading() {
  loading.value = !loading.value
}

// 切换点位的显隐状态
function opacity_switch() {
  opacity_state.value = !opacity_state.value
  document.documentElement.style.setProperty(
    '--opacity',
    String(opacity_state.value ? 1 : 0.3),
  )
  const layers = document.getElementsByClassName('leaflet-shadow-pane')
  const imgs = document.getElementsByClassName('leaflet-marker-pane')
  if (!opacity_state.value) {
    layers[0].className = `${layers[0].className} opacity_on`
    imgs[0].className = `${imgs[0].className} opacity_on`
  }
  else {
    layers[0].className = layers[0].className.replace(/opacity_on/g, '')
    imgs[0].className = imgs[0].className.replace(/opacity_on/g, '')
  }
}

// 切换分层点位的显隐状态
function underground_opacity_switch() {
  underground_opacity.value = !underground_opacity.value
  const layers = document.getElementsByClassName('leaflet-shadow-pane')
  const imgs = document.getElementsByClassName('leaflet-marker-pane')
  if (underground_opacity.value) {
    layers[0].className = `${layers[0].className} underground_on`
    imgs[0].className = `${imgs[0].className} underground_on`
  }
  else {
    layers[0].className = layers[0].className.replace(
      /underground_on/g,
      '',
    )
    imgs[0].className = imgs[0].className.replace(/underground_on/g, '')
  }
}

onMounted(() => {
  // 在 router.push("/") 清掉 query 之前把参数交给定位控制器
  urlTarget = createUrlTargetController({
    getPopupDom: () => windowRef.value!,
    getItemIcon: item => get_itemicon(item),
    onPopupOpen: (e, layergroup) => {
      handle_layer.value = e
      popup_window_show.value = true
      handle_layergroup.value = layergroup
    },
    setLoading: (value) => {
      loading.value = value
    },
  })
  urlTarget.apply(route.query)
  mapLoadConfig().then(() => {
    // 生成地图和点位组map对象
    createMap()
    // 获取地图背景所属的对象
    map.value?.eachLayer((layer) => {
      map_tiles = layer
    })
    teleport_group = null
    BXGroup = L.markerClusterGroup({
      maxClusterRadius(e) {
        let radius = 5
        const radius_map = new Map([
          [0, 100],
          [-1, 80],
          [-2, 55],
          [-3, 25],
          [-4, 15],
        ])
        if (radius_map.has(e)) {
          radius = radius_map.get(e)!
          return radius
        }
        return radius
      },
      iconUrl: 'https://assets.yuanshen.site/icons/26.png',
    }).addTo(map.value)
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
    // 回调时，记录用户的code
    if (route.query.code != undefined) {
      set_Storage('_gitee_usercode', route.query.code)
      router.push('/')
    }
    opacity_switch()
    mark_count()
  })

  setInterval(() => {
    if (is_visitor_expired()) {
      quest_request().then((res) => {
        const response = res as { data?: any } | undefined
        set_user_data(response?.data || {})
      })
    }
  }, 300e3)
})

watch(() => mainStore.selected_area, (val) => {
  sessionStorage.setItem('area', val)
})

watch(() => mainStore.selected_child_area, (val, oldval) => {
  // 首次启动时 query_area 可能早于配置接口返回，此时 map_tiles_config
  // 仍为空，直接 createMap 会抛错。等配置就绪后再建图，并取最新地区。
  mapLoadConfig().then(() => {
    const area = mainStore.selected_child_area || val
    const plugin_config = (map_plugin_config.value || {})[area?.code]
    const plugin_extra = (plugin_config as any)?.extra || []
    const plugin_extra_ug = plugin_extra.includes('underground')
    underground_show.value = !!plugin_extra_ug

    const { redrawMap } = createMap(area?.code)
    if (redrawMap && BXGroup) {
      BXGroup.addTo(map.value)
    }

    if (underground_show.value) {
      map.value?.eachLayer((layer) => {
        map_tiles = layer
      })
    }
    else {
      if (underground_opacity.value) {
        underground_opacity_switch()
      }
    }
    // 底图就绪后处理 URL 定位参数（内部保证只执行一次）
    urlTarget?.apply()
  })
})

watch(() => mainStore.changeitem, (val) => {
  switch_layergroup(val!)
})

watch(() => mainStore.teleport_list, () => {
  if (teleport_state.value) {
    teleport_layer_init()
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
      @callback="item_selector_callback"
      @refresh="refresh_layergroup"
    />
    <!-- 地图上点位的弹窗 -->
    <div v-show="popup_window_show" id="popup_window" ref="windowRef">
      <PopupWindow
        :layer="handle_layer"
        @callback="popup_callback"
        @close="close_popup"
      />
    </div>
    <!-- 左下侧各种开关 -->
    <div class="switch_list">
      <div class="switch row items-center">
        <div
          class="switch_btn"
          :class="{ on: teleport_state }"
          @click="teleport_switch"
        />
        <div class="text">
          传送点位
        </div>
      </div>
      <div class="switch row items-center">
        <div
          class="switch_btn"
          :class="{ on: opacity_state }"
          @click="opacity_switch"
        />
        <div class="text">
          标记点位
        </div>
      </div>
      <div v-if="underground_show" class="underground_toggle">
        <div class="switch row items-center">
          <div
            class="switch_btn"
            :class="{ on: underground_opacity }"
            @click="underground_opacity_switch"
          />
          <div class="text">
            仅显示分层点位
          </div>
        </div>
      </div>
    </div>
    <!-- 左上侧各种开关 -->
    <ExtraBtn @load="load_savedata" @loading="toggle_loading" />
    <div class="area_components">
      <LevelSwitch :area="mainStore.selected_child_area || {}" />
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
@import "../css/area_component.scss";
.map_containor {
  position: relative;
}
</style>
