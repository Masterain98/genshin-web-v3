<!-- 物品选择器 -->
<script setup lang="ts">
import type { ItemRecord } from 'src/api/types'
import axios from 'axios'
import _ from 'lodash'
import { areaSelectorDom } from 'src/api/area'
import { clearLayers, mapSelectedItems } from 'src/api/map_obj'
import { opNonOfficialMsgShow } from 'src/api/operation'
import { onMounted, ref, watch } from 'vue'
import {
  query_iconlist,
  query_itemlist,
  query_type,
} from '../service/base_request'
import { useCounterStore } from '../stores/example-store'

const emit = defineEmits<{
  callback: [value: unknown[]]
  refresh: []
}>()

const BASE_URL = import.meta.env.BASE_URL

const mainStore = useCounterStore()

const selected_item_list = mapSelectedItems
const icon_list = ref<Record<string, any>[]>([])
const icon_list_map = ref(new Map<string | number, string>())
const selector_type = ref(false)
const selected_type = ref(0)
const type_list = ref<Record<string, any>[]>([])
const type_list_map = ref(new Map<string, Record<string, any>>())
const chest_type = ref(10)
const item_loading = ref(false)
const item_list_map = ref(new Map())
const item_list = ref<Record<string | number, ItemRecord[]>>({})
const teleport_list = ref<ItemRecord[]>([])

let typeListReady: Promise<unknown> | undefined

onMounted(() => {
  item_loading.value = true
  typeListReady = axios
    .all([
      // 查询所有物品图标
      query_iconlist({
        iconIdList: [],
        typeIdList: [],
        current: 0,
        size: 9999,
      }),
      // 查询所有分类
      query_type(1, {
        current: 1,
        typeIdList: [],
        size: 9999,
      }),
    ])
    .then(
      axios.spread((res1, res2) => {
        icon_list.value = res1.data.data.record
        emit('callback', icon_list.value)
        for (const i of res2.data.data.record) {
          if (i.specialFlag != 1) {
            type_list.value.push(i)
            type_list_map.value.set(i.name, {
              ...i,
              fold: false,
            })
          }
        }
        item_loading.value = false
        icon_list_cache()
      }),
    )
})

// 切换下拉项的函数
function get_item_fold(item: Record<string, any>) {
  if (type_list.value.length != 0) {
    return type_list_map.value.get(item.name)?.fold
  }
}

// 切换下拉项的函数
function switch_item_fold(item: Record<string, any>) {
  const fold = type_list_map.value.get(item.name)?.fold
  const entry = type_list_map.value.get(item.name)
  if (entry) {
    entry.fold = !fold
  }
}

// 改变宝箱状态
function change_chest_type() {
  get_itemlist(mainStore.selected_child_area.id)
}

// 查询类型下属的物品列表
async function get_itemlist(areaid: number) {
  item_loading.value = true
  await query_itemlist({
    typeIdList: [],
    areaIdList: [areaid],
    current: 0,
    size: 9999,
    sort: ['sortIndex-'],
  }).then((res) => {
    teleport_list.value = []
    item_loading.value = false
    for (const i of type_list.value) {
      if (i.id != 9) {
        item_list.value[i.id] = []
      }
      else {
        item_list.value[10] = []
        item_list.value[11] = []
      }
    }
    for (const i of res.data.data.record) {
      for (const j of i.typeIdList) {
        if (i.specialFlag != 1) {
          item_list.value[j]?.push(i)
        }
      }
      if (i.specialFlag == 1) {
        teleport_list.value.push(i)
      }
    }
    mainStore.teleport_list = teleport_list.value
  })
}

// 查询物品类型对应的图标
function get_itemicon(value: Record<string, any>) {
  if (!icon_list_map.value.has(value.iconId)) {
    icon_list_map.value.set(
      value.iconId,
      'https://assets.yuanshen.site/icons/-1.png',
    )
  }
  return icon_list_map.value.get(value.iconId)
}

// 添加物品选项
function insert_selected_item(value: ItemRecord) {
  // 宝箱的两种属性是互斥的，只能选择其中一种
  if (value.typeIdList.includes(10)) {
    const array = []
    for (const i of mapSelectedItems.value) {
      if (i.typeIdList.includes(11) == false) {
        array.push(i)
      }
    }
    mapSelectedItems.value = array
  }
  else if (value.typeIdList.includes(11)) {
    const array = []
    for (const i of mapSelectedItems.value) {
      if (i.typeIdList.includes(10) == false) {
        array.push(i)
      }
    }
    mapSelectedItems.value = array
  }
  // 将已选项添加进数组
  const index = mapSelectedItems.value.findIndex(
    item => item.id == value.id,
  )
  if (index == -1) {
    value.area = mainStore.selected_child_area.name
    mapSelectedItems.value.push(value)
    mainStore.changeitem = {
      item: value,
      type: 1,
    }
  }
  else {
    mainStore.changeitem = {
      item: _.cloneDeep(mapSelectedItems.value[index]),
      type: 0,
    }
    mapSelectedItems.value.splice(index, 1)
  }
  mainStore.selected_item_list = mapSelectedItems.value
  if (value.typeIdList.includes(10) || value.typeIdList.includes(11)) {
    emit('refresh')
  }
  opNonOfficialMsgShow()
}

// 清除所有已选项
function closeall() {
  mapSelectedItems.value = []
  clearLayers()
  opNonOfficialMsgShow()
}

// 图片路径映射表
function icon_list_cache() {
  icon_list.value.forEach(({ id, url }) => {
    icon_list_map.value.set(id, url)
  })
}

// 图片加载异常处理
function handle_item_icon_error(value: Record<string, any>) {
  icon_list_map.value.set(
    value.iconId,
    'https://assets.yuanshen.site/icons/-1.png',
  )
}

// 隐藏无可选性的分类
function check_item_length(item: Record<string, any>) {
  if (item.id != 9) {
    if (
      item_list.value[item.id] == undefined
      || item_list.value[item.id].length == 0
    ) {
      return false
    }
  }
  return true
}

// 计算计数的点位数量，反映到物品选择器上
function count_layer(item: Record<string, any>) {
  if (mainStore.layer_count.get(item.id)) {
    return mainStore.layer_count.get(item.id)
  }
  return 0
}

watch(() => mainStore.selected_child_area, (val) => {
  // 首次启动时地区可能早于分类列表就绪，get_itemlist 依赖 type_list
  // 初始化 item_list，故等分类列表加载完成后再按地区查询物品
  if (typeListReady) {
    typeListReady.then(() => get_itemlist(val.id))
  }
  else {
    get_itemlist(val.id)
  }
})
</script>

<template>
  <div class="item_selector" :class="{ off: selector_type }">
    <div class="item_selector_main">
      <!-- 折叠按钮 -->
      <div class="fold_btn" @click="selector_type = !selector_type">
        <div class="fold_btn_arrow" :class="{ on: selector_type }" />
      </div>
      <!-- 选择器的背景 -->
      <div class="item_selector_container">
        <div class="item_selector_header" />
        <div class="item_selector_body" />
        <div class="item_selector_footer" />
      </div>
      <!-- 选择器的内容 -->
      <div class="item_selector_list_container_background" />
      <div class="item_selector_list_container">
        <q-scroll-area
          style="height: 100%; width: 100%"
          :thumb-style="{
            width: '2rem',
            right: '4rem',
          }"
          :bar-style="{
            borderRadius: '1rem',
            backgroundColor: '#DDD8D3',
          }"
        >
          <div
            v-for="(item, index) in type_list"
            v-show="check_item_length(item)"
            :key="index"
            class="item_selector_item"
          >
            <!-- 标题项 -->
            <div
              class="item_header row items-center justify-between"
              @click="switch_item_fold(item)"
            >
              <div class="row items-center">
                <q-img
                  :src="`${BASE_URL}imgs/itemicon_${item.name}.png`"
                  style="width: 32rem; height: 32rem; margin-left: 12rem"
                />
                <span class="item_name">{{ item.name }}</span>
              </div>
              <div
                class="item_fold_btn"
                :class="{ on: get_item_fold(item) }"
              />
            </div>
            <!-- 下拉项 -->
            <q-slide-transition>
              <div v-if="get_item_fold(item)" class="item_body row">
                <div v-if="item.name == '宝箱'" class="col-12 q-pa-sm">
                  <q-btn-toggle
                    v-model="chest_type"
                    dense
                    padding="8rem"
                    color="toggle_btn_color"
                    toggle-color="toggle_btn_toggle_color"
                    text-color="toggle_btn_text_color"
                    unelevated
                    style="font-family: HYWH"
                    :options="[
                      { label: '宝箱品质', value: 10 },
                      { label: '宝箱形式', value: 11 },
                    ]"
                  />
                </div>
                <div
                  v-for="(i, index) in item_list[
                    item.id == 9 ? chest_type : item.id
                  ]"
                  :key="index"
                  class="item_option row"
                  :class="{
                    on:
                      selected_item_list.find((item) => item.id == i.id)
                      != undefined,
                  }"
                  @click="insert_selected_item(i)"
                >
                  <div class="item_option_avatar">
                    <q-img
                      :src="get_itemicon(i)"
                      style="
                        width: 40rem;
                        height: 40rem;
                        vertical-align: initial;
                      "
                      referrerpolicy="no-referrer"
                      @error="handle_item_icon_error(i)"
                    />
                  </div>
                  <div class="col" style="height: 100%; position: relative">
                    <span class="item_option_title ellipsis">
                      {{ i.name }}
                    </span>
                    <span class="item_option_count ellipsis">
                      {{ count_layer(i) }}/{{ i.count }}
                    </span>
                    <span class="item_option_progress">
                      <span
                        class="item_option_progress_bar"
                        :style="{
                          width: `${(count_layer(i) / i.count) * 100}%`,
                        }"
                      />
                    </span>
                  </div>
                </div>
              </div>
            </q-slide-transition>
          </div>
        </q-scroll-area>
        <q-inner-loading :showing="item_loading">
          <q-spinner-gears size="50rem" color="primary" />
        </q-inner-loading>
      </div>
      <div class="item_selected_wrapper">
        <!-- 已选项 -->
        <div v-if="selected_item_list.length !== 0" class="item_selected_bar">
          <div class="close-all" @click="closeall">
            <q-tooltip
              anchor="center left"
              self="center right"
              :offset="[10, 10]"
              transition-show="jump-left"
              transition-hide="jump-right"
            >
              清除所有
            </q-tooltip>
          </div>
          <div class="item_list">
            <q-scroll-area
              style="height: 100%; width: 100%"
              :thumb-style="{ background: 'none' }"
            >
              <div
                v-for="(item, index) in selected_item_list"
                :key="index"
                class="item"
                @click="insert_selected_item(item)"
              >
                <div class="item_close" />
                <q-img
                  :src="get_itemicon(item)"
                  style="width: 48rem; height: 48rem; margin: 1rem"
                  referrerpolicy="no-referrer"
                  @error="handle_item_icon_error(item)"
                />
                <q-tooltip
                  anchor="center left"
                  self="center right"
                  :offset="[10, 10]"
                  transition-show="jump-left"
                  transition-hide="jump-right"
                >
                  {{ item.area }}-{{ item.name }}
                </q-tooltip>
              </div>
            </q-scroll-area>
          </div>
        </div>
        <!-- 地区选择器（远程挂载） -->
        <div ref="areaSelectorDom" class="area_selector_foreign" />
      </div>
    </div>
  </div>
</template>
