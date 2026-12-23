import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { SegmentedControlValueChangeReason } from "@kirana-ui/core/reasons"
import { createSegmentedControl } from "@kirana-ui/core/segmented-control"
import type {
  SegmentedControl as Controller,
  SegmentedControlItemOptions,
  SegmentedControlProps,
} from "@kirana-ui/core/segmented-control"
import { computed, defineComponent, h, useId } from "vue"
import type { PropType, PublicProps } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { useFieldAround } from "./field-context.ts"
import { context, controller, optional, ownValue, partComponent, toSignal } from "./runtime.ts"
import type {
  Changes,
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"segmentedControl">

const scope = context<Controller>("SegmentedControl")

const RootElement = partComponent("SegmentedControlRootElement", "div", () => scope.use().root)

export type RootProps<Value = unknown> = Omit<
  SegmentedControlProps<Value>,
  "id" | "onValueChange"
> & {
  id?: string | undefined
} & PartComponentProps

/** The value is `null` when the control is put back to none chosen. */
export type RootEmits<Value = unknown> = Changes<
  "value",
  Value | null,
  ChangeDetails<SegmentedControlValueChangeReason>
>

/** `v-model:value`, or `value` with `@value-change="(value, details) => …"`. */
const Root = defineComponent({
  name: "SegmentedControlRoot",
  inheritAttrs: false,
  props: {
    value: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
    defaultValue: { type: null as unknown as PropType<unknown>, default: null as unknown },
    disabled: Boolean,
    readOnly: Boolean,
    required: Boolean,
    name: String,
    form: String,
    orientation: String as PropType<Orientation>,
    loopFocus: optional(Boolean),
    id: String,
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const field = useFieldAround()
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    scope.provide(
      controller(
        within(createSegmentedControl, { field, direction: useDirectionAround() }),
        () => ({
          id: props.id ?? generated,
          value: ownValue(props.value),
          defaultValue: ownValue(props.defaultValue),
          disabled: props.disabled,
          readOnly: props.readOnly,
          required: props.required,
          name: props.name,
          form: props.form,
          orientation: props.orientation,
          loopFocus: props.loopFocus,
          onValueChange(value: unknown, details: ChangeDetails<SegmentedControlValueChangeReason>) {
            emit("valueChange", value, details)
            if (!details.canceled) emit("update:value", value)
          },
        })
      )
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Value = unknown, As extends string = "div">(
  props: PartGiven<As, RootProps<Value>, RootEmits<Value>> & PublicProps
) => PartInstance<As, RootProps<Value>, RootEmits<Value>, { state: State["root"] }>

export interface ItemProps extends SegmentedControlItemOptions, PartComponentProps {
  /** What the control's value is while this item is the chosen one. */
  value: unknown
}

const Item = defineComponent({
  name: "SegmentedControlItem",
  inheritAttrs: false,
  props: {
    value: { type: null as unknown as PropType<unknown>, required: true },
    disabled: optional(Boolean),
    id: String,
  },
  setup(props, { attrs, slots }) {
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const options = toSignal(() => ({ disabled: props.disabled, id: props.id }))
    const read = () => defined(options.get())
    const control = scope.use()
    // Made again for another value: a page that keeps its items by place gives one another.
    const item = computed(() => control.item(value.value, read))
    const input = computed(() => control.itemInput(value.value, read))
    const Input = partComponent("SegmentedControlItemInput", "input", () => input)
    // Its native input is the element's last child, whatever element the caller asked for.
    const Element = partComponent(
      "SegmentedControlItemElement",
      "span",
      () => item,
      (content) => [content, h(Input)]
    )
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"span", State["item"], ItemProps>

export type IndicatorProps = PartComponentProps

export const SegmentedControl = {
  Root,
  Item,
  Indicator: partComponent<"span", State["indicator"]>(
    "SegmentedControlIndicator",
    "span",
    () => scope.use().indicator
  ),
}
