import { EthiopicCalendar, PersianCalendar } from "@internationalized/date"
import { beforeEach, describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createField } from "../../packages/core/src/field.ts"
import type { Field } from "../../packages/core/src/field.ts"
import { createMonthPicker } from "../../packages/core/src/month-picker.ts"
import type { MonthPickerProps, MonthPickerValue } from "../../packages/core/src/month-picker.ts"
import { effect, signal } from "../../packages/core/src/reactivity.ts"
import { find, mount, park } from "./page.ts"

// A range being chosen is drawn as far as the pointer: each test begins with it where no day is.
beforeEach(park)

/** Draws a month picker with no framework: its rows again whenever its rows change. */
function picker(
  given: Partial<MonthPickerProps> = {},
  dir?: "rtl",
  field?: Field,
  around: [string, string] = ["<div>", "</div>"]
) {
  const root = mount(
    `${around[0]}<div id="root"><button id="previous">Previous</button><div id="heading"></div><button id="next">Next</button><table id="grid"><tbody id="body"></tbody></table><input id="input" /></div>${around[1]}`
  )
  if (dir) root.setAttribute("dir", dir)
  const heard: [MonthPickerValue, string][] = []
  const years: string[] = []
  const props = signal<MonthPickerProps>({
    id: "mp",
    locale: "en-US",
    defaultFocusedValue: "2026-03-01",
    onValueChange: (value, details) => void heard.push([value, details.reason]),
    onYearChange: (year) => void years.push(year),
    ...given,
  })
  const made = createMonthPicker(props, { field })
  const group = find(root, "root")
  const heading = find(root, "heading")
  const grid = find(root, "grid")
  const body = find(root, "body")
  onTestFinished(bind(group, made.root))
  onTestFinished(bind(heading, made.heading))
  onTestFinished(bind(find(root, "previous"), made.previous))
  onTestFinished(bind(find(root, "next"), made.next))
  onTestFinished(bind(grid, made.grid))
  onTestFinished(bind(find(root, "input"), made.input))
  let stops: (() => void)[] = []
  onTestFinished(
    effect(() => {
      heading.textContent = made.title.get()
      const rows = made.rows.get()
      for (const stop of stops) stop()
      stops = []
      body.replaceChildren()
      for (const row of rows) {
        const line = document.createElement("tr")
        body.append(line)
        for (const each of row) {
          const cell = document.createElement("td")
          const button = document.createElement("button")
          button.dataset.month = each.month
          button.textContent = each.short
          cell.append(button)
          line.append(cell)
          stops.push(bind(cell, made.cell(each.month)), bind(button, made.month(each.month)))
        }
      }
    })
  )
  onTestFinished(() => stops.forEach((stop) => stop()))
  const month = (date: string) => group.querySelector<HTMLElement>(`[data-month="${date}"]`)!
  const at = () => (document.activeElement as HTMLElement | null)?.dataset.month
  const rows = () => [...body.children].map((row) => row.textContent)
  return { root, group, props, made, heard, years, heading, grid, month, at, rows }
}

const press = (key: string) => userEvent.keyboard(key)

describe("a month picker", () => {
  it("lays a year out in rows, with the locale's names", () => {
    const { heading, rows, grid, group, month } = picker()
    expect(heading.textContent).toBe("2026")
    expect(rows()).toEqual(["JanFebMar", "AprMayJun", "JulAugSep", "OctNovDec"])
    expect(grid.getAttribute("role")).toBe("grid")
    expect(grid.getAttribute("aria-labelledby")).toBe("mp-heading")
    expect(heading.getAttribute("aria-live")).toBe("polite")
    expect(group.getAttribute("role")).toBe("group")
    expect(group.id).toBe("mp")
    expect(month("2026-03-01").getAttribute("aria-label")).toBe("March 2026")
    expect(month("2026-03-01").parentElement!.getAttribute("role")).toBe("gridcell")
    expect(find(document.body, "previous").getAttribute("aria-controls")).toBe("mp-grid")
    // Four months a row: three rows.
    expect(picker({ columns: 4 }).rows()).toEqual(["JanFebMarApr", "MayJunJulAug", "SepOctNovDec"])
    expect(picker({ locale: "fr-FR" }).rows()[0]).toBe("janv.févr.mars")
  })

  it("is laid out in the calendar it is given, and its values stay ISO", async () => {
    const persian = picker({
      locale: "fa-IR-u-nu-latn",
      calendarSystem: new PersianCalendar(),
      defaultFocusedValue: "2026-04-10",
    })
    // Farvardin 1405 begins on 21 March 2026.
    expect(persian.heading.textContent).toContain("1405")
    expect(persian.made.rows.peek()[0]![0]!.month).toBe("2026-03-21")
    await userEvent.click(persian.month("2026-03-21"))
    expect(persian.heard).toEqual([["2026-03-21", "month-press"]])
    // Any day of a month given is that month.
    const held = picker({ value: "2026-05-17" })
    expect(held.made.value.peek()).toBe("2026-05-01")
    expect(held.month("2026-05-01").hasAttribute("data-selected")).toBe(true)
    // A year of thirteen months has thirteen.
    const ethiopic = picker({ calendarSystem: new EthiopicCalendar() })
    expect(ethiopic.made.rows.peek().flat().length).toBe(13)
    expect(ethiopic.rows().length).toBe(5)
  })

  it("says what each month is: this month, chosen", () => {
    const now = new Date()
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
    const { month } = picker({ defaultFocusedValue: undefined, defaultValue: thisMonth })
    expect(month(thisMonth).hasAttribute("data-today")).toBe(true)
    expect(month(thisMonth).hasAttribute("data-selected")).toBe(true)
    expect(month(thisMonth).parentElement!.getAttribute("aria-selected")).toBe("true")
    expect(month(thisMonth).getAttribute("tabindex")).toBe("0")
  })

  it("chooses a month by a press, and asks a caller who holds the value", async () => {
    const { month, made, heard } = picker()
    await userEvent.click(month("2026-05-01"))
    expect(made.value.peek()).toBe("2026-05-01")
    expect(month("2026-05-01").hasAttribute("data-selected")).toBe(true)
    expect(heard).toEqual([["2026-05-01", "month-press"]])
    const held = picker({ value: "2026-02-01" })
    await userEvent.click(held.month("2026-05-01"))
    expect(held.made.value.peek()).toBe("2026-02-01")
    expect(held.heard).toEqual([["2026-05-01", "month-press"]])
  })

  it("keeps its rows when the value its caller holds changes, so the month pressed keeps focus", async () => {
    let give = (_value: MonthPickerValue) => {}
    const { month, made, props } = picker({ value: null, onValueChange: (value) => give(value) })
    give = (value) => props.set({ ...props.peek(), value })
    const rows = made.rows.peek()
    const pressed = month("2026-05-01")
    await userEvent.click(pressed)
    expect(made.value.peek()).toBe("2026-05-01")
    expect(made.rows.peek()).toBe(rows)
    expect(month("2026-05-01")).toBe(pressed)
    expect(document.activeElement).toBe(pressed)
    // A prop that does not move the months keeps them too; one that does lays them out again.
    props.set({ ...props.peek(), readOnly: true })
    expect(made.rows.peek()).toBe(rows)
    props.set({ ...props.peek(), columns: 4 })
    expect(made.rows.peek()).not.toBe(rows)
    expect(made.rows.peek()[0]![0]).toBe(rows[0]![0])
  })

  it("takes the chosen month away when it is pressed again, unless it is required", async () => {
    const { month, made, heard } = picker({ defaultValue: "2026-05-01" })
    await userEvent.click(month("2026-05-01"))
    expect(made.value.peek()).toBe(null)
    expect(heard).toEqual([[null, "month-deselect"]])
    const kept = picker({
      defaultValue: "2026-05-01",
      onValueChange: (_value, details) => details.cancel(),
    })
    await userEvent.click(kept.month("2026-05-01"))
    expect(kept.made.value.peek()).toBe("2026-05-01")
    const required = picker({ defaultValue: "2026-05-01", required: true })
    await userEvent.click(required.month("2026-05-01"))
    expect(required.made.value.peek()).toBe("2026-05-01")
    expect(required.heard).toEqual([])
    // Enter and Space on a month are the same press.
    const keys = picker()
    keys.month("2026-03-01").focus()
    await press("{Enter}")
    expect(keys.made.value.peek()).toBe("2026-03-01")
    await press("{ArrowRight}[Space]")
    expect(keys.made.value.peek()).toBe("2026-04-01")
  })

  it("has one month as its stop for Tab, and moves by the keys of a grid", async () => {
    const { root, month, at } = picker()
    expect(root.querySelectorAll('td button[tabindex="0"]').length).toBe(1)
    month("2026-05-01").focus()
    await press("{ArrowRight}")
    expect(at()).toBe("2026-06-01")
    await press("{ArrowDown}")
    expect(at()).toBe("2026-09-01")
    await press("{ArrowUp}{ArrowLeft}")
    expect(at()).toBe("2026-05-01")
    await press("{Home}")
    expect(at()).toBe("2026-04-01")
    await press("{End}")
    expect(at()).toBe("2026-06-01")
    expect(root.querySelectorAll('td button[tabindex="0"]').length).toBe(1)
    // The row's ends in a row of four too.
    const four = picker({ columns: 4 })
    four.month("2026-06-01").focus()
    await press("{End}")
    expect(four.at()).toBe("2026-08-01")
    await press("{Home}")
    expect(four.at()).toBe("2026-05-01")
    await press("{ArrowDown}")
    expect(four.at()).toBe("2026-09-01")
  })

  it("turns the year when the keys leave it, and focus goes with them", async () => {
    const { heading, month, at, years } = picker()
    month("2026-01-01").focus()
    await press("{ArrowLeft}")
    expect(heading.textContent).toBe("2025")
    expect(at()).toBe("2025-12-01")
    await press("{ArrowDown}")
    expect(heading.textContent).toBe("2026")
    expect(at()).toBe("2026-03-01")
    await press("{PageDown}")
    expect(heading.textContent).toBe("2027")
    expect(at()).toBe("2027-03-01")
    await press("{PageUp}{PageUp}")
    expect(at()).toBe("2025-03-01")
    expect(years).toEqual(["2025-01-01", "2026-01-01", "2027-01-01", "2026-01-01", "2025-01-01"])
  })

  it("moves the way the text reads", async () => {
    const { month, at } = picker({ locale: "he-IL" }, "rtl")
    month("2026-05-01").focus()
    await press("{ArrowLeft}")
    expect(at()).toBe("2026-06-01")
    await press("{ArrowRight}{ArrowRight}")
    expect(at()).toBe("2026-04-01")
  })

  it("shows another year by its buttons, and leaves focus where it is", async () => {
    const { root, heading, years, made } = picker()
    await userEvent.click(find(root, "next"))
    expect(heading.textContent).toBe("2027")
    expect(document.activeElement?.id).toBe("next")
    // The month Tab reaches turns with the year.
    expect(made.focused.peek()).toBe("2027-03-01")
    await userEvent.click(find(root, "previous"))
    await userEvent.click(find(root, "previous"))
    expect(heading.textContent).toBe("2025")
    expect(years).toEqual(["2027-01-01", "2026-01-01", "2025-01-01"])
  })

  it("stops at the first and the last month that can be chosen", async () => {
    const { root, month, at, heard } = picker({ min: "2026-03-15", max: "2026-10-02" })
    expect(find(root, "previous").hasAttribute("disabled")).toBe(true)
    expect(find(root, "next").hasAttribute("disabled")).toBe(true)
    expect(month("2026-02-01").getAttribute("aria-disabled")).toBe("true")
    expect(month("2026-02-01").hasAttribute("data-disabled")).toBe(true)
    expect(month("2026-03-01").hasAttribute("data-disabled")).toBe(false)
    expect(month("2026-10-01").hasAttribute("data-disabled")).toBe(false)
    expect(month("2026-11-01").hasAttribute("data-disabled")).toBe(true)
    month("2026-02-01").click()
    expect(heard).toEqual([])
    month("2026-04-01").focus()
    await press("{ArrowUp}")
    expect(at()).toBe("2026-03-01")
    await press("{PageDown}")
    expect(at()).toBe("2026-10-01")
    // A year with a month in reach can be shown.
    const open = picker({ min: "2025-12-01" })
    expect(find(open.root, "previous").hasAttribute("disabled")).toBe(false)
  })

  it("reaches a month that cannot be chosen, and does not choose it", async () => {
    const { month, at, heard } = picker({
      isMonthUnavailable: (each) => each === "2026-04-01",
    })
    expect(month("2026-04-01").hasAttribute("data-unavailable")).toBe(true)
    expect(month("2026-04-01").getAttribute("aria-disabled")).toBe("true")
    month("2026-03-01").focus()
    await press("{ArrowRight}")
    expect(at()).toBe("2026-04-01")
    await press("{Enter}")
    expect(heard).toEqual([])
  })

  it("chooses nothing while it is read-only or disabled", async () => {
    const readOnly = picker({ readOnly: true })
    await userEvent.click(readOnly.month("2026-05-01"))
    expect(readOnly.heard).toEqual([])
    expect(readOnly.grid.getAttribute("aria-readonly")).toBe("true")
    expect(readOnly.group.hasAttribute("data-readonly")).toBe(true)
    const disabled = picker({ disabled: true })
    disabled.month("2026-05-01").click()
    expect(disabled.heard).toEqual([])
    expect(disabled.group.hasAttribute("data-disabled")).toBe(true)
    expect(find(disabled.root, "next").hasAttribute("disabled")).toBe(true)
  })

  it("chooses a range by two presses, in either order, and shows it as the pointer goes", async () => {
    const { month, made, heard, grid } = picker({ mode: "range" })
    expect(grid.getAttribute("aria-multiselectable")).toBe("true")
    await userEvent.click(month("2026-06-01"))
    expect(made.value.peek()).toBe(null)
    await userEvent.hover(month("2026-03-01"))
    expect(month("2026-04-01").hasAttribute("data-selected")).toBe(true)
    expect(month("2026-03-01").hasAttribute("data-range-start")).toBe(true)
    expect(month("2026-06-01").hasAttribute("data-range-end")).toBe(true)
    await userEvent.click(month("2026-03-01"))
    expect(made.value.peek()).toEqual({ start: "2026-03-01", end: "2026-06-01" })
    expect(heard).toEqual([[{ start: "2026-03-01", end: "2026-06-01" }, "month-press"]])
    expect(month("2026-05-01").parentElement!.getAttribute("aria-selected")).toBe("true")
    // Escape gives up a range half chosen; the keys draw one as the pointer does.
    await userEvent.click(month("2026-08-01"))
    await press("{ArrowRight}")
    expect(month("2026-09-01").hasAttribute("data-range-end")).toBe(true)
    await press("{Escape}")
    expect(month("2026-09-01").hasAttribute("data-selected")).toBe(false)
    expect(made.value.peek()).toEqual({ start: "2026-03-01", end: "2026-06-01" })
  })

  it("is submitted by its hidden input, and a form's reset puts its first value back", async () => {
    const root = mount(`<form id="form"></form>`)
    const form = find<HTMLFormElement>(root, "form")
    const single = picker({ name: "month", defaultValue: "2026-05-01" })
    form.append(single.group)
    const input = single.group.querySelector("input")!
    expect(input.type).toBe("hidden")
    expect(new FormData(form).getAll("month")).toEqual(["2026-05-01"])
    await userEvent.click(single.month("2026-07-01"))
    expect(new FormData(form).getAll("month")).toEqual(["2026-07-01"])
    form.reset()
    expect(single.made.value.peek()).toBe("2026-05-01")
    expect(single.heard.at(-1)).toEqual(["2026-05-01", "form-reset"])
    await userEvent.click(single.month("2026-05-01"))
    // None: an empty entry, as an empty input sends.
    expect(new FormData(form).getAll("month")).toEqual([""])
    const range = picker({
      name: "period",
      mode: "range",
      defaultValue: { start: "2026-02-01", end: "2026-04-01" },
    })
    form.append(range.group)
    expect(new FormData(form).getAll("period")).toEqual(["2026-02-01", "2026-04-01"])
    // Its hidden inputs are never required: a form could not show their message.
    expect([...form.querySelectorAll("input")].some((each) => each.required)).toBe(false)
    // A form it is not inside, by its id.
    const elsewhere = picker({ name: "away", form: "far", defaultValue: "2026-01-01" })
    expect(elsewhere.group.querySelector("input")!.getAttribute("form")).toBe("far")
  })

  it("is disabled by a fieldset that is", async () => {
    const { group, month, heard } = picker({}, undefined, undefined, [
      "<fieldset disabled>",
      "</fieldset>",
    ])
    await new Promise((done) => setTimeout(done))
    expect(group.hasAttribute("data-disabled")).toBe(true)
    month("2026-05-01").click()
    expect(heard).toEqual([])
  })

  it("is a field's control: named by its label, checked by it", async () => {
    const field = createField(signal({ id: "f", name: "start" }))
    const holder = mount(`<div id="field"><label id="label">Start</label></div>`)
    onTestFinished(bind(find(holder, "field"), field.root))
    const label = holder.querySelector("label")!
    onTestFinished(bind(label, field.label))
    const { group, month, made } = picker({ required: true }, undefined, field)
    find(holder, "field").append(group)
    // The element's own id is kept, and the label is for it.
    expect(group.id).toBe("root")
    expect(group.getAttribute("aria-labelledby")).toBe("f-label")
    expect(label.getAttribute("for")).toBe("root")
    // Its input takes the field's name.
    expect(group.querySelector("input")!.name).toBe("start")
    // Nothing chosen and needed: invalid.
    expect(await field.validate()).toBe(false)
    expect(group.hasAttribute("data-invalid")).toBe(true)
    expect(month("2026-05-01").hasAttribute("data-invalid")).toBe(true)
    await userEvent.click(month("2026-05-01"))
    expect(made.value.peek()).toBe("2026-05-01")
    expect(await field.validate()).toBe(true)
    expect(group.hasAttribute("data-filled")).toBe(true)
    expect(group.hasAttribute("data-dirty")).toBe(true)
    // A press on the label goes to the month that is the stop for Tab.
    await userEvent.click(label)
    expect(document.activeElement).toBe(month("2026-05-01"))
    expect(group.hasAttribute("data-focused")).toBe(true)
  })
})

describe("the year held by the caller", () => {
  it("shows the year it is given, and tells of the year asked for", async () => {
    const { props, heading, root, years } = picker({ year: "2030-07-09" })
    expect(heading.textContent).toBe("2030")
    await userEvent.click(find(root, "next"))
    expect(years).toEqual(["2031-01-01"])
    expect(heading.textContent).toBe("2030")
    props.set({ ...props.peek(), year: "2031-01-01" })
    expect(heading.textContent).toBe("2031")
  })

  it("hears why the year changed, and may keep it", async () => {
    const reasons: string[] = []
    const { root, heading, month } = picker({
      onYearChange: (_year, details) => {
        reasons.push(details.reason)
        if (details.reason === "next") details.cancel()
      },
    })
    await userEvent.click(find(root, "next"))
    expect(heading.textContent).toBe("2026")
    await userEvent.click(find(root, "previous"))
    expect(heading.textContent).toBe("2025")
    month("2025-12-01").focus()
    await press("{ArrowRight}")
    expect(reasons).toEqual(["next", "previous", "keyboard"])
  })

  it("starts on its default year, and Tab then reaches a month of it", () => {
    const { heading, root } = picker({ defaultYear: "2029-06-20" })
    expect(heading.textContent).toBe("2029")
    const stops = [...root.querySelectorAll<HTMLElement>('td button[tabindex="0"]')]
    expect(stops.map((each) => each.dataset.month)).toEqual(["2029-01-01"])
  })

  it("follows the keys into a year the caller has not shown yet, once it is shown", async () => {
    const { props, month, at, years } = picker({ year: "2026-01-01" })
    month("2026-03-01").focus()
    await press("{PageDown}")
    expect(years).toEqual(["2027-01-01"])
    props.set({ ...props.peek(), year: years.at(-1)! })
    expect(at()).toBe("2027-03-01")
  })
})
