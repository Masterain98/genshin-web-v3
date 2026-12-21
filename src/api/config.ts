import type { PluginConfig, TilesConfig, WebMapConfig } from './types'
import { fetch_config } from 'src/service/config_request'
import { ref } from 'vue'

/** 地图页面配置 */
export const map_web_config = ref<WebMapConfig>({})

/** 地图瓦片配置 */
export const map_tiles_config = ref<Record<string, TilesConfig>>({})

/** 地图插件配置 */
export const map_plugin_config = ref<Record<string, PluginConfig>>({})

let configPromise = null

export function mapLoadConfig() {
  // 配置只加载一次，所有调用方共享同一个 promise。
  // 首次启动时 query_area 可能早于配置返回，地区 watcher 会复用这里的
  // promise 等待配置就绪，避免在 map_tiles_config 为空时创建地图。
  if (!configPromise) {
    configPromise = fetch_config().then((config) => {
      map_web_config.value = config?.webMap || {}
      map_tiles_config.value = config?.tiles || {}
      map_plugin_config.value = config?.plugins || {}
    })
  }
  return configPromise
}
