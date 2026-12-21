import type { AreaItem, ChangeItem, ItemRecord } from 'src/api/types'
import { defineStore } from 'pinia'

export const useCounterStore = defineStore('main', {
  state: () => ({
    areaList: [] as AreaItem[],
    selectedArea: '' as string,
    selectedChildArea: {} as Partial<AreaItem>,
    changeItem: null as ChangeItem | null,
    selectedItemList: [] as ItemRecord[],
    teleportList: [] as ItemRecord[],
    changeMark: false as boolean,
    layerCount: new Map<number, number>(),
  }),
})
