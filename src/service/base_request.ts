import type { Method } from 'axios'
import { get_Cookies } from '../api/common'
import { api } from '../boot/axios'
import { get_user_token } from './user_request'

const IS_TOY_BUILD = process.env.TOY_BUILD === 'true'

function read_token() {
  return IS_TOY_BUILD
    ? get_user_token()
    : get_Cookies('_yuanshen_map_usertoken')
}

function default_request(url: string, data: unknown, method: Method = 'post') {
  return api({
    method,
    url,
    data: JSON.stringify(data),
    transformRequest: (data) => {
      if (read_token() == null && IS_TOY_BUILD === false) {
        alert('用户凭证已过期，请刷新页面')
        window.location.reload()
      }
      return data
    },
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${read_token() || ''}`,
    },
  })
}
/**
 * 列出地区
 * @param {number} parentId 父级ID,默认为-1
 * @param {boolean} isTraverse 是否遍历子地区
 * @returns 地区信息
 */
function query_area(data) {
  return default_request('/area/get/list', data)
}
/**
 * 列出物品类型
 * @param {number} self 查询自身还是查询子级，0为查询自身，1为查询子级
 * @param {Array} typeIdList 父级类型ID列表
 * @param {number} current 当前页，从0开始
 * @param {number} size 每页大小，默认为10
 * @returns 物品类型信息
 */
function query_type(self, data) {
  return default_request(`/item_type/get/list/${self}`, data)
}
/**
 * 列出物品列表
 * @param {Array} typeIdList 末端物品类型ID列表
 * @param {Array} areaIdList 末端地区ID列表
 * @param {number} current 当前页，从0开始
 * @param {number} size 每页大小，默认为10
 * @returns 物品列表信息
 */
function query_itemlist(data) {
  return default_request(`/item/get/list`, data)
}
/**
 * 列出物品信息列表
 * @param {Array} typeIdList 物品类型ID列表
 * @param {Array} areaIdList 地区ID列表
 * @param {Array} itemIdList 物品ID列表
 * @param {number} getBeta 获取测试点位,默认为0，不获取，为1时只获取测试点
 * @returns 物品点位id信息
 */
function query_itemlayer_infolist(data) {
  return default_request(`/marker/get/list_byinfo`, data)
}
/**
 * 按id列表查询点位信息
 * @param {Array} data 物品类型ID列表
 * @returns 物品点位id信息
 */
function query_itemlayer_byid(data) {
  return default_request(`/marker/get/list_byid`, data)
}
/**
 * 列出所有标签
 * @param {Array} tagList 标签名列表
 * @param {Array} typeIdList 图标标签分类列表
 * @returns 物品点位图标信息
 */
function query_iconlist(data) {
  return default_request(`/icon/get/list`, data)
}
function clear_cache() {
  return default_request(`/cache/item`, undefined, 'delete')
}
export {
  clear_cache,
  query_area,
  query_iconlist,
  query_itemlayer_byid,
  query_itemlayer_infolist,
  query_itemlist,
  query_type,
}
