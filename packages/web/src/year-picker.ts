import { computed } from "@kirana-ui/core"
import { createYearPicker } from "@kirana-ui/core/year-picker"
import type { YearPicker, YearPickerProps, YearPickerYear } from "@kirana-ui/core/year-picker"

import { fieldAround } from "./around.ts"
import { days } from "./dates.ts"
import { defineElement, entryAround } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

/**
 * `<kui-year-picker>` around `kui-part="root"`, with `previous` and `next` buttons, a `heading`
 * (it says the page's years) and a `grid` table. The table holds a `<template kui-each="rows">`
 * with a row, which holds a `<template kui-each="years">` with a `cell` and its `year` button
 * (`{year}`, the year's first day; `{label}`, `{index}`). An `<input kui-part="input">` submits
 * the value under `name`. `value` and `default-value` (a year as its first day, `2026-01-01`; a
 * range's first and last, with a comma between), `mode`, `required`, `years-per-page`, `page`,
 * `default-page`, `default-focused-value`, `locale`, `min`, `max`, `disabled`, `read-only`,
 * `columns`, `name`, `form`; `isYearUnavailable` and `calendarSystem` (an instance from
 * `@internationalized/date`) as properties; it tells `value-change` and `page-change`. Inside a
 * `<kui-field>` it is the field's control.
 */
export const tag = defineElement<YearPickerProps, YearPicker>({
  tag: "kui-year-picker",
  props: {
    value: "string",
    "default-value": "string",
    mode: "string",
    required: "boolean",
    "years-per-page": "number",
    page: "string",
    "default-page": "string",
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
  properties: ["isYearUnavailable", "calendarSystem"],
  create: (props, host) =>
    createYearPicker(
      computed(() => {
        const own = props.get()
        return {
          ...own,
          value: days(own.value, own.mode),
          defaultValue: days(own.defaultValue, own.mode),
        } as YearPickerProps
      }),
      { field: fieldAround(host) }
    ),
  changes: {
    onValueChange: { event: "value-change", prop: "value" },
    onPageChange: { event: "page-change", prop: "page" },
  },
  lists: {
    rows: (controller) => ({
      entries: controller.rows,
      key: (row: readonly YearPickerYear[]) => row[0]!.year,
      values: () => ({}),
    }),
    // Written in a row: that row's years.
    years: (_controller, row) => ({
      entries: (row as readonly YearPickerYear[] | undefined) ?? [],
      key: (each: YearPickerYear) => each.year,
    }),
  },
  parts: {
    root: (controller) => controller.root,
    heading: (controller) => ({ part: controller.heading, text: controller.title }),
    previous: (controller) => controller.previous,
    next: (controller) => controller.next,
    grid: (controller) => controller.grid,
    cell(controller, element) {
      const year = entryAround<YearPickerYear>(element)?.year
      return year === undefined ? undefined : controller.cell(year)
    },
    year(controller, element) {
      const year = entryAround<YearPickerYear>(element)?.year
      return year === undefined ? undefined : controller.year(year)
    },
    input: (controller) => controller.input,
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-year-picker": ElementOf<
      typeof tag,
      { "value-change": ["onValueChange", "value"]; "page-change": ["onPageChange", "page"] }
    >
  }
}
