import type * as L from 'leaflet'

/**
 * 运行时挂载到 Leaflet 上的插件类型补充。
 * markercluster 使用仓库内源码副本，subgroup / TileLayer.T 也由插件在运行时注入，
 * @types/leaflet 不覆盖这些 API。这里只声明本项目实际用到的形状。
 */

declare module 'leaflet' {
  interface MarkerOptions {
    /** 点位绑定的业务数据，由 layer_register 注入 */
    data?: { id: number | string, position?: string, [key: string]: unknown }
    [key: string]: unknown
  }

  interface MarkerClusterGroupOptions extends LayerOptions {
    iconUrl?: string
    maxClusterRadius?: number | ((zoom: number) => number)
    [key: string]: unknown
  }

  interface MarkerClusterGroup extends FeatureGroup {
    addLayers: (layers: Layer[]) => this
    getAllChildMarkers: () => Marker[]
    spiderfy: () => void
    zoomToShowLayer: (layer: Layer, callback?: () => void) => void
  }

  function markerClusterGroup(options?: MarkerClusterGroupOptions): MarkerClusterGroup

  namespace featureGroup {
    function subGroup(parentGroup: LayerGroup, layers?: Layer[]): FeatureGroup
  }

  namespace TileLayer {
    // 插件通过 L.TileLayer.extend 动态生成的构造器，赋到 L.TileLayer.T 上
    let T: typeof TileLayer
  }
}

/** 聚合点位上由 markercluster 注入的内部字段 */
export interface ClusterMarker extends L.Marker {
  _icon?: HTMLElement
  _popup?: L.Popup
  __parent?: ClusterMarker
  spiderfy?: () => void
  getAllChildMarkers?: () => ClusterMarker[]
}
