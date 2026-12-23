import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { AccordionValueChangeReason } from "@kirana-ui/core/reasons"
import { createAccordion } from "@kirana-ui/core/accordion"
import type {
  AccordionItem,
  AccordionItemOptions,
  AccordionProps,
  Accordion as Controller,
} from "@kirana-ui/core/accordion"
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
  Changes,
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"accordion">

const scope = context<Controller>("Accordion")
// The item as it is now: made again for another value.
const ITEM: InjectionKey<Readonly<Ref<AccordionItem>>> = Symbol("AccordionItem")
const ANY = null as unknown as PropType<unknown>

function useItem(): Readonly<Ref<AccordionItem>> {
  const item = inject(ITEM, undefined)
  if (!item) throw new Error("An Accordion part must be inside <Accordion.Item>")
  return item
}

const RootElement = partComponent("AccordionRootElement", "div", () => scope.use().root)

export type RootProps<Value = unknown> = Omit<AccordionProps<Value>, "id" | "onValueChange"> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits<Value = unknown> = Changes<
  "value",
  Value[],
  ChangeDetails<AccordionValueChangeReason>
>

/** `v-model:value` (a list), or `value` with `@value-change="(value, details) => …"`. */
const Root = defineComponent({
  name: "AccordionRoot",
  inheritAttrs: false,
  props: {
    value: optional(Array as PropType<readonly unknown[]>),
    defaultValue: Array as PropType<readonly unknown[]>,
    multiple: Boolean,
    disabled: Boolean,
    orientation: String as PropType<Orientation>,
    loopFocus: optional(Boolean),
    /**
     * Whether the arrows wrap from the last item to the first.
     * @deprecated Use `loopFocus`, which wins when both are given.
     */
    loop: optional(Boolean),
    id: String,
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const direction = useDirectionAround()
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    scope.provide(
      controller(within(createAccordion, { direction }), () => ({
        id: props.id ?? generated,
        value: ownValue(props.value),
        defaultValue: ownValue(props.defaultValue),
        multiple: props.multiple,
        disabled: props.disabled,
        orientation: props.orientation,
        loop: props.loop,
        loopFocus: props.loopFocus,
        onValueChange(value: unknown[], details: ChangeDetails<AccordionValueChangeReason>) {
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

export interface ItemProps extends AccordionItemOptions, PartComponentProps {
  /** What tells this item from the others; an item that is given none makes its own. */
  value?: unknown
}

/** `value` tells this item from the others; an item that is given none makes its own. */
const Item = defineComponent({
  name: "AccordionItem",
  inheritAttrs: false,
  props: { value: { type: ANY, default: undefined as unknown }, disabled: optional(Boolean) },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ disabled: props.disabled }))
    const generated = useId()
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const made = scope.use()
    // Made again for another value: a page that keeps its items by place gives one another.
    const item = computed(() =>
      made.item(value.value === undefined ? generated : value.value, () => defined(options.get()))
    )
    provide(ITEM, item)
    mounting(item)
    const Element = partComponent("AccordionItemElement", "div", () =>
      computed(() => item.value.root)
    )
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

const PanelElement = partComponent("AccordionPanelElement", "div", () => {
  const item = useItem()
  return computed(() => item.value.panel)
})

export interface PanelProps extends PartComponentProps {
  /** Keeps the closed panel in the page, `hidden`. */
  keepMounted?: boolean | undefined
}

/** `keep-mounted` keeps the closed panel in the page, `hidden`. */
const Panel = defineComponent({
  name: "AccordionPanel",
  inheritAttrs: false,
  props: { keepMounted: Boolean },
  setup(props, { attrs, slots }) {
    const item = useItem()
    const mounted = fromSignal(computed(() => item.value.mounted))
    return () => (mounted.value || props.keepMounted ? h(PanelElement, attrs, slots) : null)
  },
}) as unknown as PartComponent<"div", State["panel"], PanelProps>

export type HeaderProps = PartComponentProps
export type TriggerProps = PartComponentProps
export const Accordion = {
  Root,
  Item,
  Header: partComponent<"h3", State["header"]>("AccordionHeader", "h3", () => {
    const item = useItem()
    return computed(() => item.value.header)
  }),
  Trigger: partComponent<"button", State["trigger"]>("AccordionTrigger", "button", () => {
    const item = useItem()
    return computed(() => item.value.trigger)
  }),
  Panel,
}
