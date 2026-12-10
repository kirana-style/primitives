import type { YearPickerMode, YearPickerYear, YearPickerProps } from "@kirana-ui/core/year-picker"
import type { Snippet } from "svelte"

import type { Controlled, HeldText, PartAttributes, StateFor } from "../types.ts"

/**
 * `bind:value`, and `bind:page` (the first day of the page's first year). `value` and `onValueChange`
 * are typed by `mode`: a year, or a range of years.
 */
export type RootProps<Mode extends YearPickerMode = "single"> = PartAttributes<
  "div",
  StateFor<"yearPicker", "root">,
  Controlled<YearPickerProps<Mode>>
>

/** Names the years of the page shown, unless it is given something else to say. */
export type HeadingProps = PartAttributes<
  "div",
  StateFor<"yearPicker", "heading">,
  unknown,
  HeldText
>

export type PreviousProps = PartAttributes<"button", StateFor<"yearPicker", "previous">>

export type NextProps = PartAttributes<"button", StateFor<"yearPicker", "next">>

export type GridProps = PartAttributes<"table", StateFor<"yearPicker", "grid">>

/** Draws nothing itself: its snippet once for each row of the page shown, `columns` years each. */
export type RowsProps = { children: Snippet<[readonly YearPickerYear[]]> }

export type CellProps = PartAttributes<
  "td",
  StateFor<"yearPicker", "cell">,
  {
    /** The year, as its first day: as its row gave it (`year.year`). */
    year: string
  }
>

export type YearProps = PartAttributes<
  "button",
  StateFor<"yearPicker", "year">,
  {
    /** The year, as its first day. Left out, its `<YearPicker.Cell>`'s. */
    year?: string | undefined
  }
>

/** The hidden input the value is submitted by, when the root has a `name` (or its field one). */
export type InputProps = PartAttributes<"input", StateFor<"yearPicker", "input">>
