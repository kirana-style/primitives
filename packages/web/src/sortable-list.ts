import { createSortableList } from "@kirana-ui/core/sortable-list"
import type {
  SortableList,
  SortableListItem,
  SortableListProps,
} from "@kirana-ui/core/sortable-list"

import { defineElement, partAround } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

// An item's parts share the item: made when the first of them is met.
const items = new WeakMap<HTMLElement, SortableListItem>()

function itemOf(controller: SortableList, element: HTMLElement): SortableListItem | undefined {
  const around = partAround(element, "item")
  if (!around) return undefined
  let item = items.get(around)
  if (!item) {
    item = controller.item(() => ({
      value: around.getAttribute("kui-value") ?? undefined,
      disabled: around.hasAttribute("kui-disabled"),
      label: around.getAttribute("kui-label") ?? undefined,
    }))
    items.set(around, item)
  }
  return item
}

/**
 * `<kui-sortable-list>` around a `kui-part="list"` holding the page's own `item`s (each with a
 * `handle` button, where `handle` is set) and a `status`, the live region each step is said in. An
 * item's `kui-value` is what it is, `kui-disabled` keeps it from being picked up and `kui-label`
 * names it in the messages and its handle's name. `orientation`, `disabled`, `handle`,
 * `instructions`; `message` and `labels` (`{ handle }`, the name it writes) as properties. It
 * tells `move` with `detail.move` (`value`, `from`, `to`): the page moves the item in its own
 * order, and `preventDefault()` refuses it.
 */
export const tag = defineElement<SortableListProps & { id: string }, SortableList>({
  tag: "kui-sortable-list",
  props: { orientation: "string", disabled: "boolean", handle: "boolean", instructions: "string" },
  properties: ["message", "labels"],
  create: (props) => createSortableList(props),
  changes: { onMove: { event: "move", prop: "move", hold: false } },
  parts: {
    list: (controller) => controller.list,
    item: (controller, element) => itemOf(controller, element),
    handle: (controller, element) => itemOf(controller, element)?.handle,
    status: (controller) => ({ part: controller.status, text: controller.message }),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-sortable-list": ElementOf<typeof tag, { move: ["onMove", "move"] }>
  }
}
