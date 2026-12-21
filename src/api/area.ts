import type { AreaItem } from 'src/types'
import _ from 'lodash'
import { easterEggMode } from 'src/hooks/useEasterEgg'
import { mapWebConfig } from 'src/map/config'
import { computed, ref } from 'vue'

export const areaSelectorDom = ref(null)

export const areaSelectedTop = ref<Partial<AreaItem>>({})

export const areaSelectedChild = ref<Partial<AreaItem>>({})

export const areaList = ref<AreaItem[]>([])

export const areaMapCode = computed(() => _.keyBy(areaList.value, 'code'))

export const areaGroup = computed(() => {
  const group = _.chain(areaList.value)
    .filter((v) => {
      const blockAreas = mapWebConfig.value?.blockArea || []
      return !blockAreas.includes(v.code)
    })
    .groupBy('parentId')
    .mapValues(v => _.sortBy(v, area => -area.sortIndex))
    .value()
  return group
})

export const areaListTop = computed(() => {
  return easterEggMode.value
    ? areaListTopFull.value
    : _.filter(areaListTopFull.value, v => v.hiddenFlag !== 3)
})

export const areaListTopFull = computed(() => {
  return areaGroup.value[-1] || []
})

export const areaFirstTop = computed(() => {
  return areaListTop.value[0] || {}
})

export const areaListChild = computed(() => {
  return easterEggMode.value
    ? areaListChildFull.value
    : _.filter(areaListChildFull.value, v => v.hiddenFlag !== 3)
})

export const areaListChildFull = computed(() => {
  return areaGroup.value[areaSelectedTop.value?.id] || []
})

export const areaFirstChild = computed(() => {
  return areaListChild.value[0] || {}
})
