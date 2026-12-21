import type { AreaItem } from 'src/types'
import { defineStore } from 'pinia'

interface AreaState {
  areaList: AreaItem[]
  selectedArea: string
  selectedChildArea: Partial<AreaItem>
}

export const useAreaStore = defineStore('area', {
  state: (): AreaState => ({
    areaList: [],
    selectedArea: '',
    selectedChildArea: {},
  }),
})
