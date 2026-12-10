import { computed } from "@kirana-ui/core"
import { createMonthPicker } from "@kirana-ui/core/month-picker"
import type { MonthPicker, MonthPickerMonth, MonthPickerProps } from "@kirana-ui/core/month-picker"

import { fieldAround } from "./around.ts"
import { days } from "./dates.ts"
import { defineElement, entryAround } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

/**
 * `<kui-month-picker>` around `kui-part="root"`, with `previous` and `next` buttons, a `heading`
 * (it says the year) and a `grid` table. The table holds a `<template kui-each="rows">` with a
 * row, which holds a `<template kui-each="months">` with a `cell` and its `month` button
 * (`{month}`, the month's first day; `{short}`, `{long}`, `{index}`). An
 * `<input kui-part="input">` submits the value under `name`. `value` and `default-value` (a
 * month as its first day, `2026-03-01`; a range's first and last, with a comma between), `mode`,
 * `required`, `year`, `default-year`, `default-focused-value`, `locale`, `min`, `max`,
 * `disabled`, `read-only`, `columns`, `name`, `form`; `isMonthUnavailable` and `calendarSystem`
 * (an instance from `@internationalized/date`) as properties; it tells `value-change` and
 * `year-change`. Inside a `<kui-field>` it is the field's control.
 */
export const tag = defineElement<MonthPickerProps, MonthPicker>({
  tag: "kui-month-picker",
  props: {
    value: "string",
    "default-value": "string",
    mode: "string",
    required: "boolean",
    year: "string",
    "default-year": "string",
    "default-focused-value": "string",
    locale: "string",
    min: "string",
    max: "string",
    disabled: "boolean",
    "read-only": "boolean",
    columns: "number",
    name: "string",
    form: "string",
  },
  properties: ["isMonthUnavailable", "calendarSystem"],
  create: (props, host) =>
    createMonthPicker(
      computed(() => {
        const own = props.get()
        return {
          ...own,
          value: days(own.value, own.mode),
          defaultValue: days(own.defaultValue, own.mode),
        } as MonthPickerProps
      }),
      { field: fieldAround(host) }
    ),
  changes: {
    onValueChange: { event: "value-change", prop: "value" },
    onYearChange: { event: "year-change", prop: "year" },
  },
  lists: {
    rows: (controller) => ({
      entries: controller.rows,
      key: (row: readonly MonthPickerMonth[]) => row[0]!.month,
      values: () => ({}),
    }),
    // Written in a row: that row's months.
    months: (_controller, row) => ({
      entries: (row as readonly MonthPickerMonth[] | undefined) ?? [],
      key: (each: MonthPickerMonth) => each.month,
    }),
  },
  parts: {
    root: (controller) => controller.root,
    heading: (controller) => ({ part: controller.heading, text: controller.title }),
    previous: (controller) => controller.previous,
    next: (controller) => controller.next,
    grid: (controller) => controller.grid,
    cell(controller, element) {
      const month = entryAround<MonthPickerMonth>(element)?.month
      return month === undefined ? undefined : controller.cell(month)
    },
    month(controller, element) {
      const month = entryAround<MonthPickerMonth>(element)?.month
      return month === undefined ? undefined : controller.month(month)
    },
    input: (controller) => controller.input,
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-month-picker": ElementOf<
      typeof tag,
      { "value-change": ["onValueChange", "value"]; "year-change": ["onYearChange", "year"] }
    >
  }
}
