<script setup lang="ts">
import _ from 'lodash'
import { openURL, useQuasar } from 'quasar'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { client_list } from '../api/client'
import {
  create_notify,
  get_Cookies,
  get_Storage,
  set_Cookies,
  set_Storage,
} from '../api/common'
import { opNonOfficialMsgShow } from '../api/operation'
import { toTimestampString } from '../api/time'
import {
  get_gitee_gist,
  get_gitee_token,
  refresh_gitee_token,
} from '../service/user_request'
import { useCounterStore } from '../stores/example-store'
import SaveDialog from './save_dialogs.vue'

const emit = defineEmits<{
  load: [value: any]
}>()

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const mainStore = useCounterStore()

const save_window = ref(false)
const save_hint_window = ref(false)
const saveid = ref<string | null>(null)
const save_data = ref<any[]>([])
const loading = ref(false)
const add_item = ref<any>(null)
const save_marked = ref(false)

const is_logged = computed(() => get_Storage('_gitee_usercode') != undefined)
const is_desktop = computed(() => !!$q.platform.is.desktop)

onMounted(() => {
  // 回调时，记录用户的code
  if (route.query.code != undefined) {
    set_Storage('_gitee_usercode', route.query.code)
    router.push('/')
  }
  saveid.value = localStorage.getItem('_yuanshenmap_saveid')
  if (
    get_Storage('_gitee_usercode') != undefined
    && get_Storage('_gitee_access_token') == null
  ) {
    get_gitee_token().then((res) => {
      set_Storage('_gitee_access_token', res.data.access_token)
      set_Cookies('_gitee_access_expires', true, res.data.expires_in)
      set_Storage('_gitee_refresh_token', res.data.refresh_token)
      save_window.value = true
    })
  }

  nextTick(() => {
    opNonOfficialMsgShow()
  })
})

function show_ua() {
  $q.dialog({
    title: '调试',
    html: true,
    message: `<div>UA: ${window.navigator?.userAgent}</div>`,
  })
}

function show_bottom_sheet() {
  let options_list = [
    {
      label: '加入讨论组',
      img: `${import.meta.env.BASE_URL}imgs/icon_feedback.png`,
      id: 'discuss',
      executor: () => {
        openURL('https://yuanshen.site/docs/community.html')
      },
    },
    {
      label: '反馈/建议',
      img: `${import.meta.env.BASE_URL}imgs/icon_fankui.png`,
      id: 'feedback',
      executor: () => {
        openURL('https://yuanshen.site/docs/feedback/#ALL')
      },
    },
    {
      label: '下载客户端',
      icon: 'laptop',
      id: 'download-client',
      desktopOnly: true,
      executor: () => {
        openURL('https://yuanshen.site/docs/download-client.html')
      },
    },
    {
      label: () => {
        if (!is_logged.value) {
          return '登录'
        }
        else if (!save_marked.value) {
          return '存档'
        }
        else {
          return '存档(有改动尚未保存)'
        }
      },
      icon: () =>
        is_logged.value ? 'mdi-content-save' : 'mdi-account-outline',
      id: 'save',
      executor: () => {
        check_log_state()
      },
    },
  ]

  options_list = _.chain(options_list)
    .map((v) => {
      v.label = _.isFunction(v.label)
        ? v.label()
        : v.label
      v.icon = _.isFunction(v.icon)
        ? v.icon()
        : v.icon
      v.img = _.isFunction(v.img)
        ? v.img()
        : v.img

      if (v.desktopOnly && !is_desktop.value) {
        return null
      }
      return v
    })
    .filter(v => v)
    .value() as typeof options_list

  $q
    .bottomSheet({
      message: '功能菜单',
      class: 'q-pb-lg',
      dark: true,
      grid: true,
      actions: options_list as any,
    })
    .onOk((action) => {
      action = action || {}
      if (_.isFunction(action.executor)) {
        action.executor()
      }
    })
}

// 检查登录状态：如果无code便请求code，如果有code则检查有无access_token，如果有access_token则检查其是否过期
function check_log_state() {
  if (is_logged.value) {
    if (get_Storage('_gitee_access_token') != undefined) {
      if (get_Cookies('_gitee_access_expires') == null) {
        refresh_gitee_token().then((res) => {
          set_Storage('_gitee_access_token', res.data.access_token)
          set_Cookies('_gitee_access_expires', true, res.data.expires_in)
          set_Storage('_gitee_refresh_token', res.data.refresh_token)
          save_window.value = true
        })
      }
      else {
        save_window.value = true
      }
    }
    else {
      get_gitee_token().then((res) => {
        set_Storage('_gitee_access_token', res.data.access_token)
        set_Cookies('_gitee_access_expires', true, res.data.expires_in)
        set_Storage('_gitee_refresh_token', res.data.refresh_token)
        save_window.value = true
      })
    }
  }
  else {
    log_to_gitee()
  }
}

// 跳转至gitee登录
function log_to_gitee() {
  $q
    .dialog({
      title: '跳转提示',
      html: true,
      message: `
            <div class="text-bold">你即将跳转至 Gitee 进行登录授权</div>
            <div class="text-red text-bold">空荧酒馆所属产品不会以 *任何理由* 要求用户使用米哈游通行证登录或授权，也无法以 *任何方式* 获取您的米哈游通行证的用户信息，敬请知晓</div>
          `,
      cancel: true,
      persistent: true,
    })
    .onOk(() => {
      if (process.env.DEV) {
        window.location.href
          = 'https://gitee.com/oauth/authorize?client_id=277ea02bae5fce96d432b7609ba03266482c00ef2d99639c71f5d3389ff01228&redirect_uri=http://localhost:9000/&response_type=code'
      }
      else {
        const randomnum = Math.floor(Math.random() * 200)
        const client_id = client_list[randomnum][0]
        localStorage.setItem('_yuanshenmap_client_id', String(randomnum))
        window.location.href = `https://gitee.com/oauth/authorize?client_id=${client_id}&redirect_uri=https://yuanshen.site/login.html&response_type=code`
      }
    })
}

// 读取存档
function load_save(data: any) {
  if (save_marked.value) {
    if (
      !confirm(
        '本地有未保存的改动，读取存档会覆盖本地改动，建议您在读取存档之前，保存当前存档',
      )
    ) {
      return
    }
  }
  loading.value = true
  get_gitee_gist().then((res) => {
    localStorage.setItem('_yuanshenmap_saveid', data.data.id)
    const cloud_data = res.data.find((item: any) => item.id == data.data.id)
    localStorage.setItem(
      '_yuanshenmap_save_time',
      toTimestampString(cloud_data.updated_at),
    )
    emit('load', cloud_data)
    create_notify('读取成功')
    loading.value = false
    save_window.value = false
  })
}

// 自动保存
function auto_save() {
  setInterval(() => {
    loading.value = true
    get_gitee_gist().then((res) => {
      save_data.value = []
      loading.value = false
      for (const i of res.data) {
        if (i.files.Data_KYJG != undefined) {
          save_data.value.push(i)
        }
      }
      if (save_marked.value) {
        create_notify('自动存档中，请稍后', 'ongoing')
        // 原代码在此调用 update_save()，但该方法未定义，保持原样
      }
      else {
        create_notify('同步数据中，请稍后', 'ongoing')
        const savedata = save_data.value.find(
          item => item.id == saveid.value,
        )
        load_save(savedata)
      }
    })
  }, 300000)
}

watch(() => mainStore.change_mark, (val) => {
  save_marked.value = val
})
</script>

<template>
  <div>
    <!-- 横向布局 -->
    <div class="extra_btn row orientation-landscape">
      <div
        class="btn feedback"
        @click="openURL('https://yuanshen.site/docs/community.html')"
      >
        <q-tooltip> 加入讨论组 </q-tooltip>
      </div>
      <div
        class="btn discuss"
        @click="openURL('https://yuanshen.site/docs/feedback/#ALL')"
      >
        <q-tooltip> 反馈/建议 </q-tooltip>
      </div>
      <div
        class="btn desktop-only"
        @click="openURL('https://yuanshen.site/docs/download-client.html')"
      >
        <q-avatar
          square
          size="64rem"
          font-size="64rem"
          text-color="white"
          icon="laptop"
        />
        <q-tooltip> 下载客户端 </q-tooltip>
      </div>
      <div class="btn" @click.alt.ctrl="show_ua" @click.exact="check_log_state">
        <q-avatar
          square
          size="64rem"
          font-size="64rem"
          text-color="white"
          :icon="is_logged ? 'mdi-content-save' : 'mdi-account-outline'"
        >
          <q-badge v-if="save_marked" color="red" rounded floating />
        </q-avatar>
        <q-tooltip v-if="!is_logged">
          登录
        </q-tooltip>
        <q-tooltip v-else-if="!save_marked">
          存档
        </q-tooltip>
        <q-tooltip v-else>
          存档(有改动尚未保存)
        </q-tooltip>
      </div>
    </div>
    <!-- 纵向布局 -->
    <div class="extra_btn row orientation-portrait">
      <div class="btn" @click="show_bottom_sheet">
        <q-avatar
          square
          size="64rem"
          font-size="64rem"
          text-color="white"
          icon="mdi-dots-horizontal-circle"
        />
        <q-tooltip anchor="center right" self="center left">
          功能菜单
        </q-tooltip>
      </div>
    </div>

    <q-dialog v-model="save_window">
      <div style="max-width: 100vw; max-height: 80vh">
        <SaveDialog @load="load_save" />
        <q-inner-loading :showing="loading" style="z-index: 2000">
          <q-spinner-gears size="50rem" color="primary" />
        </q-inner-loading>
      </div>
    </q-dialog>
  </div>
  <!-- 功能按钮 -->
</template>

<style scoped></style>
