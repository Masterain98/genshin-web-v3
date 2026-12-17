/**
 * URL 参数定位
 *
 * 进入方式：
 *   ?id=123            按点位 ID 定位，加载对应物品图层并打开弹窗
 *   ?x=...&y=...&z=...  按坐标定位（z 为缩放级别，可省略）
 *
 * 与页面解耦：页面通过 hooks 注入自身依赖（弹窗 DOM、弹窗打开回调、loading 状态）。
 */

import { map, mapLayerMap } from "src/api/map_obj";
import {
  query_itemlayer_byid,
  query_itemlayer_infolist,
} from "src/service/base_request";
import { layergroup_register, layer_mark } from "src/api/layer";

// 等待底图就绪的重试策略
const MAX_MAP_RETRY = 50;
const MAP_RETRY_INTERVAL = 100;

/**
 * 解析 URL query，返回定位目标。id 优先于 x/y/z。
 * @param {Object} query
 * @returns {{type:'id', value:*} | {type:'position', x:*, y:*, z:*} | null}
 */
export function parse_url_target(query) {
  if (!query) return null;

  const hasId = query.id !== undefined && query.id !== null && query.id !== "";
  const hasXY =
    query.x !== undefined &&
    query.y !== undefined &&
    query.x !== "" &&
    query.y !== "";

  if (hasId) return { type: "id", value: query.id };
  if (hasXY) return { type: "position", x: query.x, y: query.y, z: query.z };
  return null;
}

/**
 * 创建 URL 定位控制器。
 * @param {Object} hooks
 * @param {Function} hooks.getPopupDom    返回弹窗容器 DOM，用于 bindPopup
 * @param {Function} hooks.onPopupOpen    弹窗打开时回调，签名 (e, layergroup)
 * @param {Function} hooks.setLoading     设置页面 loading 状态，签名 (boolean)
 * @param {Function} hooks.getItemIcon    按 item 信息取图标 URL，签名 (item) => string
 */
export function createUrlTargetController(hooks = {}) {
  let pendingQuery = null;
  let applied = false;
  let retry = 0;

  const setLoading = (value) => {
    if (typeof hooks.setLoading === "function") hooks.setLoading(value);
  };

  // 按坐标定位
  function focusByPosition(x, y, z) {
    const lat = Number(x);
    const lng = Number(y);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const zoom =
      z !== undefined && z !== "" && Number.isFinite(Number(z)) ? Number(z) : 0;
    map.value?.flyTo([lat, lng], zoom);
  }

  // 按点位 ID 定位：先查询点位信息
  function focusById(id) {
    const markerId = Number(id);
    if (!Number.isFinite(markerId)) return;
    setLoading(true);
    query_itemlayer_byid({ markerIdList: [markerId] })
      .then((res) => {
        const marker = res?.data?.data?.[0];
        if (!marker) {
          setLoading(false);
          return;
        }
        loadMarkerAndFocus(marker, markerId);
      })
      .catch(() => setLoading(false));
  }

  // 加载点位所属物品图层，定位到目标点位并打开弹窗
  function loadMarkerAndFocus(marker, focusId) {
    const itemInfo = (marker.itemList || [])[0] || {};
    const itemId = itemInfo.itemId;
    // iconId 是图标记录 id，不是图片编号，必须和正常点选链路一样经
    // icon_list 映射成真实 url，否则会取到别的物品图标。
    const iconUrl =
      hooks.getItemIcon?.(itemInfo) ??
      "https://assets.yuanshen.site/icons/-1.png";

    query_itemlayer_infolist({
      typeIdList: [],
      areaIdList: [],
      itemIdList: [itemId],
      getBeta: 0,
    })
      .then((res) => {
        const data = res?.data?.data || [];
        const layergroup = layergroup_register(true, data, iconUrl);

        layergroup.eachLayer((layer) => {
          layer.bindPopup(hooks.getPopupDom?.(), { offset: L.point(0, -35) });
          layer.on({
            popupopen: (e) => {
              if (typeof hooks.onPopupOpen === "function") {
                hooks.onPopupOpen(e, layergroup);
              }
            },
          });
          const arr = JSON.parse(localStorage.getItem("marked_layers") || "[]");
          if (arr.includes(layer.options.data.id)) {
            layer_mark(layer);
          }
        });

        map.value?.addLayer(layergroup);
        if (itemId != null) {
          mapLayerMap.value?.set(itemId, layergroup);
        }
        setLoading(false);

        let target = null;
        layergroup.eachLayer((layer) => {
          if (String(layer.options.data.id) === String(focusId)) {
            target = layer;
          }
        });
        if (target) {
          // 聚合状态下 marker 未真正挂到地图上，openPopup 不会触发 popupopen，
          // 详情面板也就一直隐藏。zoomToShowLayer 会放大到该点位（必要时展开
          // 聚合簇）后再回调，确保 openPopup 生效。
          layergroup.zoomToShowLayer(target, () => target.openPopup());
        }
      })
      .catch(() => setLoading(false));
  }

  /**
   * 应用定位。首次调用传入 query；底图就绪前的重试无需重复传参。
   * 内部保证只真正执行一次。
   */
  function apply(query) {
    if (query !== undefined) pendingQuery = query;
    if (applied || !pendingQuery) return;

    // 底图尚未就绪，稍后重试
    if (!map.value) {
      retry += 1;
      if (retry < MAX_MAP_RETRY) {
        setTimeout(() => apply(), MAP_RETRY_INTERVAL);
      }
      return;
    }

    const target = parse_url_target(pendingQuery);
    if (!target) return;
    applied = true;

    if (target.type === "id") {
      focusById(target.value);
    } else {
      focusByPosition(target.x, target.y, target.z);
    }
  }

  return { apply };
}
