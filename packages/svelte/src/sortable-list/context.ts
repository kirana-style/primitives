import type { SortableList, SortableListItem } from "@kirana-ui/core/sortable-list"
import { getContext, setContext } from "svelte"

const KEY = Symbol("SortableList")

export const provide = (controller: SortableList): SortableList => setContext(KEY, controller)

export function useSortableList(): SortableList {
  const controller = getContext<SortableList | undefined>(KEY)
  if (!controller) throw new Error("A SortableList part must be inside <SortableList.Root>")
  return controller
}

const ITEM = Symbol("SortableListItem")

export const provideItem = (item: SortableListItem): SortableListItem => setContext(ITEM, item)

export function useItem(): SortableListItem {
  const item = getContext<SortableListItem | undefined>(ITEM)
  if (!item) throw new Error("<SortableList.Handle> must be inside <SortableList.Item>")
  return item
}
