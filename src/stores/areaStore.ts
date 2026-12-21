import type { AreaItem } from 'src/api/types'
import { defineStore } from 'pinia'

export const useAreaStore = defineStore('area', {
  state: () => ({
    areaList: [] as AreaItem[],
    selectedArea: '' as string,
    selectedChildArea: {} as Partial<AreaItem>,
  }),
})
