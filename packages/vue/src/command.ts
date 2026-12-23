import type { ChangeDetails, ChangeNotice } from "@kirana-ui/core"
import type {
  CommandHighlightedValueChangeReason,
  CommandInputValueChangeReason,
  CommandItemSelectReason,
} from "@kirana-ui/core/reasons"
import { createCommand } from "@kirana-ui/core/command"
import type {
  CommandGroup,
  CommandItemOptions,
  CommandProps,
  Command as Controller,
} from "@kirana-ui/core/command"
import { computed, defineComponent, h, inject, provide, useId } from "vue"
import type { InjectionKey, PropType } from "vue"

import { context, controller, fromSignal, optional, partComponent, toSignal } from "./runtime.ts"
import type { Changes, PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"

type State = StatesOf<"command">

const scope = context<Controller>("Command")
const GROUP: InjectionKey<CommandGroup> = Symbol("CommandGroup")

const RootElement = partComponent("CommandRootElement", "div", () => scope.use().root)

export type RootProps = Omit<
  CommandProps,
  "id" | "onInputValueChange" | "onSelect" | "onHighlightedValueChange"
> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits = Changes<
  "inputValue",
  string,
  ChangeDetails<CommandInputValueChangeReason>
> &
  Changes<"highlightedValue", string | null, ChangeDetails<CommandHighlightedValueChangeReason>> & {
    /** An item was chosen: its value. Heard after the item's own `@select`. */
    select: (value: string, details: ChangeNotice<CommandItemSelectReason>) => void
  }

const TEXT_OR_NULL = null as unknown as PropType<string | null>

/** `v-model:inputValue`, `v-model:highlightedValue`; `@select` hears the item chosen. */
const Root = defineComponent({
  name: "CommandRoot",
  inheritAttrs: false,
  props: {
    inputValue: String,
    defaultInputValue: String,
    highlightedValue: { type: TEXT_OR_NULL, default: undefined as unknown },
    defaultHighlightedValue: { type: TEXT_OR_NULL, default: undefined as unknown },
    filter: {
      type: null as unknown as PropType<CommandProps["filter"]>,
      default: undefined,
    },
    loop: Boolean,
    autoHighlight: optional(Boolean),
    disabled: Boolean,
    virtualized: Object as PropType<CommandProps["virtualized"]>,
    id: String,
  },
  emits: [
    "update:inputValue",
    "inputValueChange",
    "update:highlightedValue",
    "highlightedValueChange",
    "select",
  ],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    scope.provide(
      controller(createCommand, () => ({
        id: props.id ?? generated,
        inputValue: props.inputValue,
        defaultInputValue: props.defaultInputValue,
        highlightedValue: props.highlightedValue as string | null | undefined,
        defaultHighlightedValue: props.defaultHighlightedValue as string | null | undefined,
        filter: props.filter,
        loop: props.loop,
        autoHighlight: props.autoHighlight,
        disabled: props.disabled,
        virtualized: props.virtualized,
        onInputValueChange(value: string, details: ChangeDetails<CommandInputValueChangeReason>) {
          emit("inputValueChange", value, details)
          if (!details.canceled) emit("update:inputValue", value)
        },
        onHighlightedValueChange(
          value: string | null,
          details: ChangeDetails<CommandHighlightedValueChangeReason>
        ) {
          emit("highlightedValueChange", value, details)
          if (!details.canceled) emit("update:highlightedValue", value)
        },
        onSelect: (value: string, details: ChangeNotice<CommandItemSelectReason>) =>
          emit("select", value, details),
      }))
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["root"], RootProps, RootEmits>

const EmptyElement = partComponent("CommandEmptyElement", "div", () => scope.use().emptyPart)

export type EmptyProps = PartComponentProps

/** Drawn while no item is shown for what was typed. */
const Empty = defineComponent({
  name: "CommandEmpty",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const empty = fromSignal(scope.use().empty)
    return () => (empty.value ? h(EmptyElement, attrs, slots) : null)
  },
}) as unknown as PartComponent<"div", State["empty"], EmptyProps>

export interface GroupProps extends PartComponentProps {
  id?: string | undefined
  /** Stays while none of its items is shown for what is typed; they are still filtered. */
  alwaysRender?: boolean | undefined
}

/** Items under a `<Command.GroupHeading>`. Hidden while none of them is shown. */
const Group = defineComponent({
  name: "CommandGroup",
  inheritAttrs: false,
  props: { id: String, alwaysRender: Boolean },
  setup(props, { attrs, slots }) {
    const generated = useId()
    const options = toSignal(() => ({ alwaysRender: props.alwaysRender }))
    const group = scope.use().group(props.id ?? generated, () => options.get().alwaysRender)
    provide(GROUP, group)
    const Element = partComponent("CommandGroupElement", "div", () => group.part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["group"], GroupProps>

export type GroupHeadingProps = PartComponentProps

const GroupHeading = defineComponent({
  name: "CommandGroupHeading",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const part = inject(GROUP, undefined)?.heading ?? scope.use().heading
    const Element = partComponent("CommandGroupHeadingElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["groupHeading"], GroupHeadingProps>

export interface ItemProps extends Omit<CommandItemOptions, "id" | "onSelect">, PartComponentProps {
  /** What `@select` is told when this item is chosen; its `label`, or its text, when left out. */
  value?: string | undefined
  id?: string | undefined
}

export type ItemEmits = {
  /** This item was chosen: told what the root's `@select` is told, before it. */
  select: (value: string, details: ChangeNotice<CommandItemSelectReason>) => void
}

/** `label` is what is filtered, the item's text when left out; `keywords` are other words for it. */
const Item = defineComponent({
  name: "CommandItem",
  inheritAttrs: false,
  props: {
    value: { type: String, default: undefined },
    disabled: optional(Boolean),
    label: String,
    keywords: Array as PropType<readonly string[]>,
    alwaysRender: Boolean,
    index: Number,
    id: String,
  },
  emits: ["select"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const onSelect = (value: string, details: ChangeNotice<CommandItemSelectReason>) =>
      emit("select", value, details)
    const options = toSignal(() => ({
      disabled: props.disabled,
      label: props.label,
      keywords: props.keywords,
      alwaysRender: props.alwaysRender,
      onSelect,
      index: props.index,
      id: props.id ?? generated,
    }))
    const made = scope.use()
    const group = inject(GROUP, undefined)
    // Made again for another value: a page that keeps its items by place gives one another.
    const part = computed(() => made.item(props.value, () => options.get(), group))
    const Element = partComponent("CommandItemElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps, ItemEmits>

export interface SeparatorProps extends PartComponentProps {
  /** Keeps the line while something is typed. */
  alwaysRender?: boolean | undefined
}

/** A line between groups: gone while something is typed, unless `always-render`. */
const Separator = defineComponent({
  name: "CommandSeparator",
  inheritAttrs: false,
  props: { alwaysRender: Boolean },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ alwaysRender: props.alwaysRender }))
    const part = scope.use().separator(() => options.get().alwaysRender)
    const Element = partComponent("CommandSeparatorElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["separator"], SeparatorProps>

export type InputProps = PartComponentProps
export type ListProps = PartComponentProps
export const Command = {
  Root,
  Input: partComponent<"input", State["input"]>("CommandInput", "input", () => scope.use().input),
  List: partComponent<"div", State["list"]>("CommandList", "div", () => scope.use().list),
  Empty,
  Group,
  GroupHeading,
  Item,
  Separator,
}
