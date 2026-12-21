import type { AreaItem } from 'src/api/types'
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
