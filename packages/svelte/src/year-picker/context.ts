import type { YearPicker } from "@kirana-ui/core/year-picker"
import { getContext, setContext } from "svelte"

const KEY = Symbol("YearPicker")

export const provide = (controller: YearPicker): YearPicker => setContext(KEY, controller)

export function useYearPicker(): YearPicker {
  const controller = getContext<YearPicker | undefined>(KEY)
  if (!controller) throw new Error("A YearPicker part must be inside <YearPicker.Root>")
  return controller
}

// The year a cell holds, for the button inside it.
const CELL = Symbol("YearPickerCell")
export const provideCell = (year: string): string => setContext(CELL, year)
export const cellYear = (): string | undefined => getContext<string | undefined>(CELL)
