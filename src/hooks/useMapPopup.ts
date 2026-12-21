import { map } from 'src/map/mapState'
import { ref } from 'vue'

/** 地图点位弹窗的显隐与当前点位状态。 */
export function useMapPopup() {
  const popupWindowShow = ref(false)
  const handleLayer = ref<any>(null)
  const handleLayergroup = ref<any>(null)

  // 弹窗打开时记录当前点位与点位组，供弹窗内容与标记功能使用
  function openPopup(layer: any, layergroup: any) {
    handleLayer.value = layer
    popupWindowShow.value = true
    handleLayergroup.value = layergroup
  }

  // 关闭地图弹窗
  function closePopup() {
    map.value?.closePopup()
  }

  return {
    popupWindowShow,
    handleLayer,
    handleLayergroup,
    openPopup,
    closePopup,
  }
}
