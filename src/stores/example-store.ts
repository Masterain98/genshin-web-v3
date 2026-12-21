import type { AreaItem, ChangeItem, ItemRecord } from 'src/api/types'
import { defineStore } from 'pinia'

export const useCounterStore = defineStore('main', {
  state: () => ({
    area_list: [] as AreaItem[],
    selected_area: '' as string,
    selected_child_area: {} as Partial<AreaItem>,
    changeitem: null as ChangeItem | null,
    selected_item_list: [] as ItemRecord[],
    teleport_list: [] as ItemRecord[],
    change_mark: false as boolean,
    layer_count: new Map<number, number>(),
  }),
})
