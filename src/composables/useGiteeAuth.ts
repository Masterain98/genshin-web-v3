import { useQuasar } from 'quasar'
import { client_list } from 'src/api/client'
import { create_notify, get_Cookies, get_Storage, set_Cookies, set_Storage } from 'src/api/common'
import { toTimestampString } from 'src/api/time'
import { get_gitee_gist, get_gitee_token, refresh_gitee_token } from 'src/service/user_request'
import { useCounterStore } from 'src/stores/example-store'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** Gitee 授权、令牌刷新与存档读写。 */
export function useGiteeAuth(emit: {
  (event: 'load', value: any): void
}) {
  const $q = useQuasar()
  const route = useRoute()
  const router = useRouter()
  const mainStore = useCounterStore()

  const saveWindow = ref(false)
  const saveId = ref<string | null>(null)
  const saveData = ref<any[]>([])
  const loading = ref(false)
  const saveMarked = ref(false)

  const isLogged = computed(() => get_Storage('_gitee_usercode') != undefined)

  onMounted(() => {
    // 回调时记录用户的 code
    if (route.query.code != undefined) {
      set_Storage('_gitee_usercode', route.query.code)
      router.push('/')
    }
    saveId.value = localStorage.getItem('_yuanshenmap_saveid')
    if (
      get_Storage('_gitee_usercode') != undefined
      && get_Storage('_gitee_access_token') == null
    ) {
      get_gitee_token().then((res) => {
        set_Storage('_gitee_access_token', res.data.access_token)
        set_Cookies('_gitee_access_expires', true, res.data.expires_in)
        set_Storage('_gitee_refresh_token', res.data.refresh_token)
        saveWindow.value = true
      })
    }
  })

  // 检查登录状态：无 code 请求 code，有 code 检查 token，有 token 检查是否过期
  function checkLogState() {
    if (isLogged.value) {
      if (get_Storage('_gitee_access_token') != undefined) {
        if (get_Cookies('_gitee_access_expires') == null) {
          refresh_gitee_token().then((res) => {
            set_Storage('_gitee_access_token', res.data.access_token)
            set_Cookies('_gitee_access_expires', true, res.data.expires_in)
            set_Storage('_gitee_refresh_token', res.data.refresh_token)
            saveWindow.value = true
          })
        }
        else {
          saveWindow.value = true
        }
      }
      else {
        get_gitee_token().then((res) => {
          set_Storage('_gitee_access_token', res.data.access_token)
          set_Cookies('_gitee_access_expires', true, res.data.expires_in)
          set_Storage('_gitee_refresh_token', res.data.refresh_token)
          saveWindow.value = true
        })
      }
    }
    else {
      logToGitee()
    }
  }

  // 发起 Gitee 登录授权
  function logToGitee() {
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
          const randomNum = Math.floor(Math.random() * 200)
          const clientId = client_list[randomNum][0]
          localStorage.setItem('_yuanshenmap_client_id', String(randomNum))
          window.location.href = `https://gitee.com/oauth/authorize?client_id=${clientId}&redirect_uri=https://yuanshen.site/login.html&response_type=code`
        }
      })
  }

  // 读取存档
  function loadSave(data: any) {
    if (saveMarked.value) {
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
      const cloudData = res.data.find((item: any) => item.id == data.data.id)
      localStorage.setItem(
        '_yuanshenmap_save_time',
        toTimestampString(cloudData.updated_at),
      )
      emit('load', cloudData)
      create_notify('读取成功')
      loading.value = false
      saveWindow.value = false
    })
  }

  // 自动保存
  function autoSave() {
    setInterval(() => {
      loading.value = true
      get_gitee_gist().then((res) => {
        saveData.value = []
        loading.value = false
        for (const i of res.data) {
          if (i.files.Data_KYJG != undefined) {
            saveData.value.push(i)
          }
        }
        if (saveMarked.value) {
          create_notify('自动存档中，请稍后', 'ongoing')
          // 原代码在此调用 update_save()，但该方法未定义，保持原样
        }
        else {
          create_notify('同步数据中，请稍后', 'ongoing')
          const savedata = saveData.value.find(
            item => item.id == saveId.value,
          )
          loadSave(savedata)
        }
      })
    }, 300000)
  }

  watch(() => mainStore.change_mark, (val) => {
    saveMarked.value = val
  })

  return {
    isLogged,
    saveWindow,
    loading,
    saveMarked,
    checkLogState,
    loadSave,
    autoSave,
  }
}
