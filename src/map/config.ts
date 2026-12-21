import type { PluginConfig, TilesConfig, WebMapConfig } from 'src/types'
import { fetchConfig } from 'src/service/configRequest'
import { ref } from 'vue'

/** 地图页面配置 */
export const mapWebConfig = ref<WebMapConfig>({})

/** 地图瓦片配置 */
export const mapTilesConfig = ref<Record<string, TilesConfig>>({})

/** 地图插件配置 */
export const mapPluginConfig = ref<Record<string, PluginConfig>>({})

let configPromise = null

export function mapLoadConfig() {
  // 配置只加载一次，所有调用方共享同一个 promise。
  // 首次启动时 queryArea 可能早于配置返回，地区 watcher 会复用这里的
  // promise 等待配置就绪，避免在 mapTilesConfig 为空时创建地图。
  if (!configPromise) {
    configPromise = fetchConfig().then((config) => {
      mapWebConfig.value = config?.webMap || {}
      mapTilesConfig.value = config?.tiles || {}
      mapPluginConfig.value = config?.plugins || {}
    })
  }
  return configPromise
}
