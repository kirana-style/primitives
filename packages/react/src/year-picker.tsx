import { within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createYearPicker } from "@kirana-ui/core/year-picker"
import type {
  YearPicker as Controller,
  YearPickerMode,
  YearPickerProps,
  YearPickerValue,
  YearPickerYear,
} from "@kirana-ui/core/year-picker"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Fragment, createContext, useContext } from "react"
import type { ReactElement, ReactNode } from "react"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { parts, useController, usePart, useSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["yearPicker"]

const Context = createContext<Controller | null>(null)
// The year a cell holds, for the button inside it.
const CellContext = createContext<string | undefined>(undefined)

function useYearPicker(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<YearPicker.${part}> must be inside <YearPicker.Root>`)
  return controller
}

/** `value` and `onValueChange` are typed by `mode`: a year, or a range of years. */
export type RootProps<Mode extends YearPickerMode = "single"> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<YearPickerProps<Mode>, "id"> & { id?: string | undefined }
>

function Root<Mode extends YearPickerMode = "single">({
  value,
  defaultValue,
  onValueChange,
  mode,
  required,
  yearsPerPage,
  page,
  defaultPage,
  onPageChange,
  defaultFocusedValue,
  locale,
  calendarSystem,
  min,
  max,
  isYearUnavailable,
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
  const controller = useController<YearPickerProps, Controller>(
    within(createYearPicker, { field, direction }),
    {
      // The core holds either mode's value; the caller's is its mode's.
      value: value as YearPickerValue | undefined,
      defaultValue: defaultValue as YearPickerValue | undefined,
      onValueChange: onValueChange as YearPickerProps["onValueChange"],
      mode,
      required,
      yearsPerPage,
      page,
      defaultPage,
      onPageChange,
      defaultFocusedValue,
      locale,
      calendarSystem,
      min,
      max,
      isYearUnavailable,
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

/** Names the years of the page shown, unless it is given something else to say. */
function Heading({ children, ...props }: HeadingProps): ReactElement {
  const controller = useYearPicker("Heading")
  const title = useSignal(controller.title)
  return usePart(controller.heading, "div", { ...props, children: children ?? title })
}

export type PreviousProps = PartComponentProps<"button", StateOf<Parts["previous"]>>

const Previous = (props: PreviousProps) =>
  usePart(useYearPicker("Previous").previous, "button", props)
export type NextProps = PartComponentProps<"button", StateOf<Parts["next"]>>

const Next = (props: NextProps) => usePart(useYearPicker("Next").next, "button", props)
export type GridProps = PartComponentProps<"table", StateOf<Parts["grid"]>>

const Grid = (props: GridProps) => usePart(useYearPicker("Grid").grid, "table", props)

export interface RowsProps {
  /** Draws one row, once for each of the page shown: its years. */
  children: (row: readonly YearPickerYear[]) => ReactNode
}

/** Draws its child once for each row of the page shown, `columns` years each. */
function Rows({ children }: RowsProps) {
  const rows = useSignal(useYearPicker("Rows").rows)
  return (
    <>
      {rows.map((row) => (
        <Fragment key={row[0]!.year}>{children(row)}</Fragment>
      ))}
    </>
  )
}

export type CellProps = PartComponentProps<
  "td",
  StateOf<Parts["cell"]>,
  {
    /** The year it holds, as the `Rows` around it gave it: `year.year`. A `Year` inside takes it too. */
    year: string
  }
>

function Cell({ year, ...props }: CellProps): ReactElement {
  return (
    <CellContext.Provider value={year}>
      {usePart(useYearPicker("Cell").cell(year), "td", props)}
    </CellContext.Provider>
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

function Year({ year: given, ...props }: YearProps): ReactElement {
  const cell = useContext(CellContext)
  const year = given ?? cell
  if (year === undefined)
    throw new Error("<YearPicker.Year> needs a year or a <YearPicker.Cell> around it")
  return usePart(useYearPicker("Year").year(year), "button", props)
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
const Input = (props: InputProps) => usePart(useYearPicker("Input").input, "input", props)

export const YearPicker = /* @__PURE__ */ parts("YearPicker", {
  Root,
  Heading,
  Previous,
  Next,
  Grid,
  Rows,
  Cell,
  Year,
  Input,
})
