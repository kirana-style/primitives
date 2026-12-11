import {
  DateFormatter,
  GregorianCalendar,
  getLocalTimeZone,
  isSameMonth,
  parseDate,
  startOfMonth,
  startOfYear,
  toCalendar,
  today as todayIn,
} from "@internationalized/date"
import type { CalendarDate, Calendar as CalendarSystem } from "@internationalized/date"

import { bindable } from "./bindable.ts"
import type { DateRange, IsoDate } from "./calendar.ts"
import { directionOf } from "./direction.ts"
import type { DirectionAround } from "./direction.ts"
import type { Field, FieldMembership } from "./field.ts"
import { defaultId, details, flag } from "./part.ts"
import type { ChangeDetails, Part } from "./part.ts"
import { computed, signal } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import type { MonthPickerYearChangeReason, MonthPickerValueChangeReason } from "./reasons.ts"
import { createFormControl } from "./services/form-control.ts"
import { restInputs } from "./services/hidden-inputs.ts"

/** Whether it chooses one month, or a first and a last. */
export type MonthPickerMode = "single" | "range"
/**
 * What a month picker holds: a month, as its first day (`"2026-03-01"`); a range of months in
 * `mode: "range"`, each end a month's first day; or `null` for none.
 */
export type MonthPickerValue = IsoDate | DateRange | null
/** The value of one mode: a month or `null`, a range or `null`. */
export type MonthPickerValueOf<Mode extends MonthPickerMode | undefined> = Mode extends "range"
  ? DateRange | null
  : IsoDate | null

export interface MonthPickerProps<Mode extends MonthPickerMode = MonthPickerMode> {
  id: string
  /**
   * A month, as its first day (`"2026-03-01"`); with `mode: "range"` a first and a last month,
   * each as its first day. `null` for none. Any day given is read as its month. In another
   * `calendarSystem` a month's first day is that calendar's (`"2026-03-21"` for the Persian
   * Farvardin 1405), so the value is always an ISO date.
   */
  value?: MonthPickerValueOf<Mode> | undefined
  /** The value it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: MonthPickerValueOf<Mode> | undefined
  /** Heard as a month is about to be chosen: `details.cancel()` keeps the value as it was. */
  onValueChange?:
    | ((
        value: MonthPickerValueOf<Mode>,
        details: ChangeDetails<MonthPickerValueChangeReason>
      ) => void)
    | undefined
  /** Whether one month is chosen (the default), or a first and a last (`"range"`): two presses. */
  mode?: Mode | undefined
  /**
   * Needed: a month once chosen stays chosen (pressed again, it is kept), and in a `Field` none
   * chosen is invalid. Without it, the chosen month pressed again is taken away, heard with the
   * reason `"month-deselect"`. A range is always begun again by a press, never cleared.
   */
  required?: boolean | undefined
  /** The year shown, when the caller holds it: any day of it. */
  year?: IsoDate | undefined
  /**
   * The year it starts on, when the caller does not hold `year`. Read once. Without it, the
   * year of `defaultFocusedValue`, of the value, or of today.
   */
  defaultYear?: IsoDate | undefined
  /**
   * Heard as another year is about to be shown (the keys, the buttons): its first day.
   * `details.cancel()` keeps the year as it was.
   */
  onYearChange?:
    | ((year: IsoDate, details: ChangeDetails<MonthPickerYearChangeReason>) => void)
    | undefined
  /** The month it opens on, focusable when Tab reaches the grid; any day of it. */
  defaultFocusedValue?: IsoDate | undefined
  /**
   * The language and region its names and numbers follow (`"en-US"`, `"fa-IR"`). Give it: a
   * server does not know the reader's.
   */
  locale?: string | undefined
  /**
   * The calendar its years are laid out in, when it is not the Gregorian one: an instance from
   * `@internationalized/date` (`new PersianCalendar()`). A year of thirteen months (Hebrew in a
   * leap year, Ethiopic) has thirteen cells.
   */
  calendarSystem?: CalendarSystem | undefined
  /** The first month that can be chosen: any day of it. */
  min?: IsoDate | undefined
  /** The last month that can be chosen: any day of it. */
  max?: IsoDate | undefined
  /** Months that cannot be chosen, though they can be reached: given each month's first day. */
  isMonthUnavailable?: ((month: IsoDate) => boolean) | undefined
  /** Disabled: no month can be chosen. */
  disabled?: boolean | undefined
  /** Shown as it is: the months can be moved through, and none can be chosen. */
  readOnly?: boolean | undefined
  /**
   * How many months a row holds: 3 by default (four rows of three), 4 for three rows, 6 for two.
   * The arrows up and down move by a row.
   */
  columns?: number | undefined
  /**
   * The name its hidden input submits the value under: a month's first day; the first and the
   * last of a range, as two entries. In a `Field`, the field's name by default.
   */
  name?: string | undefined
  /** The id of the form it belongs to, when it is not inside it. */
  form?: string | undefined
}

/** A month in the grid of the year shown. */
export interface MonthPickerMonth {
  /** Its first day. */
  readonly month: IsoDate
  /** Its place in its year, from 0. */
  readonly index: number
  /** Its name in short (`"Mar"`), as a cell writes it. */
  readonly short: string
  /** Its name in full (`"March"`). */
  readonly long: string
}

export interface MonthPicker {
  readonly value: ReadonlySignal<MonthPickerValue>
  readonly mode: ReadonlySignal<MonthPickerMode>
  /** The stop for Tab: the month focus is on, or goes to when Tab reaches the grid. */
  readonly focused: ReadonlySignal<IsoDate>
  /** The first day of the year shown. */
  readonly year: ReadonlySignal<IsoDate>
  /** The year shown, as the locale writes it (`"2026"`). */
  readonly title: ReadonlySignal<string>
  /** The months of the year shown, in rows of `columns`. */
  readonly rows: ReadonlySignal<readonly (readonly MonthPickerMonth[])[]>
  /** Shows the year a month is in, and puts the focusable month there. */
  goTo(month: IsoDate): void
  mount(): () => void
  /** A group around the parts; inside a `Field`, the field's control. */
  readonly root: Part
  /** Names the year shown; read out when it changes. */
  readonly heading: Part
  readonly previous: Part
  readonly next: Part
  /** The `<table>` of months. */
  readonly grid: Part
  /** A month's `<td>`. */
  cell(month: IsoDate): Part
  /** The button in a month's cell. */
  month(month: IsoDate): Part
  /** The hidden input the value is submitted by, when it has a name. */
  readonly input: Part
}

const NOTHING = () => {}
const NONE = () => NOTHING
const GREGORIAN = new GregorianCalendar()

/** A day from what a caller wrote; nothing from what is no date. */
function read(iso: IsoDate | undefined | null): CalendarDate | undefined {
  if (!iso) return undefined
  try {
    return parseDate(iso)
  } catch {
    return undefined
  }
}

const iso = (date: CalendarDate): IsoDate => toCalendar(date, GREGORIAN).toString()

/** The months a value holds, in its order. */
function monthsOf(of: MonthPickerValue | undefined): readonly IsoDate[] {
  if (!of) return []
  if (typeof of === "string") return [of]
  return [of.start, of.end]
}

const same = (a: MonthPickerValue, b: MonthPickerValue): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    typeof a !== "string" &&
    typeof b !== "string" &&
    a.start === b.start &&
    a.end === b.end)

/** Whether two months laid out say the same month the same way. */
const sameMonth = (a: MonthPickerMonth, b: MonthPickerMonth): boolean =>
  a.month === b.month && a.index === b.index && a.short === b.short && a.long === b.long

/**
 * The months of a year to choose one from, or a first and a last: a grid of buttons with the
 * locale's names, in the Gregorian calendar or the one it is given, and every value in and out an
 * ISO date (a month's first day). A calendar's caption (a month menu), a card's expiry, a report's
 * period.
 *
 * It is a grid in the ARIA sense: one month is the stop for Tab, the arrows move by a month and a
 * row (from one year into the next), Home and End to the row's ends, Page Up and Down by a year.
 * Inside a `Field` it is the field's control.
 */
export function createMonthPicker(
  props: ReadonlySignal<MonthPickerProps>,
  around: DirectionAround & { field?: Field | undefined } = {}
): MonthPicker {
  const { field } = around
  let member: FieldMembership | undefined
  const id = props.peek().id
  const locale = computed(() => props.get().locale ?? "en-US")
  const system = computed(() => props.get().calendarSystem ?? GREGORIAN)
  const mode = computed((): MonthPickerMode => (props.get().mode === "range" ? "range" : "single"))
  const range = computed(() => mode.get() === "range")
  const columns = computed(() => Math.max(1, Math.floor(props.get().columns ?? 3) || 3))
  const now = todayIn(getLocalTimeZone())

  /** A day in the calendar the months are laid out in. */
  const local = (date: IsoDate | undefined) => toCalendar(read(date) ?? now, system.get())
  /** The first day of a day's month, as an ISO date. */
  const monthOf = (date: IsoDate) => iso(startOfMonth(local(date)))
  /** Any day of a month a caller wrote, read as that month. */
  const normal = (given: MonthPickerValue): MonthPickerValue => {
    if (given === null) return null
    if (typeof given === "string") return read(given) ? monthOf(given) : null
    if (!read(given.start) || !read(given.end)) return null
    return { start: monthOf(given.start), end: monthOf(given.end) }
  }

  // Read once: what it starts with, and what a form's reset puts back.
  const initial = normal(props.peek().defaultValue ?? null)
  const value = bindable<MonthPickerValue, MonthPickerValueChangeReason>({
    value: () => {
      const given = props.get().value
      return given === undefined ? undefined : normal(given)
    },
    defaultValue: initial,
    onChange: (next, by) => props.peek().onValueChange?.(next, by),
    equals: same,
  })
  const chosen = computed(() => monthsOf(value.get()))
  /** What the field and a form are told of the value. */
  const text = (of: MonthPickerValue) => monthsOf(of).join(",")

  const opening = monthOf(props.peek().defaultFocusedValue ?? monthsOf(value.peek())[0] ?? iso(now))
  // The month asked for last, by the keys, a press or a focus: the stop for Tab while it is shown.
  const asked = signal<IsoDate>(opening)
  const yearOf = (date: IsoDate) => iso(startOfYear(local(date)))
  const year = bindable<IsoDate, MonthPickerYearChangeReason>({
    value: () => {
      const given = props.get().year
      return given === undefined ? undefined : yearOf(given)
    },
    defaultValue: yearOf(props.peek().defaultYear ?? opening),
    onChange: (next, by) => props.peek().onYearChange?.(next, by),
  })
  // The same year while focus moves inside it: its months are not laid out again for a month.
  const shown = computed(
    () => startOfYear(local(year.get())),
    (a, b) => a.calendar.identifier === b.calendar.identifier && a.compare(b) === 0
  )
  // A range being chosen: its first press, and where the pointer is since.
  const anchor = signal<IsoDate | undefined>(undefined)
  const hovered = signal<IsoDate | undefined>(undefined)
  // Each month's button, by its first day.
  const elements = new Map<IsoDate, HTMLElement>()
  // The month the keys asked for, when its year is not in the page yet.
  let wanted: IsoDate | undefined
  let table: HTMLElement | undefined

  const inForm = createFormControl((event) => {
    anchor.set(undefined)
    hovered.set(undefined)
    const by = details("form-reset", event)
    value.set(initial, by)
    // What was asked for, not what is read back: a caller who holds the value answers later.
    member?.reset(text(by.canceled ? value.peek() : initial))
  })
  const disabled = computed(
    () => Boolean(props.get().disabled) || Boolean(field?.disabled.get()) || inForm.disabled.get()
  )
  const readOnly = computed(() => Boolean(props.get().readOnly))

  const min = computed(() => {
    const at = read(props.get().min)
    return at && startOfMonth(toCalendar(at, system.get()))
  })
  const max = computed(() => {
    const at = read(props.get().max)
    return at && startOfMonth(toCalendar(at, system.get()))
  })
  /** Out of reach: before the first month that can be chosen, or after the last. */
  const beyond = (month: CalendarDate) => {
    const least = min.get()
    const most = max.get()
    return (
      (least !== undefined && month.compare(least) < 0) ||
      (most !== undefined && month.compare(most) > 0)
    )
  }

  const title = computed(() =>
    new DateFormatter(locale.get(), {
      year: "numeric",
      calendar: system.get().identifier,
      timeZone: "UTC",
    }).format(shown.get().toDate("UTC"))
  )

  // The rows last laid out: a month and a row that come out the same are those entries again, so
  // a list keyed by entry keeps its elements (and focus) when the value changes.
  let laidOut: readonly (readonly MonthPickerMonth[])[] = []
  const rows = computed(() => {
    const first = shown.get()
    const name = (width: "short" | "long") =>
      new DateFormatter(locale.get(), {
        month: width,
        calendar: system.get().identifier,
        timeZone: "UTC",
      })
    const short = name("short")
    const long = name("long")
    // From the year's first month: a Japanese era may begin a year in its fifth.
    const count = first.calendar.getMonthsInYear(first) - first.month + 1
    const months = Array.from({ length: count }, (_, index): MonthPickerMonth => {
      const each = first.add({ months: index })
      const date = each.toDate("UTC")
      return { month: iso(each), index, short: short.format(date), long: long.format(date) }
    })
    const before = new Map(laidOut.flat().map((each) => [each.month, each]))
    const reused = months.map((each) => {
      const old = before.get(each.month)
      return old && sameMonth(old, each) ? old : each
    })
    const per = columns.get()
    const next = Array.from({ length: Math.ceil(reused.length / per) }, (_, at) => {
      const row = reused.slice(at * per, at * per + per)
      const was = laidOut[at]
      return was && was.length === row.length && was.every((each, i) => each === row[i]) ? was : row
    })
    laidOut =
      next.length === laidOut.length && next.every((row, at) => row === laidOut[at])
        ? laidOut
        : next
    return laidOut
  })

  /** What is chosen, with a range that is being chosen shown as far as the pointer. */
  const span = computed((): DateRange | undefined => {
    const from = anchor.get()
    if (from) {
      const to = hovered.get() ?? from
      return from <= to ? { start: from, end: to } : { start: to, end: from }
    }
    const held = value.get()
    if (held === null) return undefined
    return typeof held === "string" ? { start: held, end: held } : held
  })

  const inYear = (month: IsoDate, first: CalendarDate) =>
    local(month).year === first.year && local(month).era === first.era

  // The stop for Tab: the month asked for while its year is shown; else a chosen month shown,
  // this month, or the year's first.
  const focused = computed(() => {
    const first = shown.get()
    const want = asked.get()
    if (inYear(want, first)) return want
    const held = chosen.get().find((month) => inYear(month, first))
    if (held) return held
    if (inYear(iso(now), first)) return monthOf(iso(now))
    return iso(first)
  })

  function show(
    month: IsoDate,
    focus: boolean,
    reason: MonthPickerYearChangeReason,
    event?: Event
  ) {
    asked.set(month)
    const first = yearOf(month)
    if (first !== year.peek()) year.set(first, details(reason, event))
    if (!focus) return
    // Decided by the year asked for: a caller who holds it answers in their own time.
    const element = elements.get(month)
    if (element && inYear(month, shown.peek())) element.focus({ preventScroll: true })
    else wanted = month
  }

  function move(from: IsoDate, to: CalendarDate, event: Event) {
    const least = min.peek()
    const most = max.peek()
    let target = startOfMonth(to)
    // No further than the first and the last month that can be chosen.
    if (least && target.compare(least) < 0) target = least
    if (most && target.compare(most) > 0) target = most
    event.preventDefault()
    if (iso(target) !== from) show(iso(target), true, "keyboard", event)
    // A range being chosen follows the keys as it follows the pointer.
    if (anchor.peek() !== undefined) hovered.set(asked.peek())
  }

  function set(next: MonthPickerValue, by: ChangeDetails<MonthPickerValueChangeReason>) {
    value.set(next, by)
    if (!by.canceled) member?.changed(text(next))
  }

  function choose(month: IsoDate, event: Event) {
    if (disabled.peek() || readOnly.peek() || beyond(local(month))) return
    if (props.peek().isMonthUnavailable?.(month)) return
    show(month, false, "month-press", event)
    if (!range.peek()) {
      // Pressed again, the chosen month is taken away, unless it is required.
      if (value.peek() === month) {
        if (!props.peek().required) set(null, details("month-deselect", event))
        return
      }
      return set(month, details("month-press", event))
    }
    const from = anchor.peek()
    if (from === undefined) {
      // The first of the two: nothing is chosen until the second.
      anchor.set(month)
      hovered.set(month)
      return
    }
    anchor.set(undefined)
    hovered.set(undefined)
    set(
      from <= month ? { start: from, end: month } : { start: month, end: from },
      details("month-press", event)
    )
  }

  const own = () => ({
    ...field?.state(),
    "data-disabled": flag(disabled.get()),
    "data-readonly": flag(readOnly.get()),
  })

  /** What a month's cell and its button both say of it. */
  function state(month: IsoDate) {
    const at = local(month)
    const drawn = span.get()
    const unavailable = Boolean(props.get().isMonthUnavailable?.(month))
    const off = disabled.get() || beyond(at)
    return {
      selected: drawn !== undefined && month >= drawn.start && month <= drawn.end,
      off,
      unavailable,
      attributes: {
        // The field's state first: a month's own `data-disabled` wins over the field's.
        ...field?.state(),
        "data-selected": flag(drawn !== undefined && month >= drawn.start && month <= drawn.end),
        "data-today": flag(isSameMonth(at, toCalendar(now, system.get()))),
        "data-disabled": flag(off),
        "data-unavailable": flag(unavailable),
        "data-readonly": flag(readOnly.get()),
        "data-range-start": flag(range.get() && drawn?.start === month),
        "data-range-end": flag(range.get() && drawn?.end === month),
      },
    }
  }

  const cells = new Map<IsoDate, Part>()
  const buttons = new Map<IsoDate, Part>()
  /** One part for a month however often it is asked for, and none kept for years gone by. */
  function kept(parts: Map<IsoDate, Part>, month: IsoDate, make: () => Part): Part {
    let part = parts.get(month)
    if (!part) {
      if (parts.size > 120) {
        const drawn = new Set(rows.peek().flatMap((row) => row.map((each) => each.month)))
        for (const name of parts.keys()) {
          if (!drawn.has(name) && !elements.has(name)) parts.delete(name)
        }
      }
      parts.set(month, (part = make()))
    }
    return part
  }

  const gridId = `${id}-grid`
  const headingId = `${id}-heading`

  const step = (delta: 1 | -1): Part => ({
    props: computed(() => {
      const first = shown.get()
      const least = min.get()
      const most = max.get()
      // Nothing to show that way: every month of the year before, or after, is out of reach.
      const none =
        disabled.get() ||
        (delta === -1
          ? least !== undefined && first.subtract({ months: 1 }).compare(least) < 0
          : most !== undefined && startOfYear(first.add({ years: 1 })).compare(most) > 0)
      return {
        ...own(),
        type: "button",
        "aria-controls": gridId,
        disabled: none ? "" : undefined,
        "data-disabled": flag(none),
        onClick(event: Event) {
          const asking = details(delta === 1 ? "next" : "previous", event)
          year.set(iso(startOfYear(shown.peek().add({ years: delta }))), asking)
          // The month focus goes to turns with the year, so it is still in it.
          if (!asking.canceled)
            asked.set(iso(startOfMonth(local(asked.peek()).add({ years: delta }))))
        },
      }
    }),
    attach: NONE,
  })

  return {
    value,
    mode,
    focused,
    year,
    title,
    rows,
    goTo: (month) => show(monthOf(month), false, "go-to"),
    mount: () => NOTHING,
    root: {
      props: computed(() => ({
        // In a field, the id its label is `for` unless the caller gives one.
        ...(field ? defaultId(field.controlId) : { id }),
        role: "group",
        ...field?.aria(),
        ...own(),
        onFocus: () => member?.focused(true),
        onBlur(event: FocusEvent) {
          const to = event.relatedTarget as Node | null
          if (!(event.currentTarget as HTMLElement).contains(to)) member?.focused(false)
        },
      })),
      attach(element) {
        // A `<fieldset disabled>` around it disables it, whether or not it has an input.
        const stopForm = inForm.attach(element)
        member = field?.join({
          element,
          focus: () => (elements.get(focused.peek()) ?? element).focus(),
          kind: "radio",
          required: () => Boolean(props.peek().required),
          value: text(value.peek()),
        })
        return () => {
          stopForm()
          member?.leave()
          member = undefined
        }
      },
    },
    heading: {
      // Read out when it changes: the keys that turn the year say where they came to.
      props: computed(() => ({ id: headingId, "aria-live": "polite", ...own() })),
      attach: NONE,
    },
    previous: step(-1),
    next: step(1),
    grid: {
      props: computed(() => ({
        id: gridId,
        role: "grid",
        "aria-labelledby": headingId,
        "aria-multiselectable": range.get() ? "true" : undefined,
        "aria-readonly": readOnly.get() ? "true" : undefined,
        "aria-disabled": disabled.get() ? "true" : undefined,
        ...own(),
        // A range half chosen is given up by Escape.
        onKeyDown(event: KeyboardEvent) {
          if (event.key !== "Escape" || anchor.peek() === undefined) return
          event.preventDefault()
          anchor.set(undefined)
          hovered.set(undefined)
        },
      })),
      attach(element) {
        table = element
        return () => {
          if (table === element) table = undefined
        }
      },
    },
    cell(month) {
      return kept(cells, month, () => ({
        props: computed(() => {
          const each = state(month)
          return {
            role: "gridcell",
            "aria-selected": each.selected ? "true" : undefined,
            "aria-disabled": each.off || each.unavailable ? "true" : undefined,
            ...each.attributes,
          }
        }),
        attach: NONE,
      }))
    },
    month(month) {
      return kept(buttons, month, () => ({
        props: computed(() => {
          const each = state(month)
          const spoken = new DateFormatter(locale.get(), {
            month: "long",
            year: "numeric",
            calendar: system.get().identifier,
            timeZone: "UTC",
          })
          return {
            type: "button",
            // One month is the stop for Tab; the arrows go from there.
            tabindex: focused.get() === month ? "0" : "-1",
            "aria-label": spoken.format(local(month).toDate("UTC")),
            // Reached by the keys, and said to be out of reach: a month that could not be
            // focused would be a hole the arrows fall into.
            "aria-disabled": each.off || each.unavailable ? "true" : undefined,
            ...each.attributes,
            onClick: (event: Event) => choose(month, event),
            onFocus() {
              asked.set(month)
            },
            onPointerEnter() {
              if (anchor.peek() !== undefined) hovered.set(month)
            },
            onKeyDown(event: KeyboardEvent) {
              const from = local(month)
              const rtl = table ? directionOf(table, around.direction) === "rtl" : false
              const along = rtl ? -1 : 1
              const per = columns.peek()
              const first = startOfYear(from)
              // Its place in the year's rows, counted from the year's first month.
              const place = (from.month - first.month) % per
              const last = first.calendar.getMonthsInYear(first) - from.month
              if (event.key === "ArrowRight") move(month, from.add({ months: along }), event)
              else if (event.key === "ArrowLeft")
                move(month, from.subtract({ months: along }), event)
              else if (event.key === "ArrowDown") move(month, from.add({ months: per }), event)
              else if (event.key === "ArrowUp") move(month, from.subtract({ months: per }), event)
              else if (event.key === "Home") move(month, from.subtract({ months: place }), event)
              else if (event.key === "End")
                move(month, from.add({ months: Math.min(per - 1 - place, last) }), event)
              else if (event.key === "PageDown") move(month, from.add({ years: 1 }), event)
              else if (event.key === "PageUp") move(month, from.subtract({ years: 1 }), event)
            },
          }
        }),
        attach(element) {
          elements.set(month, element)
          if (wanted === month) {
            wanted = undefined
            element.focus({ preventScroll: true })
          }
          return () => {
            if (elements.get(month) === element) elements.delete(month)
          }
        },
      }))
    },
    input: {
      props: computed(() => {
        const held = chosen.get()
        return {
          type: "hidden",
          // A month, empty while there is none; a range sends nothing while empty.
          name:
            range.get() && held.length === 0 ? undefined : (props.get().name ?? field?.name.get()),
          form: props.get().form,
          value: held[0] ?? "",
          disabled: flag(disabled.get()),
        }
      }),
      attach(element) {
        // A form's reset puts the first value back; the last of a range is the core's to draw.
        const stopForm = inForm.attach(element)
        const stopRest = restInputs(element, () => ({
          rest: chosen.get().slice(1),
          name: props.get().name ?? field?.name.get(),
          form: props.get().form,
          disabled: disabled.get(),
        }))
        return () => {
          stopForm()
          stopRest()
        }
      },
    },
  }
}
