// 一些常用的普通函数
import { Cookies, Notify } from 'quasar'
import { getGiteeToken, refreshGiteeToken } from '../service/userRequest'

type NotifyPosition = 'top' | 'bottom' | 'center' | 'left' | 'right'
  | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

// 提示框
function createNotify(
  msg: string,
  type = 'positive',
  position: NotifyPosition = 'top',
) {
  Notify.create({
    type,
    message: msg,
    position,
    timeout: 1000,
  })
}
// 设置cookies
function setCookies(tokenName, token, expires) {
  Cookies.set(tokenName, token, {
    expires: `${expires}s`,
  })
}
// 设置localstorage
function setStorage(name, value) {
  localStorage.setItem(name, value)
}
// 获取cookies
function getCookies(name) {
  return Cookies.get(name)
}
// 获取localstorage
function getStorage(name) {
  return localStorage.getItem(name)
}
// 检查gitee相关token状态
function checkGiteeTokens() {
  if (getStorage('_gitee_usercode') != undefined) {
    if (getStorage('_gitee_access_token') != undefined) {
      if (getCookies('_gitee_access_expires') == null) {
        refreshGiteeToken().then((res) => {
          setStorage('_gitee_access_token', res.data.access_token)
          setCookies('_gitee_access_expires', true, res.data.expires_in)
          setStorage('_gitee_refresh_token', res.data.refresh_token)
        })
      }
      else {
      }
    }
    else {
      getGiteeToken().then((res) => {
        setStorage('_gitee_access_token', res.data.access_token)
        setCookies('_gitee_access_expires', true, res.data.expires_in)
        setStorage('_gitee_refresh_token', res.data.refresh_token)
      })
    }
  }
}
export {
  checkGiteeTokens,
  createNotify,
  getCookies,
  getStorage,
  setCookies,
  setStorage,
}
