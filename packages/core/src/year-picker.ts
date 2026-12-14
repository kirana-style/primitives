import {
  DateFormatter,
  GregorianCalendar,
  getLocalTimeZone,
  isSameYear,
  parseDate,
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
import type { YearPickerPageChangeReason, YearPickerValueChangeReason } from "./reasons.ts"
import { createFormControl } from "./services/form-control.ts"
import { restInputs } from "./services/hidden-inputs.ts"

/** Whether it chooses one year, or a first and a last. */
export type YearPickerMode = "single" | "range"
/**
 * What a year picker holds: a year, as its first day (`"2026-01-01"`); a range of years in
 * `mode: "range"`, each end a year's first day; or `null` for none.
 */
export type YearPickerValue = IsoDate | DateRange | null
/** The value of one mode: a year or `null`, a range or `null`. */
export type YearPickerValueOf<Mode extends YearPickerMode | undefined> = Mode extends "range"
  ? DateRange | null
  : IsoDate | null

export interface YearPickerProps<Mode extends YearPickerMode = YearPickerMode> {
  id: string
  /**
   * A year, as its first day (`"2026-01-01"`); with `mode: "range"` a first and a last year,
   * each as its first day. `null` for none. Any day given is read as its year. In another
   * `calendarSystem` a year's first day is that calendar's (`"2026-03-21"` for the Persian
   * 1405), so the value is always an ISO date.
   */
  value?: YearPickerValueOf<Mode> | undefined
  /** The value it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: YearPickerValueOf<Mode> | undefined
  /** Heard as a year is about to be chosen: `details.cancel()` keeps the value as it was. */
  onValueChange?:
    | ((
        value: YearPickerValueOf<Mode>,
        details: ChangeDetails<YearPickerValueChangeReason>
      ) => void)
    | undefined
  /** Whether one year is chosen (the default), or a first and a last (`"range"`): two presses. */
  mode?: Mode | undefined
  /**
   * Needed: a year once chosen stays chosen (pressed again, it is kept), and in a `Field` none
   * chosen is invalid. Without it, the chosen year pressed again is taken away, heard with the
   * reason `"year-deselect"`. A range is always begun again by a press, never cleared.
   */
  required?: boolean | undefined
  /** How many years a page holds: 12 by default (a decade and the years either side), 10 for a decade. */
  yearsPerPage?: number | undefined
  /** The page shown, when the caller holds it: any day of its first year. */
  page?: IsoDate | undefined
  /**
   * The page it starts on, when the caller does not hold `page`: any day of its first year.
   * Read once. Without it, the page that holds the year it opens on, begun at a decade
   * (2020 to 2031 for 2026).
   */
  defaultPage?: IsoDate | undefined
  /**
   * Heard as another page is about to be shown (the keys, the buttons): its first year's first
   * day. `details.cancel()` keeps the page as it was. Previous and Next turn a whole page; the
   * keys turn as many as reach the year they go to.
   */
  onPageChange?:
    | ((page: IsoDate, details: ChangeDetails<YearPickerPageChangeReason>) => void)
    | undefined
  /** The year it opens on, focusable when Tab reaches the grid; any day of it. */
  defaultFocusedValue?: IsoDate | undefined
  /**
   * The language and region its numbers follow (`"en-US"`, `"fa-IR"`). Give it: a server does
   * not know the reader's.
   */
  locale?: string | undefined
  /**
   * The calendar its years are counted in, when it is not the Gregorian one: an instance from
   * `@internationalized/date` (`new PersianCalendar()`).
   */
  calendarSystem?: CalendarSystem | undefined
  /** The first year that can be chosen: any day of it. */
  min?: IsoDate | undefined
  /** The last year that can be chosen: any day of it. */
  max?: IsoDate | undefined
  /** Years that cannot be chosen, though they can be reached: given each year's first day. */
  isYearUnavailable?: ((year: IsoDate) => boolean) | undefined
  /** Disabled: no year can be chosen. */
  disabled?: boolean | undefined
  /** Shown as it is: the years can be moved through, and none can be chosen. */
  readOnly?: boolean | undefined
  /**
   * How many years a row holds: 3 by default (four rows of a page of twelve), 4 for three rows.
   * The arrows up and down move by a row.
   */
  columns?: number | undefined
  /**
   * The name its hidden input submits the value under: a year's first day; the first and the
   * last of a range, as two entries. In a `Field`, the field's name by default.
   */
  name?: string | undefined
  /** The id of the form it belongs to, when it is not inside it. */
  form?: string | undefined
}

/** A year in the grid of the page shown. */
export interface YearPickerYear {
  /** Its first day. */
  readonly year: IsoDate
  /** Its place on the page, from 0. */
  readonly index: number
  /** The year as the locale writes it (`"2026"`): what the design draws in its button. */
  readonly label: string
}

export interface YearPicker {
  readonly value: ReadonlySignal<YearPickerValue>
  readonly mode: ReadonlySignal<YearPickerMode>
  /** The stop for Tab: the year focus is on, or goes to when Tab reaches the grid. */
  readonly focused: ReadonlySignal<IsoDate>
  /** The first day of the page's first year. */
  readonly page: ReadonlySignal<IsoDate>
  /** The years of the page shown, as the locale writes them (`"2020 – 2031"`). */
  readonly title: ReadonlySignal<string>
  /** The years of the page shown, in rows of `columns`. */
  readonly rows: ReadonlySignal<readonly (readonly YearPickerYear[])[]>
  /** Shows the page a year is on, and puts the focusable year there. */
  goTo(year: IsoDate): void
  mount(): () => void
  /** A group around the parts; inside a `Field`, the field's control. */
  readonly root: Part
  /** Names the years of the page shown; read out when they change. */
  readonly heading: Part
  readonly previous: Part
  readonly next: Part
  /** The `<table>` of years. */
  readonly grid: Part
  /** A year's `<td>`. */
  cell(year: IsoDate): Part
  /** The button in a year's cell. */
  year(year: IsoDate): Part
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

/** The years a value holds, in its order. */
function yearsOf(of: YearPickerValue | undefined): readonly IsoDate[] {
  if (!of) return []
  if (typeof of === "string") return [of]
  return [of.start, of.end]
}

const same = (a: YearPickerValue, b: YearPickerValue): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    typeof a !== "string" &&
    typeof b !== "string" &&
    a.start === b.start &&
    a.end === b.end)

/** Whether two years laid out say the same year the same way. */
const sameYear = (a: YearPickerYear, b: YearPickerYear): boolean =>
  a.year === b.year && a.index === b.index && a.label === b.label

/**
 * A page of years to choose one from, or a first and a last: a grid of buttons with the locale's
 * numerals, in the Gregorian calendar or the one it is given, and every value in and out an ISO
 * date (a year's first day). A calendar's caption (a year menu), a year of birth, a vintage.
 *
 * It is a grid in the ARIA sense: one year is the stop for Tab, the arrows move by a year and a
 * row (from one page into the next), Home and End to the row's ends, Page Up and Down by a page.
 * Inside a `Field` it is the field's control.
 */
export function createYearPicker(
  props: ReadonlySignal<YearPickerProps>,
  around: DirectionAround & { field?: Field | undefined } = {}
): YearPicker {
  const { field } = around
  let member: FieldMembership | undefined
  const id = props.peek().id
  const locale = computed(() => props.get().locale ?? "en-US")
  const system = computed(() => props.get().calendarSystem ?? GREGORIAN)
  const mode = computed((): YearPickerMode => (props.get().mode === "range" ? "range" : "single"))
  const range = computed(() => mode.get() === "range")
  const columns = computed(() => Math.max(1, Math.floor(props.get().columns ?? 3) || 3))
  const size = computed(() => Math.max(1, Math.floor(props.get().yearsPerPage ?? 12) || 12))
  const now = todayIn(getLocalTimeZone())

  /** A day in the calendar the years are counted in. */
  const local = (date: IsoDate | undefined) => toCalendar(read(date) ?? now, system.get())
  /** The first day of a day's year, in the calendar the years are counted in. */
  const first = (date: IsoDate | undefined) => startOfYear(local(date))
  /** The first day of a day's year, as an ISO date. */
  const yearOf = (date: IsoDate) => iso(first(date))
  /** Any day of a year a caller wrote, read as that year. */
  const normal = (given: YearPickerValue): YearPickerValue => {
    if (given === null) return null
    if (typeof given === "string") return read(given) ? yearOf(given) : null
    if (!read(given.start) || !read(given.end)) return null
    return { start: yearOf(given.start), end: yearOf(given.end) }
  }

  // Read once: what it starts with, and what a form's reset puts back.
  const initial = normal(props.peek().defaultValue ?? null)
  const value = bindable<YearPickerValue, YearPickerValueChangeReason>({
    value: () => {
      const given = props.get().value
      return given === undefined ? undefined : normal(given)
    },
    defaultValue: initial,
    onChange: (next, by) => props.peek().onValueChange?.(next, by),
    equals: same,
  })
  const chosen = computed(() => yearsOf(value.get()))
  /** What the field and a form are told of the value. */
  const text = (of: YearPickerValue) => yearsOf(of).join(",")

  /**
   * The first year of the page that holds `year`, turned from the page beginning at `from` by
   * whole pages: the pages a person turns through stay where they began.
   */
  function pageFor(year: CalendarDate, from: CalendarDate): CalendarDate {
    const per = size.peek()
    // The Gregorian years say how many pages away, near enough; the rest is stepped.
    const away = Math.floor(
      (toCalendar(year, GREGORIAN).year - toCalendar(from, GREGORIAN).year) / per
    )
    let start = startOfYear(from.add({ years: away * per }))
    while (year.compare(start) < 0) start = startOfYear(start.subtract({ years: per }))
    while (year.compare(startOfYear(start.add({ years: per }))) >= 0)
      start = startOfYear(start.add({ years: per }))
    return start
  }

  const opening = yearOf(props.peek().defaultFocusedValue ?? yearsOf(value.peek())[0] ?? iso(now))
  // The year asked for last, by the keys, a press or a focus: the stop for Tab while it is shown.
  const asked = signal<IsoDate>(opening)
  // Without a page asked for, the one that holds the year it opens on, from a decade's start.
  const begun = first(opening)
  const page = bindable<IsoDate, YearPickerPageChangeReason>({
    value: () => {
      const given = props.get().page
      return given === undefined ? undefined : yearOf(given)
    },
    defaultValue:
      props.peek().defaultPage === undefined
        ? iso(pageFor(begun, startOfYear(begun.subtract({ years: begun.year % 10 }))))
        : yearOf(props.peek().defaultPage!),
    onChange: (next, by) => props.peek().onPageChange?.(next, by),
  })
  // The same page while focus moves inside it: its years are not laid out again for a year.
  const shown = computed(
    () => first(page.get()),
    (a, b) => a.calendar.identifier === b.calendar.identifier && a.compare(b) === 0
  )
  // A range being chosen: its first press, and where the pointer is since.
  const anchor = signal<IsoDate | undefined>(undefined)
  const hovered = signal<IsoDate | undefined>(undefined)
  // Each year's button, by its first day.
  const elements = new Map<IsoDate, HTMLElement>()
  // The year the keys asked for, when its page is not in the page yet.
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
    return at && startOfYear(toCalendar(at, system.get()))
  })
  const max = computed(() => {
    const at = read(props.get().max)
    return at && startOfYear(toCalendar(at, system.get()))
  })
  /** Out of reach: before the first year that can be chosen, or after the last. */
  const beyond = (year: CalendarDate) => {
    const least = min.get()
    const most = max.get()
    return (
      (least !== undefined && year.compare(least) < 0) ||
      (most !== undefined && year.compare(most) > 0)
    )
  }

  const numeral = () =>
    new DateFormatter(locale.get(), {
      year: "numeric",
      calendar: system.get().identifier,
      timeZone: "UTC",
    })

  // The rows last laid out: a year and a row that come out the same are those entries again, so
  // a list keyed by entry keeps its elements (and focus) when the value changes.
  let laidOut: readonly (readonly YearPickerYear[])[] = []
  const rows = computed(() => {
    const start = shown.get()
    const named = numeral()
    const years = Array.from({ length: size.get() }, (_, index): YearPickerYear => {
      const each = startOfYear(start.add({ years: index }))
      return { year: iso(each), index, label: named.format(each.toDate("UTC")) }
    })
    const before = new Map(laidOut.flat().map((each) => [each.year, each]))
    const reused = years.map((each) => {
      const old = before.get(each.year)
      return old && sameYear(old, each) ? old : each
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
  const all = computed(() => rows.get().flat())

  const title = computed(() => {
    const years = all.get()
    const from = local(years[0]?.year)
    const last = local(years.at(-1)?.year)
    // One engine's data puts thin spaces around the dash, another's plain ones: written plain, a
    // server's page and a browser's say the same.
    return numeral()
      .formatRange(from.toDate("UTC"), last.toDate("UTC"))
      .replace(/[\u2009\u202F]/g, " ")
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

  const onPage = (year: IsoDate, start: CalendarDate) => {
    const at = first(year)
    return at.compare(start) >= 0 && at.compare(startOfYear(start.add({ years: size.get() }))) < 0
  }

  // The stop for Tab: the year asked for while its page is shown; else a chosen year shown, this
  // year, or the page's first.
  const focused = computed(() => {
    const start = shown.get()
    const want = asked.get()
    if (onPage(want, start)) return want
    const held = chosen.get().find((year) => onPage(year, start))
    if (held) return held
    if (onPage(iso(now), start)) return yearOf(iso(now))
    return iso(start)
  })

  function show(year: IsoDate, focus: boolean, reason: YearPickerPageChangeReason, event?: Event) {
    asked.set(year)
    const start = shown.peek()
    if (!onPage(year, start)) page.set(iso(pageFor(first(year), start)), details(reason, event))
    if (!focus) return
    // Decided by the page asked for: a caller who holds it answers in their own time.
    const element = elements.get(year)
    if (element && onPage(year, shown.peek())) element.focus({ preventScroll: true })
    else wanted = year
  }

  function move(from: IsoDate, to: CalendarDate, event: Event) {
    const least = min.peek()
    const most = max.peek()
    let target = startOfYear(to)
    // No further than the first and the last year that can be chosen.
    if (least && target.compare(least) < 0) target = least
    if (most && target.compare(most) > 0) target = most
    event.preventDefault()
    if (iso(target) !== from) show(iso(target), true, "keyboard", event)
    // A range being chosen follows the keys as it follows the pointer.
    if (anchor.peek() !== undefined) hovered.set(asked.peek())
  }

  function set(next: YearPickerValue, by: ChangeDetails<YearPickerValueChangeReason>) {
    value.set(next, by)
    if (!by.canceled) member?.changed(text(next))
  }

  function choose(year: IsoDate, event: Event) {
    if (disabled.peek() || readOnly.peek() || beyond(first(year))) return
    if (props.peek().isYearUnavailable?.(year)) return
    show(year, false, "year-press", event)
    if (!range.peek()) {
      // Pressed again, the chosen year is taken away, unless it is required.
      if (value.peek() === year) {
        if (!props.peek().required) set(null, details("year-deselect", event))
        return
      }
      return set(year, details("year-press", event))
    }
    const from = anchor.peek()
    if (from === undefined) {
      // The first of the two: nothing is chosen until the second.
      anchor.set(year)
      hovered.set(year)
      return
    }
    anchor.set(undefined)
    hovered.set(undefined)
    set(
      from <= year ? { start: from, end: year } : { start: year, end: from },
      details("year-press", event)
    )
  }

  const own = () => ({
    ...field?.state(),
    "data-disabled": flag(disabled.get()),
    "data-readonly": flag(readOnly.get()),
  })

  /** What a year's cell and its button both say of it. */
  function state(year: IsoDate) {
    const at = first(year)
    const drawn = span.get()
    const inside = drawn !== undefined && year >= drawn.start && year <= drawn.end
    const unavailable = Boolean(props.get().isYearUnavailable?.(year))
    const off = disabled.get() || beyond(at)
    return {
      selected: inside,
      off,
      unavailable,
      attributes: {
        // The field's state first: a year's own `data-disabled` wins over the field's.
        ...field?.state(),
        "data-selected": flag(inside),
        "data-today": flag(isSameYear(at, toCalendar(now, system.get()))),
        "data-disabled": flag(off),
        "data-unavailable": flag(unavailable),
        "data-readonly": flag(readOnly.get()),
        "data-range-start": flag(range.get() && drawn?.start === year),
        "data-range-end": flag(range.get() && drawn?.end === year),
      },
    }
  }

  const cells = new Map<IsoDate, Part>()
  const buttons = new Map<IsoDate, Part>()
  /** One part for a year however often it is asked for, and none kept for pages gone by. */
  function kept(parts: Map<IsoDate, Part>, year: IsoDate, make: () => Part): Part {
    let part = parts.get(year)
    if (!part) {
      if (parts.size > 120) {
        const drawn = new Set(all.peek().map((each) => each.year))
        for (const name of parts.keys()) {
          if (!drawn.has(name) && !elements.has(name)) parts.delete(name)
        }
      }
      parts.set(year, (part = make()))
    }
    return part
  }

  const gridId = `${id}-grid`
  const headingId = `${id}-heading`

  const step = (delta: 1 | -1): Part => ({
    props: computed(() => {
      const start = shown.get()
      const per = size.get()
      const least = min.get()
      const most = max.get()
      // Nothing to show that way: every year of the page before, or after, is out of reach.
      const none =
        disabled.get() ||
        (delta === -1
          ? least !== undefined && startOfYear(start.subtract({ years: 1 })).compare(least) < 0
          : most !== undefined && startOfYear(start.add({ years: per })).compare(most) > 0)
      return {
        ...own(),
        type: "button",
        "aria-controls": gridId,
        disabled: none ? "" : undefined,
        "data-disabled": flag(none),
        onClick(event: Event) {
          const by = size.peek() * delta
          const asking = details(delta === 1 ? "next" : "previous", event)
          page.set(iso(startOfYear(shown.peek().add({ years: by }))), asking)
          // The year focus goes to turns with the page, so it is still on it.
          if (!asking.canceled) asked.set(iso(startOfYear(first(asked.peek()).add({ years: by }))))
        },
      }
    }),
    attach: NONE,
  })

  return {
    value,
    mode,
    focused,
    page,
    title,
    rows,
    goTo: (year) => show(yearOf(year), false, "go-to"),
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
      // Read out when it changes: the keys that turn the page say where they came to.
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
    cell(year) {
      return kept(cells, year, () => ({
        props: computed(() => {
          const each = state(year)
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
    year(year) {
      return kept(buttons, year, () => ({
        props: computed(() => {
          const each = state(year)
          return {
            type: "button",
            // One year is the stop for Tab; the arrows go from there.
            tabindex: focused.get() === year ? "0" : "-1",
            // Reached by the keys, and said to be out of reach: a year that could not be
            // focused would be a hole the arrows fall into.
            "aria-disabled": each.off || each.unavailable ? "true" : undefined,
            ...each.attributes,
            onClick: (event: Event) => choose(year, event),
            onFocus() {
              asked.set(year)
            },
            onPointerEnter() {
              if (anchor.peek() !== undefined) hovered.set(year)
            },
            onKeyDown(event: KeyboardEvent) {
              const from = first(year)
              const rtl = table ? directionOf(table, around.direction) === "rtl" : false
              const along = rtl ? -1 : 1
              const per = columns.peek()
              const count = size.peek()
              // Its place on the page's rows.
              const index = Math.max(
                0,
                all.peek().findIndex((entry) => entry.year === year)
              )
              const place = index % per
              if (event.key === "ArrowRight") move(year, from.add({ years: along }), event)
              else if (event.key === "ArrowLeft") move(year, from.subtract({ years: along }), event)
              else if (event.key === "ArrowDown") move(year, from.add({ years: per }), event)
              else if (event.key === "ArrowUp") move(year, from.subtract({ years: per }), event)
              else if (event.key === "Home") move(year, from.subtract({ years: place }), event)
              else if (event.key === "End")
                move(year, from.add({ years: Math.min(per - 1 - place, count - 1 - index) }), event)
              else if (event.key === "PageDown") move(year, from.add({ years: count }), event)
              else if (event.key === "PageUp") move(year, from.subtract({ years: count }), event)
            },
          }
        }),
        attach(element) {
          elements.set(year, element)
          if (wanted === year) {
            wanted = undefined
            element.focus({ preventScroll: true })
          }
          return () => {
            if (elements.get(year) === element) elements.delete(year)
          }
        },
      }))
    },
    input: {
      props: computed(() => {
        const held = chosen.get()
        return {
          type: "hidden",
          // A year, empty while there is none; a range sends nothing while empty.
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
