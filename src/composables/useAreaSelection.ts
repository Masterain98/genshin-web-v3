import type { AreaItem } from 'src/api/types'
import {
  area_first_child,
  area_first_top,
  area_list,
  area_selected_child,
  area_selected_top,
} from 'src/api/area'
import { easterEggKeyBind } from 'src/api/easter-egg'
import { opNonOfficialMsgShow } from 'src/api/operation'
import { query_area } from 'src/service/base_request'
import { useCounterStore } from 'src/stores/example-store'
import { onMounted, ref } from 'vue'

/** 地区与子地区的选择、显隐切换。 */
export function useAreaSelection() {
  const mainStore = useCounterStore()

  const areaSelectorShow = ref(false)
  const childAreaShow = ref(true)
  const childAreaHide = ref(false)

  easterEggKeyBind()

  onMounted(() => {
    // 查询地区信息
    query_area({
      isTraverse: true,
      parentId: -1,
    }).then((res) => {
      area_list.value = res.data.data || []
      mainStore.area_list = area_list.value
      area_selected_top.value = area_first_top.value
      changeArea(area_selected_top.value)
      areaSelectorShow.value = true
    })
  })

  // 切换地区选择器的显隐
  function switchAreaShow() {
    areaSelectorShow.value = !areaSelectorShow.value
    childAreaShow.value = false
    childAreaHide.value = false
    opNonOfficialMsgShow()
  }

  // 切换主地区的触发事件
  function changeArea(area: Partial<AreaItem>, autoCloseChild = false) {
    let resetChild = true
    if (
      area_selected_child.value?.code
      && area_selected_top.value.code === area.code
    ) {
      resetChild = false
    }
    area_selected_top.value = area
    mainStore.selected_area = area.name
    if (resetChild) {
      area_selected_child.value = area_first_child.value
      mainStore.selected_child_area = area_first_child.value
    }
    childAreaShow.value = true
    childAreaHide.value = false

    if (autoCloseChild && !resetChild) {
      switchAreaShow()
    }

    opNonOfficialMsgShow()
  }

  // 切换子地区的触发事件
  function changeChildArea(area: Partial<AreaItem>) {
    area_selected_child.value = area
    mainStore.selected_child_area = area
    areaSelectorShow.value = false
    opNonOfficialMsgShow()
  }

  // 子地区的显示隐藏
  function checkChildArea(e: boolean) {
    childAreaShow.value = e
    childAreaHide.value = !e
  }

  function getCssCode(code = '') {
    code = code || ''
    return code.replace(/:/gu, '_')
  }

  return {
    areaSelectorShow,
    childAreaShow,
    childAreaHide,
    switchAreaShow,
    changeArea,
    changeChildArea,
    checkChildArea,
    getCssCode,
  }
}
