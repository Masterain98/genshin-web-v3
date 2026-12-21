import type { ChangeItem, ItemRecord } from 'src/api/types'
import { defineStore } from 'pinia'

export const useMapStore = defineStore('map', {
  state: () => ({
    changeItem: null as ChangeItem | null,
    selectedItemList: [] as ItemRecord[],
    teleportList: [] as ItemRecord[],
    changeMark: false as boolean,
    layerCount: new Map<number, number>(),
  }),
})
