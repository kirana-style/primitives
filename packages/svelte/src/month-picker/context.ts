import type { MonthPicker } from "@kirana-ui/core/month-picker"
import { getContext, setContext } from "svelte"

const KEY = Symbol("MonthPicker")

export const provide = (controller: MonthPicker): MonthPicker => setContext(KEY, controller)

export function useMonthPicker(): MonthPicker {
  const controller = getContext<MonthPicker | undefined>(KEY)
  if (!controller) throw new Error("A MonthPicker part must be inside <MonthPicker.Root>")
  return controller
}

// The month a cell holds, for the button inside it.
const CELL = Symbol("MonthPickerCell")
export const provideCell = (month: string): string => setContext(CELL, month)
export const cellMonth = (): string | undefined => getContext<string | undefined>(CELL)
