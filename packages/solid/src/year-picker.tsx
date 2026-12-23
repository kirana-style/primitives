import { within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type {
  YearPickerPageChangeReason,
  YearPickerValueChangeReason,
} from "@kirana-ui/core/reasons"
import { createYearPicker } from "@kirana-ui/core/year-picker"
import type {
  YearPicker as Controller,
  YearPickerMode,
  YearPickerYear,
  YearPickerProps,
  YearPickerValue,
  YearPickerValueOf,
} from "@kirana-ui/core/year-picker"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { For, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { Part, controller, fromSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["yearPicker"]

const Context = createContext<Controller | null>(null)

function useYearPicker(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A YearPicker part must be inside <YearPicker.Root>")
  return made
}

// The year a cell holds, for the button inside it.
const CellContext = createContext<string | null>(null)

/** `value` and `onValueChange` are typed by `mode`: a year, or a range of years. */
export type RootProps<Mode extends YearPickerMode = "single"> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<YearPickerProps<Mode>, "id"> & { id?: string | undefined }
>

function Root<Mode extends YearPickerMode = "single">(props: RootProps<Mode>): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "defaultValue",
    "onValueChange",
    "mode",
    "required",
    "yearsPerPage",
    "page",
    "defaultPage",
    "onPageChange",
    "defaultFocusedValue",
    "locale",
    "calendarSystem",
    "min",
    "max",
    "isYearUnavailable",
    "disabled",
    "readOnly",
    "columns",
    "name",
    "form",
    "id",
  ])
  const generated = createUniqueId()
  const around = {
    field: useContext(FieldContext) ?? undefined,
    direction: useContext(DirectionContext) ?? undefined,
  }
  const made = controller(within(createYearPicker, around), () => ({
    id: local.id ?? generated,
    // The core holds either mode's value; the caller's is its mode's.
    value: local.value as YearPickerValue | undefined,
    defaultValue: local.defaultValue as YearPickerValue | undefined,
    mode: local.mode,
    required: local.required,
    yearsPerPage: local.yearsPerPage,
    page: local.page,
    defaultPage: local.defaultPage,
    defaultFocusedValue: local.defaultFocusedValue,
    locale: local.locale,
    calendarSystem: local.calendarSystem,
    min: local.min,
    max: local.max,
    isYearUnavailable: local.isYearUnavailable,
    disabled: local.disabled,
    readOnly: local.readOnly,
    columns: local.columns,
    name: local.name,
    form: local.form,
    onValueChange: (value: YearPickerValue, details: ChangeDetails<YearPickerValueChangeReason>) =>
      local.onValueChange?.(value as YearPickerValueOf<Mode>, details),
    onPageChange: (page: string, details: ChangeDetails<YearPickerPageChangeReason>) =>
      local.onPageChange?.(page, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type HeadingProps = PartComponentProps<"div", StateOf<Parts["heading"]>>

/** Names the years of the page shown, unless it is given something else to say. */
function Heading(props: HeadingProps): JSX.Element {
  const made = useYearPicker()
  const title = fromSignal(made.title)
  return (
    <Part of={made.heading} tag="div" {...props}>
      {props.children ?? title()}
    </Part>
  )
}

export type PreviousProps = PartComponentProps<"button", StateOf<Parts["previous"]>>
export type NextProps = PartComponentProps<"button", StateOf<Parts["next"]>>
export type GridProps = PartComponentProps<"table", StateOf<Parts["grid"]>>

const Previous = (props: PreviousProps) => (
  <Part of={useYearPicker().previous} tag="button" {...props} />
)
const Next = (props: NextProps) => <Part of={useYearPicker().next} tag="button" {...props} />
const Grid = (props: GridProps) => <Part of={useYearPicker().grid} tag="table" {...props} />

export type RowsProps = { children: (row: readonly YearPickerYear[]) => JSX.Element }

/**
 * Draws its child once for each row of the page shown, `columns` years each. A row is kept by its
 * first year, as on the other adapters, and each of its years by its place, reading the row now
 * there: a year still shown keeps its element, and focus.
 */
function Rows(props: RowsProps): JSX.Element {
  const rows = fromSignal(useYearPicker().rows)
  return (
    <For each={rows()} keyed={(row) => row[0]!.year}>
      {(row) =>
        untrack(() =>
          props.children(
            row().map((_, at) => ({
              get year() {
                return row()[at]!.year
              },
              get index() {
                return row()[at]!.index
              },
              get label() {
                return row()[at]!.label
              },
            }))
          )
        )
      }
    </For>
  )
}

export type CellProps = PartComponentProps<
  "td",
  StateOf<Parts["cell"]>,
  {
    /** The year it holds, as its first day: as the `Rows` around it gave it. A `Year` inside takes it too. */
    year: string
  }
>

function Cell(props: CellProps): JSX.Element {
  const [local, rest] = split(props, ["year"])
  // A cell is its year for as long as it is in the page.
  const year = untrack(() => local.year)
  const part = useYearPicker().cell(year)
  return (
    <CellContext value={year}>
      <Part of={part} tag="td" {...rest} />
    </CellContext>
  )
}

export type YearProps = PartComponentProps<
  "button",
  StateOf<Parts["year"]>,
  {
    /** The year it is the button of, as its first day. Left out, the `YearPicker.Cell`'s it is inside. */
    year?: string | undefined
  }
>

function Year(props: YearProps): JSX.Element {
  const [local, rest] = split(props, ["year"])
  const year = untrack(() => local.year) ?? useContext(CellContext)
  if (year == null)
    throw new Error("<YearPicker.Year> needs a year or a <YearPicker.Cell> around it")
  return <Part of={useYearPicker().year(year)} tag="button" {...rest} />
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
const Input = (props: InputProps) => <Part of={useYearPicker().input} tag="input" {...props} />

export const YearPicker = {
  Root,
  Heading,
  Previous,
  Next,
  Grid,
  Rows,
  Cell,
  Year,
  Input,
}
