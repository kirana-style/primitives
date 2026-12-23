import { within } from "@kirana-ui/core"
import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
import type {
  TriggerMenuItemSelectReason,
  TriggerMenuOpenChangeReason,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectReason,
} from "@kirana-ui/core/reasons"
import type {
  TriggerMenu as Controller,
  TriggerMenuChangeDetails,
  TriggerMenuChangeNotice,
  TriggerMenuGroup,
  TriggerMenuItemOptions,
  TriggerMenuProps,
} from "@kirana-ui/core/trigger-menu"
import { computed, defineComponent, h, inject, provide, useId } from "vue"
import type { Component, InjectionKey, PropType, PublicProps } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { positionerComponent } from "./popover.ts"
import {
  context,
  controller,
  fromSignal,
  optional,
  partComponent,
  portalComponent,
  toSignal,
} from "./runtime.ts"
import type {
  Changes,
  Listeners,
  PartComponent,
  PartComponentProps,
  PlainInstance,
  StatesOf,
} from "./runtime.ts"

export type { PortalProps, PositionerProps } from "./popover.ts"

type State = StatesOf<"triggerMenu">

const scope = context<Controller>("TriggerMenu")
const GROUP: InjectionKey<TriggerMenuGroup> = Symbol("TriggerMenuGroup")

export type RootProps = Omit<
  TriggerMenuProps,
  "id" | "onOpenChange" | "onQueryChange" | "onSelect"
> & { id?: string | undefined }

export type RootEmits = Changes<
  "open",
  boolean,
  TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>
> & {
  /** The text after the trigger changed. */
  queryChange: (
    query: string,
    details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>
  ) => void
  /** An item was chosen: its value. Heard after the item's own `@select`. */
  select: (value: string, details: TriggerMenuChangeDetails<TriggerMenuSelectReason>) => void
}

/** `v-model:open`, `@query-change` and `@select`; the field and the popup are its parts. */
const Root = defineComponent({
  name: "TriggerMenuRoot",
  props: {
    triggers: Array as PropType<readonly string[]>,
    open: optional(Boolean),
    insertText: Function as PropType<TriggerMenuProps["insertText"]>,
    filter: {
      type: null as unknown as PropType<TriggerMenuProps["filter"]>,
      default: undefined,
    },
    loop: optional(Boolean),
    autoHighlight: optional(Boolean),
    id: String,
  },
  emits: ["update:open", "openChange", "queryChange", "select"],
  setup(props, { slots, emit }) {
    const generated = useId()
    scope.provide(
      controller(within(createTriggerMenu, { direction: useDirectionAround() }), () => ({
        id: props.id ?? generated,
        triggers: props.triggers,
        open: props.open,
        insertText: props.insertText,
        filter: props.filter,
        loop: props.loop,
        autoHighlight: props.autoHighlight,
        onOpenChange(
          open: boolean,
          details: TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>
        ) {
          emit("openChange", open, details)
          if (!details.canceled) emit("update:open", open)
        },
        onQueryChange: (
          query: string,
          details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>
        ) => emit("queryChange", query, details),
        onSelect: (value: string, details: TriggerMenuChangeDetails<TriggerMenuSelectReason>) =>
          emit("select", value, details),
      }))
    )
    return () => slots.default?.()
  },
}) as unknown as new (
  props: RootProps & Listeners<RootEmits> & PublicProps
) => PlainInstance<RootProps, RootEmits, {}>

const EmptyElement = partComponent("TriggerMenuEmptyElement", "div", () => scope.use().emptyPart)

export type EmptyProps = PartComponentProps

/** Drawn while no item is shown for what was typed after the trigger. */
const Empty = defineComponent({
  name: "TriggerMenuEmpty",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const empty = fromSignal(scope.use().empty)
    return () => (empty.value ? h(EmptyElement, attrs, slots) : null)
  },
}) as unknown as PartComponent<"div", State["empty"], EmptyProps>

export interface GroupProps extends PartComponentProps {
  id?: string | undefined
  /** The trigger its items answer: they are hidden while another was typed. */
  trigger?: string | undefined
}

/** Items that belong together, named by their `<TriggerMenu.GroupLabel>`. */
const Group = defineComponent({
  name: "TriggerMenuGroup",
  inheritAttrs: false,
  props: { id: String, trigger: String },
  setup(props, { attrs, slots }) {
    const generated = useId()
    const options = toSignal(() => ({ trigger: props.trigger }))
    const group = scope.use().group(props.id ?? generated, () => options.get().trigger)
    provide(GROUP, group)
    const Element = partComponent("TriggerMenuGroupElement", "div", () => group.part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["group"], GroupProps>

export type GroupLabelProps = PartComponentProps

/** A group's name. Outside a group it is plain text, and names nothing. */
const GroupLabel = defineComponent({
  name: "TriggerMenuGroupLabel",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const part = inject(GROUP, undefined)?.label ?? scope.use().groupLabel
    const Element = partComponent("TriggerMenuGroupLabelElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["groupLabel"], GroupLabelProps>

export interface ItemProps
  extends Omit<TriggerMenuItemOptions, "id" | "onSelect">, PartComponentProps {
  /** What `@select` is told when this item is chosen; its `label`, or its text, when left out. */
  value?: string | undefined
  id?: string | undefined
}

export type ItemEmits = {
  /** This item was chosen: told what the root's `@select` is told, before it. */
  select: (value: string, details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>) => void
}

/** `label` is what is filtered and written, the item's text when left out. */
const Item = defineComponent({
  name: "TriggerMenuItem",
  inheritAttrs: false,
  props: {
    value: { type: String, default: undefined },
    disabled: optional(Boolean),
    label: String,
    keywords: Array as PropType<readonly string[]>,
    trigger: String,
    id: String,
  },
  emits: ["select"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const onSelect = (
      value: string,
      details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>
    ) => emit("select", value, details)
    const options = toSignal(() => ({
      disabled: props.disabled,
      label: props.label,
      keywords: props.keywords,
      trigger: props.trigger,
      onSelect,
      id: props.id ?? generated,
    }))
    const made = scope.use()
    const group = inject(GROUP, undefined)
    // Made again for another value: a page that keeps its items by place gives one another.
    const part = computed(() => made.item(props.value, () => options.get(), group))
    const Element = partComponent("TriggerMenuItemElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps, ItemEmits>

export interface InputProps extends PartComponentProps {
  /** The text: `v-model`. What the menu writes is typed through the field, so it follows. */
  modelValue?: string | undefined
}
export type TextareaProps = InputProps
export type InputEmits = { "update:modelValue": (value: string) => void }

/** A field of the menu's, on its element: `v-model` is its text. */
function field<Tag extends "input" | "textarea">(name: string, tag: Tag) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { modelValue: String },
    emits: ["update:modelValue"],
    setup(props, { attrs, slots, emit }) {
      // One element of two kinds: drawn by its tag, whichever it is.
      const Element: Component = partComponent(`${name}Element`, tag, () => scope.use()[tag])
      return () =>
        h(
          Element,
          {
            ...attrs,
            ...(props.modelValue === undefined ? {} : { value: props.modelValue }),
            onInput: (event: Event) => {
              emit("update:modelValue", (event.target as HTMLInputElement).value)
              ;(attrs.onInput as ((event: Event) => void) | undefined)?.(event)
            },
          },
          slots
        )
    },
  }) as unknown as PartComponent<Tag, State[Tag], InputProps, InputEmits>
}

export type PopupProps = PartComponentProps
export const TriggerMenu = {
  Root,
  Input: field("TriggerMenuInput", "input"),
  Textarea: field("TriggerMenuTextarea", "textarea"),
  Portal: portalComponent("TriggerMenuPortal", () => scope.use().mounted),
  Positioner: positionerComponent<State["positioner"]>(
    "TriggerMenuPositioner",
    () => scope.use(),
    partComponent("TriggerMenuPositionerElement", "div", () => scope.use().positioner)
  ),
  Popup: partComponent<"div", State["popup"]>("TriggerMenuPopup", "div", () => scope.use().popup),
  Empty,
  Group,
  GroupLabel,
  Item,
}
