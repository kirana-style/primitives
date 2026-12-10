import { within } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type {
  MonthPickerValueChangeReason,
  MonthPickerYearChangeReason,
} from "@kirana-ui/core/reasons"
import { createMonthPicker } from "@kirana-ui/core/month-picker"
import type {
  MonthPicker as Controller,
  MonthPickerMode,
  MonthPickerMonth,
  MonthPickerProps,
  MonthPickerValue,
  MonthPickerValueOf,
} from "@kirana-ui/core/month-picker"
import { Fragment, defineComponent, h, inject, provide, useId } from "vue"
import type { InjectionKey, PropType, PublicProps } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { written } from "./element.ts"
import { useFieldAround } from "./field-context.ts"
import { context, controller, fromSignal, optional, partComponent } from "./runtime.ts"
import type {
  Changes,
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  PlainComponent,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"monthPicker">

const scope = context<Controller>("MonthPicker")

const RootElement = partComponent("MonthPickerRootElement", "div", () => scope.use().root)

/** `value` and its events are typed by `mode`: a month, or a range of months. */
export type RootProps<Mode extends MonthPickerMode = "single"> = Omit<
  MonthPickerProps<Mode>,
  "id" | "onValueChange" | "onYearChange"
> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits<Mode extends MonthPickerMode = "single"> = Changes<
  "value",
  MonthPickerValueOf<Mode>,
  ChangeDetails<MonthPickerValueChangeReason>
> &
  Changes<"year", string, ChangeDetails<MonthPickerYearChangeReason>>

/**
 * `v-model:value`, `@value-change="(value, details) => …"`; `v-model:year` (the first day of the
 * year shown), `@year-change="(year, details) => …"`.
 */
const Root = defineComponent({
  name: "MonthPickerRoot",
  inheritAttrs: false,
  props: {
    value: optional([String, Object] as PropType<MonthPickerValue>),
    defaultValue: [String, Object] as PropType<MonthPickerValue>,
    mode: String as PropType<MonthPickerMode>,
    required: Boolean,
    year: optional(String),
    defaultYear: String,
    defaultFocusedValue: String,
    locale: String,
    calendarSystem: Object as PropType<MonthPickerProps["calendarSystem"]>,
    min: String,
    max: String,
    isMonthUnavailable: Function as PropType<(month: string) => boolean>,
    disabled: Boolean,
    readOnly: Boolean,
    columns: Number,
    name: String,
    form: String,
    id: String,
  },
  emits: ["update:value", "valueChange", "update:year", "yearChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const field = useFieldAround()
    scope.provide(
      controller(within(createMonthPicker, { field, direction: useDirectionAround() }), () => ({
        id: props.id ?? generated,
        value: props.value,
        defaultValue: props.defaultValue,
        mode: props.mode,
        required: props.required,
        year: props.year,
        defaultYear: props.defaultYear,
        defaultFocusedValue: props.defaultFocusedValue,
        locale: props.locale,
        calendarSystem: props.calendarSystem,
        min: props.min,
        max: props.max,
        isMonthUnavailable: props.isMonthUnavailable,
        disabled: props.disabled,
        readOnly: props.readOnly,
        columns: props.columns,
        name: props.name,
        form: props.form,
        onValueChange(
          value: MonthPickerValue,
          details: ChangeDetails<MonthPickerValueChangeReason>
        ) {
          emit("valueChange", value, details)
          if (!details.canceled) emit("update:value", value)
        },
        onYearChange(year: string, details: ChangeDetails<MonthPickerYearChangeReason>) {
          emit("yearChange", year, details)
          if (!details.canceled) emit("update:year", year)
        },
      }))
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Mode extends MonthPickerMode = "single", As extends string = "div">(
  props: PartGiven<As, RootProps<Mode>, RootEmits<Mode>> & PublicProps
) => PartInstance<As, RootProps<Mode>, RootEmits<Mode>, { state: State["root"] }>

export type HeadingProps = PartComponentProps

/** Names the year shown, unless it is given something else to say. */
const Heading = defineComponent({
  name: "MonthPickerHeading",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const made = scope.use()
    const title = fromSignal(made.title)
    // With `as-child` the caller's element holds the text, unless it writes its own.
    const HeadingElement = partComponent(
      "MonthPickerHeadingElement",
      "div",
      () => made.heading,
      written(() => title.value)
    )
    return () => h(HeadingElement, attrs, slots.default ?? (() => title.value))
  },
}) as unknown as PartComponent<"div", State["heading"], HeadingProps>

export type RowsProps = Record<never, never>

/** Its slot once for each row of the year shown, `columns` months each: `v-slot="{ row }"`. */
const Rows = defineComponent({
  name: "MonthPickerRows",
  setup(_, { slots }) {
    const rows = fromSignal(scope.use().rows)
    return () =>
      rows.value.map((row) => h(Fragment, { key: row[0]!.month }, slots.default?.({ row })))
  },
}) as unknown as PlainComponent<RowsProps, {}, { row: readonly MonthPickerMonth[] }>

export interface CellProps extends PartComponentProps {
  /** The month it is for, as its first day: a row of the `Rows` around it gives it. */
  month: string
}
export interface MonthProps extends PartComponentProps {
  /** The month it is the button of, as its first day. Left out, the `MonthPicker.Cell`'s it is inside. */
  month?: string | undefined
}
export type PreviousProps = PartComponentProps
export type NextProps = PartComponentProps
export type GridProps = PartComponentProps
export type InputProps = PartComponentProps

// The month a cell holds, for the button inside it.
const CELL: InjectionKey<string> = Symbol("MonthPickerCell")

const monthly = <Tag extends string, Member extends "cell" | "month", Props>(
  name: string,
  tag: Tag,
  member: Member
) =>
  defineComponent({
    name,
    inheritAttrs: false,
    props: { month: { type: String, required: member === "cell" } },
    setup(props, { attrs, slots }) {
      const month = props.month ?? inject(CELL, undefined)
      if (month === undefined)
        throw new Error(`<${name}> needs a month or a MonthPicker.Cell around it`)
      if (member === "cell") provide(CELL, month)
      const part = scope.use()[member](month)
      const Element = partComponent<string>(`${name}Element`, tag, () => part)
      return () => h(Element, attrs, slots)
    },
  }) as unknown as PartComponent<Tag, State[Member], Props>

export const MonthPicker = {
  Root,
  Heading,
  Previous: partComponent<"button", State["previous"]>(
    "MonthPickerPrevious",
    "button",
    () => scope.use().previous
  ),
  Next: partComponent<"button", State["next"]>("MonthPickerNext", "button", () => scope.use().next),
  Grid: partComponent<"table", State["grid"]>("MonthPickerGrid", "table", () => scope.use().grid),
  Rows,
  Cell: monthly<"td", "cell", CellProps>("MonthPickerCell", "td", "cell"),
  Month: monthly<"button", "month", MonthProps>("MonthPickerMonth", "button", "month"),
  /** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
  Input: partComponent<"input", State["input"]>(
    "MonthPickerInput",
    "input",
    () => scope.use().input
  ),
}
