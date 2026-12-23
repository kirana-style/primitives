import { defined } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type { ListboxValueChangeReason } from "@kirana-ui/core/reasons"
import { createListbox } from "@kirana-ui/core/listbox"
import type {
  Listbox as Controller,
  ListboxGroup,
  ListboxItemOptions,
  ListboxProps,
} from "@kirana-ui/core/listbox"
import { computed, defineComponent, h, inject, provide, useId } from "vue"
import type { InjectionKey, PropType, PublicProps, Ref } from "vue"

import {
  context,
  controller,
  fromSignal,
  optional,
  ownValue,
  partComponent,
  toSignal,
} from "./runtime.ts"
import type {
  Changes,
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"listbox">

const scope = context<Controller>("Listbox")
// An item's value as it is now, for the parts inside it.
const ITEM: InjectionKey<Readonly<Ref<unknown>>> = Symbol("ListboxItem")
const GROUP: InjectionKey<ListboxGroup> = Symbol("ListboxGroup")
const ANY = null as unknown as PropType<unknown>

const RootElement = partComponent("ListboxRootElement", "div", () => scope.use().root)

export type RootProps<Value = unknown> = Omit<ListboxProps<Value>, "id" | "onValueChange"> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits<Value = unknown> = Changes<
  "value",
  Value[],
  ChangeDetails<ListboxValueChangeReason>
>

/** `v-model:value` (a list); `@value-change` carries the details. */
const Root = defineComponent({
  name: "ListboxRoot",
  inheritAttrs: false,
  props: {
    value: optional(Array as PropType<readonly unknown[]>),
    defaultValue: Array as PropType<readonly unknown[]>,
    multiple: Boolean,
    disabled: Boolean,
    loop: optional(Boolean),
    name: String,
    form: String,
    virtualized: Object as PropType<ListboxProps["virtualized"]>,
    id: String,
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    scope.provide(
      controller(createListbox, () => ({
        id: props.id ?? generated,
        value: ownValue(props.value),
        defaultValue: ownValue(props.defaultValue),
        multiple: props.multiple,
        disabled: props.disabled,
        loop: props.loop,
        name: props.name,
        form: props.form,
        virtualized: props.virtualized,
        onValueChange(value: unknown[], details: ChangeDetails<ListboxValueChangeReason>) {
          emit("valueChange", value, details)
          if (!details.canceled) emit("update:value", value)
        },
      }))
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Value = unknown, As extends string = "div">(
  props: PartGiven<As, RootProps<Value>, RootEmits<Value>> & PublicProps
) => PartInstance<As, RootProps<Value>, RootEmits<Value>, { state: State["root"] }>

export interface ItemProps extends ListboxItemOptions, PartComponentProps {
  /** What is in the listbox's value while this item is chosen. */
  value: unknown
}

const Item = defineComponent({
  name: "ListboxItem",
  inheritAttrs: false,
  props: {
    value: { type: ANY, required: true },
    disabled: optional(Boolean),
    label: String,
    index: Number,
  },
  setup(props, { attrs, slots }) {
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const options = toSignal(() => ({
      disabled: props.disabled,
      label: props.label,
      index: props.index,
    }))
    const made = scope.use()
    // Made again for another value: a page that keeps its items by place gives one another.
    const part = computed(() => made.item(value.value, () => defined(options.get())))
    provide(ITEM, value)
    const Element = partComponent("ListboxItemElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

export interface ItemIndicatorProps extends PartComponentProps {
  /** Keeps the mark in the page while its item is not chosen. */
  keepMounted?: boolean | undefined
}

const ItemIndicator = defineComponent({
  name: "ListboxItemIndicator",
  inheritAttrs: false,
  props: { keepMounted: Boolean },
  setup(props, { attrs, slots }) {
    const value = inject(ITEM, undefined)
    const made = scope.use()
    const selected = fromSignal(computed(() => made.selected(value?.value)))
    const Element = partComponent("ListboxItemIndicatorElement", "span", () =>
      computed(() => made.indicator(value?.value))
    )
    return () => (selected.value || props.keepMounted ? h(Element, attrs, slots) : null)
  },
}) as unknown as PartComponent<"span", State["itemIndicator"], ItemIndicatorProps>

export interface GroupProps extends PartComponentProps {
  id?: string | undefined
}

const Group = defineComponent({
  name: "ListboxGroup",
  inheritAttrs: false,
  props: { id: String },
  setup(props, { attrs, slots }) {
    const generated = useId()
    const group = scope.use().group(props.id ?? generated)
    provide(GROUP, group)
    const Element = partComponent("ListboxGroupElement", "div", () => group.root)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["group"], GroupProps>

const GroupLabel = partComponent<"div", State["groupLabel"]>("ListboxGroupLabel", "div", () => {
  const group = inject(GROUP, undefined)
  if (!group) throw new Error("A Listbox.GroupLabel must be inside <Listbox.Group>")
  return group.label
})

export type GroupLabelProps = PartComponentProps
export const Listbox = { Root, Item, ItemIndicator, Group, GroupLabel }
