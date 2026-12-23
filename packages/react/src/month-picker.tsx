import { within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createMonthPicker } from "@kirana-ui/core/month-picker"
import type {
  MonthPicker as Controller,
  MonthPickerMode,
  MonthPickerMonth,
  MonthPickerProps,
  MonthPickerValue,
} from "@kirana-ui/core/month-picker"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Fragment, createContext, useContext } from "react"
import type { ReactElement, ReactNode } from "react"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { parts, useController, usePart, useSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["monthPicker"]

const Context = createContext<Controller | null>(null)
// The month a cell holds, for the button inside it.
const CellContext = createContext<string | undefined>(undefined)

function useMonthPicker(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<MonthPicker.${part}> must be inside <MonthPicker.Root>`)
  return controller
}

/** `value` and `onValueChange` are typed by `mode`: a month, or a range of months. */
export type RootProps<Mode extends MonthPickerMode = "single"> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<MonthPickerProps<Mode>, "id"> & { id?: string | undefined }
>

function Root<Mode extends MonthPickerMode = "single">({
  value,
  defaultValue,
  onValueChange,
  mode,
  required,
  year,
  defaultYear,
  onYearChange,
  defaultFocusedValue,
  locale,
  calendarSystem,
  min,
  max,
  isMonthUnavailable,
  disabled,
  readOnly,
  columns,
  name,
  form,
  id,
  ...rest
}: RootProps<Mode>): ReactElement {
  const field = useContext(FieldContext) ?? undefined
  const direction = useContext(DirectionContext) ?? undefined
  const controller = useController<MonthPickerProps, Controller>(
    within(createMonthPicker, { field, direction }),
    {
      // The core holds either mode's value; the caller's is its mode's.
      value: value as MonthPickerValue | undefined,
      defaultValue: defaultValue as MonthPickerValue | undefined,
      onValueChange: onValueChange as MonthPickerProps["onValueChange"],
      mode,
      required,
      year,
      defaultYear,
      onYearChange,
      defaultFocusedValue,
      locale,
      calendarSystem,
      min,
      max,
      isMonthUnavailable,
      disabled,
      readOnly,
      columns,
      name,
      form,
      id,
    }
  )
  return (
    <Context.Provider value={controller}>{usePart(controller.root, "div", rest)}</Context.Provider>
  )
}

export type HeadingProps = PartComponentProps<"div", StateOf<Parts["heading"]>>

/** Names the year shown, unless it is given something else to say. */
function Heading({ children, ...props }: HeadingProps): ReactElement {
  const controller = useMonthPicker("Heading")
  const title = useSignal(controller.title)
  return usePart(controller.heading, "div", { ...props, children: children ?? title })
}

export type PreviousProps = PartComponentProps<"button", StateOf<Parts["previous"]>>

const Previous = (props: PreviousProps) =>
  usePart(useMonthPicker("Previous").previous, "button", props)
export type NextProps = PartComponentProps<"button", StateOf<Parts["next"]>>

const Next = (props: NextProps) => usePart(useMonthPicker("Next").next, "button", props)
export type GridProps = PartComponentProps<"table", StateOf<Parts["grid"]>>

const Grid = (props: GridProps) => usePart(useMonthPicker("Grid").grid, "table", props)

export interface RowsProps {
  /** Draws one row, once for each of the year shown: its months. */
  children: (row: readonly MonthPickerMonth[]) => ReactNode
}

/** Draws its child once for each row of the year shown, `columns` months each. */
function Rows({ children }: RowsProps) {
  const rows = useSignal(useMonthPicker("Rows").rows)
  return (
    <>
      {rows.map((row) => (
        <Fragment key={row[0]!.month}>{children(row)}</Fragment>
      ))}
    </>
  )
}

export type CellProps = PartComponentProps<
  "td",
  StateOf<Parts["cell"]>,
  {
    /** The month it holds, as the `Rows` around it gave it: `month.month`. A `Month` inside takes it too. */
    month: string
  }
>

function Cell({ month, ...props }: CellProps): ReactElement {
  return (
    <CellContext.Provider value={month}>
      {usePart(useMonthPicker("Cell").cell(month), "td", props)}
    </CellContext.Provider>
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

function Month({ month: given, ...props }: MonthProps): ReactElement {
  const cell = useContext(CellContext)
  const month = given ?? cell
  if (month === undefined)
    throw new Error("<MonthPicker.Month> needs a month or a <MonthPicker.Cell> around it")
  return usePart(useMonthPicker("Month").month(month), "button", props)
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
const Input = (props: InputProps) => usePart(useMonthPicker("Input").input, "input", props)

export const MonthPicker = /* @__PURE__ */ parts("MonthPicker", {
  Root,
  Heading,
  Previous,
  Next,
  Grid,
  Rows,
  Cell,
  Month,
  Input,
})
