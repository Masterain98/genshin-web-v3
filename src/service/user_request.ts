import axios from 'axios'
import { Cookies } from 'quasar'
import { client_list } from '../api/client'
import { create_notify, get_Storage } from '../api/common'

const IS_TOY_BUILD = process.env.TOY_BUILD === 'true'

interface UserData {
  access_token?: string
  expires_in?: number | string
}

function set_user_data(data: UserData = {}) {
  const access_token = data.access_token || ''
  const expires_in = Number(data.expires_in) || 0

  Cookies.set('_yuanshen_map_usertoken', access_token, {
    expires: `${expires_in}s`,
  })
  // Toy 运行在第三方 iframe 中，浏览器会限制 cookie，token 同时落到 localStorage
  if (IS_TOY_BUILD) {
    localStorage.setItem('_yuanshen_map_usertoken', access_token)
  }
  localStorage.setItem(
    '_yuanshen_map_expire',
    String(Date.now() + expires_in * 1e3 - 360e3),
  )
}

function get_user_token() {
  if (IS_TOY_BUILD)
    return localStorage.getItem('_yuanshen_map_usertoken')
  return Cookies.get('_yuanshen_map_usertoken')
}

// 游客权限认证
function quest_request() {
  return axios({
    method: 'post',
    url: `${process.env.VITE_API_BASE}/oauth/token`,
    params: {
      refresh_token: 'all',
      grant_type: 'client_credentials',
    },
    headers: {
      Authorization: `Basic Y2xpZW50OnNlY3JldA==`,
    },
  }).catch((error) => {
    if (error.response) {
      create_notify(
        `${error.response.status} ${error.response.statusText}`,
        'negative',
      )
    }
    else if (error.request) {
      create_notify('链接失败，请稍后重试', 'negative')
    }
    else {
      create_notify(error.message, 'negative')
    }
  })
}

function is_visitor_expired() {
  // Toy 下凭证存在 localStorage，token 丢失时视为失效，触发重新获取
  if (IS_TOY_BUILD && get_user_token() == null)
    return true
  const expire_time = Number(localStorage.getItem('_yuanshen_map_expire'))
  return Date.now() > expire_time
}

// gitee请求access_token
function get_gitee_token() {
  let params = {}
  if (process.env.DEV) {
    params = {
      grant_type: 'authorization_code',
      code: get_Storage('_gitee_usercode'),
      client_id:
        '277ea02bae5fce96d432b7609ba03266482c00ef2d99639c71f5d3389ff01228',
      redirect_uri: 'http://localhost:9000/',
      client_secret:
        'bf49d65a1a9e66878a29ff71756d599243206959d24cc1dc623de3d8dfcfb049',
    }
  }
  else {
    params = {
      grant_type: 'authorization_code',
      code: get_Storage('_gitee_usercode'),
      client_id: client_list[localStorage.getItem('_yuanshenmap_client_id')][0],
      redirect_uri: 'https://yuanshen.site/login.html',
      client_secret:
        client_list[localStorage.getItem('_yuanshenmap_client_id')][1],
    }
  }
  return axios({
    method: 'post',
    url: 'https://gitee.com/oauth/token',
    params,
  })
}
// 刷新token
function refresh_gitee_token() {
  return axios({
    method: 'post',
    url: 'https://gitee.com/oauth/token',
    params: {
      grant_type: 'refresh_token',
      refresh_token: get_Storage('_gitee_refresh_token'),
    },
  })
}

// gitee相关操作，详情请见 https://gitee.com/api/v5/swagger#/
// 获取存档信息
function get_gitee_gist() {
  return axios({
    method: 'get',
    url: 'https://gitee.com/api/v5/gists',
    params: {
      access_token: get_Storage('_gitee_access_token'),
      page: 1,
      per_page: 50,
    },
  })
}
// 新增存档信息
function add_gitee_gist(data) {
  return axios({
    method: 'post',
    url: 'https://gitee.com/api/v5/gists',
    headers: {
      'Content-Type': 'application/json',
    },
    data: {
      ...data,
      access_token: get_Storage('_gitee_access_token'),
    },
  })
}
// 编辑存档信息
function edit_gitee_gist(data) {
  return axios({
    method: 'patch',
    url: `https://gitee.com/api/v5/gists/${data.id}`,
    headers: {
      'Content-Type': 'application/json',
    },
    data: {
      ...data,
      access_token: get_Storage('_gitee_access_token'),
    },
  })
}
// 删除存档
function delete_gitee_gist(data) {
  return axios({
    method: 'delete',
    url: `https://gitee.com/api/v5/gists/${data.id}`,
    params: {
      access_token: get_Storage('_gitee_access_token'),
    },
  })
}
export {
  add_gitee_gist,
  delete_gitee_gist,
  edit_gitee_gist,
  get_gitee_gist,
  get_gitee_token,
  get_user_token,
  is_visitor_expired,
  quest_request,
  refresh_gitee_token,
  set_user_data,
}
