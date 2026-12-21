import type { AreaItem } from 'src/api/types'
import {
  areaFirstChild,
  areaFirstTop,
  areaList,
  areaSelectedChild,
  areaSelectedTop,
} from 'src/api/area'
import { easterEggKeyBind } from 'src/api/easterEgg'
import { opNonOfficialMsgShow } from 'src/api/operation'
import { queryArea } from 'src/service/baseRequest'
import { useAreaStore } from 'src/stores/areaStore'
import { onMounted, ref } from 'vue'

/** 地区与子地区的选择、显隐切换。 */
export function useAreaSelection() {
  const areaStore = useAreaStore()

  const areaSelectorShow = ref(false)
  const childAreaShow = ref(true)
  const childAreaHide = ref(false)

  easterEggKeyBind()

  onMounted(() => {
    // 查询地区信息
    queryArea({
      isTraverse: true,
      parentId: -1,
    }).then((res) => {
      areaList.value = res.data.data || []
      areaStore.areaList = areaList.value
      areaSelectedTop.value = areaFirstTop.value
      changeArea(areaSelectedTop.value)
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
      areaSelectedChild.value?.code
      && areaSelectedTop.value.code === area.code
    ) {
      resetChild = false
    }
    areaSelectedTop.value = area
    areaStore.selectedArea = area.name
    if (resetChild) {
      areaSelectedChild.value = areaFirstChild.value
      areaStore.selectedChildArea = areaFirstChild.value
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
    areaSelectedChild.value = area
    areaStore.selectedChildArea = area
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
