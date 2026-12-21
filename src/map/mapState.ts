import type { ItemRecord, MapOptions } from 'src/types'
import { ref } from 'vue'
import { createMap, createMapTiles } from './map'

export const map = ref(null)

export const mapDom = ref(null)

export const mapTiles = ref(null)

export const mapOptions = ref<MapOptions>({})

export const mapBounds = ref([
  [0, 0],
  [0, 0],
])

export function drawMap(areaCode = '提瓦特-base0') {
  const mapConfig = createMapTiles(areaCode)
  // 配置尚未加载完成时 createMapTiles 返回 undefined，此时不能继续解引用，
  // 否则会抛 "Cannot read properties of undefined (reading 'tiles')" 中断初始化。
  if (!mapConfig) {
    return { redrawMap: false }
  }
  const tiles = mapConfig.tiles
  const tilesConfig = mapConfig.tilesConfig || {}
  const mapSettings = mapConfig.mapSettings || {}
  const mapMaxBounds = mapConfig.mapBounds || [
    [0, 0],
    [0, 0],
  ]
  const currentMapCode = mapOptions.value?.code || ''
  const newMapCode = tilesConfig.code || ''

  let redrawMap = false
  if (currentMapCode === newMapCode) {
    // 同一张底图，只需要切换视图
    const center = tilesConfig.settings?.center
    const zoom = tilesConfig.settings?.zoom
    if (center) {
      map.value?.flyTo(center, zoom)
      mapBounds.value = mapMaxBounds
    }
    redrawMap = false
  }
  else {
    // 不同底图，需要重绘地图
    clearLayers()
    removeMap()
    const { map: mapInstance, tiles: tilesInstance } = createMap(mapSettings, tiles)
    mapTiles.value = tilesInstance
    map.value = mapInstance
    mapBounds.value = mapMaxBounds
    clearSelectedItems()
    redrawMap = true
  }

  mapOptions.value = tilesConfig
  return { redrawMap }
}

export function removeMap() {
  map.value?.remove()
}

/** 图层映射 */
export const mapLayerMap = ref(new Map())

export function clearLayers() {
  for (const i of mapLayerMap.value?.values()) {
    map.value?.removeLayer(i)
  }
}

/** 已选择的物品 */
export const mapSelectedItems = ref<ItemRecord[]>([])

export function clearSelectedItems() {
  mapSelectedItems.value = []
}
