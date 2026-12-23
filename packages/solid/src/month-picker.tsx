import { within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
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
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { For, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { Part, controller, fromSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["monthPicker"]

const Context = createContext<Controller | null>(null)

function useMonthPicker(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A MonthPicker part must be inside <MonthPicker.Root>")
  return made
}

// The month a cell holds, for the button inside it.
const CellContext = createContext<string | null>(null)

/** `value` and `onValueChange` are typed by `mode`: a month, or a range of months. */
export type RootProps<Mode extends MonthPickerMode = "single"> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<MonthPickerProps<Mode>, "id"> & { id?: string | undefined }
>

function Root<Mode extends MonthPickerMode = "single">(props: RootProps<Mode>): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "defaultValue",
    "onValueChange",
    "mode",
    "required",
    "year",
    "defaultYear",
    "onYearChange",
    "defaultFocusedValue",
    "locale",
    "calendarSystem",
    "min",
    "max",
    "isMonthUnavailable",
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
  const made = controller(within(createMonthPicker, around), () => ({
    id: local.id ?? generated,
    // The core holds either mode's value; the caller's is its mode's.
    value: local.value as MonthPickerValue | undefined,
    defaultValue: local.defaultValue as MonthPickerValue | undefined,
    mode: local.mode,
    required: local.required,
    year: local.year,
    defaultYear: local.defaultYear,
    defaultFocusedValue: local.defaultFocusedValue,
    locale: local.locale,
    calendarSystem: local.calendarSystem,
    min: local.min,
    max: local.max,
    isMonthUnavailable: local.isMonthUnavailable,
    disabled: local.disabled,
    readOnly: local.readOnly,
    columns: local.columns,
    name: local.name,
    form: local.form,
    onValueChange: (
      value: MonthPickerValue,
      details: ChangeDetails<MonthPickerValueChangeReason>
    ) => local.onValueChange?.(value as MonthPickerValueOf<Mode>, details),
    onYearChange: (year: string, details: ChangeDetails<MonthPickerYearChangeReason>) =>
      local.onYearChange?.(year, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type HeadingProps = PartComponentProps<"div", StateOf<Parts["heading"]>>

/** Names the year shown, unless it is given something else to say. */
function Heading(props: HeadingProps): JSX.Element {
  const made = useMonthPicker()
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
  <Part of={useMonthPicker().previous} tag="button" {...props} />
)
const Next = (props: NextProps) => <Part of={useMonthPicker().next} tag="button" {...props} />
const Grid = (props: GridProps) => <Part of={useMonthPicker().grid} tag="table" {...props} />

export type RowsProps = { children: (row: readonly MonthPickerMonth[]) => JSX.Element }

/**
 * Draws its child once for each row of the year shown, `columns` months each. A row is kept by
 * its first month, as on the other adapters, and each of its months by its place, reading the row
 * now there: a month still shown keeps its element, and focus.
 */
function Rows(props: RowsProps): JSX.Element {
  const rows = fromSignal(useMonthPicker().rows)
  return (
    <For each={rows()} keyed={(row) => row[0]!.month}>
      {(row) =>
        untrack(() =>
          props.children(
            row().map((_, at) => ({
              get month() {
                return row()[at]!.month
              },
              get index() {
                return row()[at]!.index
              },
              get short() {
                return row()[at]!.short
              },
              get long() {
                return row()[at]!.long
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
    /** The month it holds, as its first day: as the `Rows` around it gave it. A `Month` inside takes it too. */
    month: string
  }
>

function Cell(props: CellProps): JSX.Element {
  const [local, rest] = split(props, ["month"])
  // A cell is its month for as long as it is in the page.
  const month = untrack(() => local.month)
  const part = useMonthPicker().cell(month)
  return (
    <CellContext value={month}>
      <Part of={part} tag="td" {...rest} />
    </CellContext>
  )
}

export type MonthProps = PartComponentProps<
  "button",
  StateOf<Parts["month"]>,
  {
    /** The month it is the button of, as its first day. Left out, the `MonthPicker.Cell`'s it is inside. */
    month?: string | undefined
  }
>

function Month(props: MonthProps): JSX.Element {
  const [local, rest] = split(props, ["month"])
  const month = untrack(() => local.month) ?? useContext(CellContext)
  if (month == null)
    throw new Error("<MonthPicker.Month> needs a month or a <MonthPicker.Cell> around it")
  return <Part of={useMonthPicker().month(month)} tag="button" {...rest} />
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
const Input = (props: InputProps) => <Part of={useMonthPicker().input} tag="input" {...props} />

export const MonthPicker = {
  Root,
  Heading,
  Previous,
  Next,
  Grid,
  Rows,
  Cell,
  Month,
  Input,
}
