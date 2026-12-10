import type {
  MonthPickerMode,
  MonthPickerMonth,
  MonthPickerProps,
} from "@kirana-ui/core/month-picker"
import type { Snippet } from "svelte"

import type { Controlled, HeldText, PartAttributes, StateFor } from "../types.ts"

/**
 * `bind:value`, and `bind:year` (the first day of the year shown). `value` and `onValueChange`
 * are typed by `mode`: a month, or a range of months.
 */
export type RootProps<Mode extends MonthPickerMode = "single"> = PartAttributes<
  "div",
  StateFor<"monthPicker", "root">,
  Controlled<MonthPickerProps<Mode>>
>

/** Names the year shown, unless it is given something else to say. */
export type HeadingProps = PartAttributes<
  "div",
  StateFor<"monthPicker", "heading">,
  unknown,
  HeldText
>

export type PreviousProps = PartAttributes<"button", StateFor<"monthPicker", "previous">>

export type NextProps = PartAttributes<"button", StateFor<"monthPicker", "next">>

export type GridProps = PartAttributes<"table", StateFor<"monthPicker", "grid">>

/** Draws nothing itself: its snippet once for each row of the year shown, `columns` months each. */
export type RowsProps = { children: Snippet<[readonly MonthPickerMonth[]]> }

export type CellProps = PartAttributes<
  "td",
  StateFor<"monthPicker", "cell">,
  {
    /** The month, as its first day: as its row gave it (`month.month`). */
    month: string
  }
>

export type MonthProps = PartAttributes<
  "button",
  StateFor<"monthPicker", "month">,
  {
    /** The month, as its first day. Left out, its `<MonthPicker.Cell>`'s. */
    month?: string | undefined
  }
>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
export type InputProps = PartAttributes<"input", StateFor<"monthPicker", "input">>
