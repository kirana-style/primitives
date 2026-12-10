import { within } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type {
  YearPickerPageChangeReason,
  YearPickerValueChangeReason,
} from "@kirana-ui/core/reasons"
import { createYearPicker } from "@kirana-ui/core/year-picker"
import type {
  YearPicker as Controller,
  YearPickerMode,
  YearPickerProps,
  YearPickerValue,
  YearPickerValueOf,
  YearPickerYear,
} from "@kirana-ui/core/year-picker"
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

type State = StatesOf<"yearPicker">

const scope = context<Controller>("YearPicker")

const RootElement = partComponent("YearPickerRootElement", "div", () => scope.use().root)

/** `value` and its events are typed by `mode`: a year, or a range of years. */
export type RootProps<Mode extends YearPickerMode = "single"> = Omit<
  YearPickerProps<Mode>,
  "id" | "onValueChange" | "onPageChange"
> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits<Mode extends YearPickerMode = "single"> = Changes<
  "value",
  YearPickerValueOf<Mode>,
  ChangeDetails<YearPickerValueChangeReason>
> &
  Changes<"page", string, ChangeDetails<YearPickerPageChangeReason>>

/**
 * `v-model:value`, `@value-change="(value, details) => …"`; `v-model:page` (the first day of the
 * page's first year), `@page-change="(page, details) => …"`.
 */
const Root = defineComponent({
  name: "YearPickerRoot",
  inheritAttrs: false,
  props: {
    value: optional([String, Object] as PropType<YearPickerValue>),
    defaultValue: [String, Object] as PropType<YearPickerValue>,
    mode: String as PropType<YearPickerMode>,
    required: Boolean,
    yearsPerPage: Number,
    page: optional(String),
    defaultPage: String,
    defaultFocusedValue: String,
    locale: String,
    calendarSystem: Object as PropType<YearPickerProps["calendarSystem"]>,
    min: String,
    max: String,
    isYearUnavailable: Function as PropType<(year: string) => boolean>,
    disabled: Boolean,
    readOnly: Boolean,
    columns: Number,
    name: String,
    form: String,
    id: String,
  },
  emits: ["update:value", "valueChange", "update:page", "pageChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const field = useFieldAround()
    scope.provide(
      controller(within(createYearPicker, { field, direction: useDirectionAround() }), () => ({
        id: props.id ?? generated,
        value: props.value,
        defaultValue: props.defaultValue,
        mode: props.mode,
        required: props.required,
        yearsPerPage: props.yearsPerPage,
        page: props.page,
        defaultPage: props.defaultPage,
        defaultFocusedValue: props.defaultFocusedValue,
        locale: props.locale,
        calendarSystem: props.calendarSystem,
        min: props.min,
        max: props.max,
        isYearUnavailable: props.isYearUnavailable,
        disabled: props.disabled,
        readOnly: props.readOnly,
        columns: props.columns,
        name: props.name,
        form: props.form,
        onValueChange(value: YearPickerValue, details: ChangeDetails<YearPickerValueChangeReason>) {
          emit("valueChange", value, details)
          if (!details.canceled) emit("update:value", value)
        },
        onPageChange(page: string, details: ChangeDetails<YearPickerPageChangeReason>) {
          emit("pageChange", page, details)
          if (!details.canceled) emit("update:page", page)
        },
      }))
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Mode extends YearPickerMode = "single", As extends string = "div">(
  props: PartGiven<As, RootProps<Mode>, RootEmits<Mode>> & PublicProps
) => PartInstance<As, RootProps<Mode>, RootEmits<Mode>, { state: State["root"] }>

export type HeadingProps = PartComponentProps

/** Names the years of the page shown, unless it is given something else to say. */
const Heading = defineComponent({
  name: "YearPickerHeading",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const made = scope.use()
    const title = fromSignal(made.title)
    // With `as-child` the caller's element holds the text, unless it writes its own.
    const HeadingElement = partComponent(
      "YearPickerHeadingElement",
      "div",
      () => made.heading,
      written(() => title.value)
    )
    return () => h(HeadingElement, attrs, slots.default ?? (() => title.value))
  },
}) as unknown as PartComponent<"div", State["heading"], HeadingProps>

export type RowsProps = Record<never, never>

/** Its slot once for each row of the page shown, `columns` years each: `v-slot="{ row }"`. */
const Rows = defineComponent({
  name: "YearPickerRows",
  setup(_, { slots }) {
    const rows = fromSignal(scope.use().rows)
    return () =>
      rows.value.map((row) => h(Fragment, { key: row[0]!.year }, slots.default?.({ row })))
  },
}) as unknown as PlainComponent<RowsProps, {}, { row: readonly YearPickerYear[] }>

export interface CellProps extends PartComponentProps {
  /** The year it is for, as its first day: a row of the `Rows` around it gives it. */
  year: string
}
export interface YearProps extends PartComponentProps {
  /** The year it is the button of, as its first day. Left out, the `YearPicker.Cell`'s it is inside. */
  year?: string | undefined
}
export type PreviousProps = PartComponentProps
export type NextProps = PartComponentProps
export type GridProps = PartComponentProps
export type InputProps = PartComponentProps

// The year a cell holds, for the button inside it.
const CELL: InjectionKey<string> = Symbol("YearPickerCell")

const yearly = <Tag extends string, Member extends "cell" | "year", Props>(
  name: string,
  tag: Tag,
  member: Member
) =>
  defineComponent({
    name,
    inheritAttrs: false,
    props: { year: { type: String, required: member === "cell" } },
    setup(props, { attrs, slots }) {
      const year = props.year ?? inject(CELL, undefined)
      if (year === undefined)
        throw new Error(`<${name}> needs a year or a YearPicker.Cell around it`)
      if (member === "cell") provide(CELL, year)
      const part = scope.use()[member](year)
      const Element = partComponent<string>(`${name}Element`, tag, () => part)
      return () => h(Element, attrs, slots)
    },
  }) as unknown as PartComponent<Tag, State[Member], Props>

export const YearPicker = {
  Root,
  Heading,
  Previous: partComponent<"button", State["previous"]>(
    "YearPickerPrevious",
    "button",
    () => scope.use().previous
  ),
  Next: partComponent<"button", State["next"]>("YearPickerNext", "button", () => scope.use().next),
  Grid: partComponent<"table", State["grid"]>("YearPickerGrid", "table", () => scope.use().grid),
  Rows,
  Cell: yearly<"td", "cell", CellProps>("YearPickerCell", "td", "cell"),
  Year: yearly<"button", "year", YearProps>("YearPickerYear", "button", "year"),
  /** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
  Input: partComponent<"input", State["input"]>(
    "YearPickerInput",
    "input",
    () => scope.use().input
  ),
}
