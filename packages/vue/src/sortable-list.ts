import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { SortableListMoveReason } from "@kirana-ui/core/reasons"
import { createSortableList } from "@kirana-ui/core/sortable-list"
import type {
  SortableList as Controller,
  SortableListItem,
  SortableListMessage,
  SortableListMove,
  SortableListProps,
} from "@kirana-ui/core/sortable-list"
import { defineComponent, h, inject, provide } from "vue"
import type { InjectionKey, PropType } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { context, controller, fromSignal, optional, partComponent, toSignal } from "./runtime.ts"
import type { PartComponent, PartComponentProps, PlainComponent, StatesOf } from "./runtime.ts"
import { written } from "./element.ts"

type State = StatesOf<"sortableList">

const scope = context<Controller>("SortableList")
const ITEM: InjectionKey<SortableListItem> = Symbol("SortableListItem")
const ANY = null as unknown as PropType<unknown>

export type RootProps = Omit<SortableListProps, "onMove">

export type RootEmits = {
  /** An item let go at another place: its value, and its places before and after, from 0. */
  move: (move: SortableListMove, details: ChangeDetails<SortableListMoveReason>) => void
}

/** Holds the list and what is said of it; it draws no element. `@move="(move, details) => …"`. */
const Root = defineComponent({
  name: "SortableListRoot",
  props: {
    orientation: String as PropType<Orientation>,
    disabled: Boolean,
    handle: Boolean,
    message: {
      type: Function as PropType<(message: SortableListMessage) => string | undefined>,
      default: undefined as unknown,
    },
    instructions: String,
    labels: Object as PropType<SortableListProps["labels"]>,
  },
  emits: ["move"],
  setup(props, { slots, emit }) {
    scope.provide(
      controller(within(createSortableList, { direction: useDirectionAround() }), () => ({
        orientation: props.orientation,
        disabled: props.disabled,
        handle: props.handle,
        message: props.message as SortableListProps["message"],
        instructions: props.instructions,
        labels: props.labels as SortableListProps["labels"],
        onMove: (move: SortableListMove, details: ChangeDetails<SortableListMoveReason>) =>
          emit("move", move, details),
      }))
    )
    return () => slots.default?.()
  },
}) as unknown as PlainComponent<RootProps, RootEmits>

export type ListProps = PartComponentProps

export interface ItemProps extends PartComponentProps {
  /** What the item is: handed back in `move` and the messages. */
  value?: unknown
  /** It cannot be picked up. The others still move past it. */
  disabled?: boolean | undefined
  /** What the messages and the handle's name call it, in place of its `aria-label` or its text. */
  label?: string | undefined
}

const Item = defineComponent({
  name: "SortableListItem",
  inheritAttrs: false,
  props: {
    value: { type: ANY, default: undefined as unknown },
    disabled: optional(Boolean),
    label: String,
  },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({
      value: props.value,
      disabled: props.disabled,
      label: props.label,
    }))
    const item = scope.use().item(() => defined(options.get()))
    provide(ITEM, item)
    const Element = partComponent("SortableListItemElement", "div", () => item)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

export type HandleProps = PartComponentProps

function useItem(): SortableListItem {
  const item = inject(ITEM, undefined)
  if (!item) throw new Error("<SortableList.Handle> must be inside <SortableList.Item>")
  return item
}

export type StatusProps = PartComponentProps

/** The live region each step is said in: its text is the list's. */
const Status = defineComponent({
  name: "SortableListStatus",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const made = scope.use()
    const text = fromSignal(made.message)
    // With `as-child` the caller's element holds the text.
    const Element = partComponent(
      "SortableListStatusElement",
      "div",
      () => made.status,
      written(() => text.value)
    )
    return () => h(Element, attrs, { default: () => text.value })
  },
}) as unknown as PartComponent<"div", State["status"], StatusProps>

export const SortableList = {
  Root,
  List: partComponent<"div", State["list"]>("SortableListList", "div", () => scope.use().list),
  Item,
  Handle: partComponent<"button", State["handle"]>(
    "SortableListHandle",
    "button",
    () => useItem().handle
  ),
  Status,
}
