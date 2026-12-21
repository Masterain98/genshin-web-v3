import type { ChangeItem, ItemRecord } from 'src/api/types'
import { defineStore } from 'pinia'

interface MapState {
  changeItem: ChangeItem | null
  selectedItemList: ItemRecord[]
  teleportList: ItemRecord[]
  changeMark: boolean
  layerCount: Map<number, number>
}

export const useMapStore = defineStore('map', {
  state: (): MapState => ({
    changeItem: null,
    selectedItemList: [],
    teleportList: [],
    changeMark: false,
    layerCount: new Map<number, number>(),
  }),
})
