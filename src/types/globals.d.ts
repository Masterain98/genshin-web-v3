/** 百度统计脚本注入到 window 上的全局对象 */
interface Window {
  _hmt?: Array<[string, ...unknown[]]>
}
