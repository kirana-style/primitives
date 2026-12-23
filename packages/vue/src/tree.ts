import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type { TreeExpandedChangeReason, TreeSelectedChangeReason } from "@kirana-ui/core/reasons"
import { createTree } from "@kirana-ui/core/tree"
import type { Tree as Controller, TreeItem, TreeProps } from "@kirana-ui/core/tree"
import { computed, defineComponent, h, inject, provide, useId } from "vue"
import type { InjectionKey, PropType, PublicProps, Ref } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import {
  context,
  controller,
  fromSignal,
  mounting,
  optional,
  ownValue,
  partComponent,
  toSignal,
} from "./runtime.ts"
import type {
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"tree">

const scope = context<Controller>("Tree")
// The node a part is inside, for its row, mark, text and group.
// The node as it is now: made again for another value.
const ITEM: InjectionKey<Readonly<Ref<TreeItem>>> = Symbol("TreeItem")
// How deep the nodes inside are: 0 at the root, so a node at the top is at level 1. Known from
// how the parts are nested, so a server writes `aria-level` too.
const LEVEL: InjectionKey<number> = Symbol("TreeLevel")
const ANY = null as unknown as PropType<unknown>

function useItem(): Readonly<Ref<TreeItem>> {
  const item = inject(ITEM, undefined)
  if (!item) throw new Error("A Tree part must be inside <Tree.Item>")
  return item
}

const RootElement = partComponent("TreeRootElement", "div", () => scope.use().root)

/** `Value` is what tells a node from the others: the type of the values' entries. */
export type RootProps<Value = unknown> = Omit<
  TreeProps<Value>,
  "id" | "onExpandedChange" | "onSelectedChange"
> & { id?: string | undefined } & PartComponentProps

export type RootEmits<Value = unknown> = {
  "update:expandedValue": (value: Value[]) => void
  expandedChange: (value: Value[], details: ChangeDetails<TreeExpandedChangeReason>) => void
  "update:selectedValue": (value: Value[]) => void
  selectedChange: (value: Value[], details: ChangeDetails<TreeSelectedChangeReason>) => void
}

/**
 * `v-model:expanded-value` and `v-model:selected-value`, or each with its
 * `@expanded-change` / `@selected-change="(value, details) => …"`.
 */
const Root = defineComponent({
  name: "TreeRoot",
  inheritAttrs: false,
  props: {
    expandedValue: optional(Array as PropType<readonly unknown[]>),
    defaultExpandedValue: Array as PropType<readonly unknown[]>,
    selectionMode: String as PropType<TreeProps["selectionMode"]>,
    selectedValue: optional(Array as PropType<readonly unknown[]>),
    defaultSelectedValue: Array as PropType<readonly unknown[]>,
    expandOnClick: optional(Boolean),
    id: String,
  },
  emits: ["update:expandedValue", "expandedChange", "update:selectedValue", "selectedChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    scope.provide(
      controller(within(createTree, { direction: useDirectionAround() }), () => ({
        id: props.id ?? generated,
        expandedValue: ownValue(props.expandedValue),
        defaultExpandedValue: ownValue(props.defaultExpandedValue),
        selectionMode: props.selectionMode,
        selectedValue: ownValue(props.selectedValue),
        defaultSelectedValue: ownValue(props.defaultSelectedValue),
        expandOnClick: props.expandOnClick,
        onExpandedChange(value: unknown[], details: ChangeDetails<TreeExpandedChangeReason>) {
          emit("expandedChange", value, details)
          if (!details.canceled) emit("update:expandedValue", value)
        },
        onSelectedChange(value: unknown[], details: ChangeDetails<TreeSelectedChangeReason>) {
          emit("selectedChange", value, details)
          if (!details.canceled) emit("update:selectedValue", value)
        },
      }))
    )
    provide(LEVEL, 0)
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Value = unknown, As extends string = "div">(
  props: PartGiven<As, RootProps<Value>, RootEmits<Value>> & PublicProps
) => PartInstance<As, RootProps<Value>, RootEmits<Value>, { state: State["root"] }>

export interface ItemProps extends PartComponentProps {
  /** What tells this node from the others in the tree: what the values hold. */
  value: unknown
  /** A branch: it has children, drawn in its `Tree.Group`, and opens and closes. */
  branch?: boolean | undefined
  /** Disables this node: it cannot be chosen, opened or closed, and the keys pass over it. */
  disabled?: boolean | undefined
  /** A branch whose children are being loaded. */
  loading?: boolean | undefined
  /** What typing matches, when it is not the node's text. */
  label?: string | undefined
}

/** `value` tells this node from the others; `branch` for one with children in a `Tree.Group`. */
const Item = defineComponent({
  name: "TreeItem",
  inheritAttrs: false,
  props: {
    value: { type: ANY, default: undefined as unknown },
    branch: Boolean,
    disabled: Boolean,
    loading: Boolean,
    label: String,
  },
  setup(props, { attrs, slots }) {
    const level = inject(LEVEL, 0) + 1
    const options = toSignal(() => ({
      branch: props.branch,
      disabled: props.disabled,
      loading: props.loading,
      label: props.label,
      level,
    }))
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const made = scope.use()
    // Made again for another value: a page that keeps its nodes by place gives one another.
    const item = computed(() => made.item(value.value, () => defined(options.get())))
    provide(ITEM, item)
    provide(LEVEL, level)
    mounting(item)
    const Element = partComponent("TreeItemElement", "div", () => computed(() => item.value.root))
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

const GroupElement = partComponent("TreeGroupElement", "div", () => {
  const item = useItem()
  return computed(() => item.value.group)
})

export interface GroupProps extends PartComponentProps {
  /** Keeps the closed group in the page, `hidden`. */
  keepMounted?: boolean | undefined
}

/** A branch's children; `keep-mounted` keeps the closed group in the page, `hidden`. */
const Group = defineComponent({
  name: "TreeGroup",
  inheritAttrs: false,
  props: { keepMounted: Boolean },
  setup(props, { attrs, slots }) {
    const item = useItem()
    const mounted = fromSignal(computed(() => item.value.mounted))
    return () => (mounted.value || props.keepMounted ? h(GroupElement, attrs, slots) : null)
  },
}) as unknown as PartComponent<"div", State["group"], GroupProps>

export type ItemRowProps = PartComponentProps
export type ItemIndicatorProps = PartComponentProps
export type ItemTextProps = PartComponentProps
export const Tree = {
  Root,
  Item,
  ItemRow: partComponent<"div", State["itemRow"]>("TreeItemRow", "div", () => {
    const item = useItem()
    return computed(() => item.value.row)
  }),
  ItemIndicator: partComponent<"span", State["itemIndicator"]>("TreeItemIndicator", "span", () => {
    const item = useItem()
    return computed(() => item.value.indicator)
  }),
  ItemText: partComponent<"span", State["itemText"]>("TreeItemText", "span", () => {
    const item = useItem()
    return computed(() => item.value.text)
  }),
  Group,
}
