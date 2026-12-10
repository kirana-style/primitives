import { PersianCalendar } from "@internationalized/date"
import { beforeEach, describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createField } from "../../packages/core/src/field.ts"
import type { Field } from "../../packages/core/src/field.ts"
import { effect, signal } from "../../packages/core/src/reactivity.ts"
import { createYearPicker } from "../../packages/core/src/year-picker.ts"
import type { YearPickerProps, YearPickerValue } from "../../packages/core/src/year-picker.ts"
import { find, mount, park } from "./page.ts"

// A range being chosen is drawn as far as the pointer: each test begins with it where no day is.
beforeEach(park)

/** Draws a year picker with no framework: its rows again whenever its rows change. */
function picker(
  given: Partial<YearPickerProps> = {},
  dir?: "rtl",
  field?: Field,
  around: [string, string] = ["<div>", "</div>"]
) {
  const root = mount(
    `${around[0]}<div id="root"><button id="previous">Previous</button><div id="heading"></div><button id="next">Next</button><table id="grid"><tbody id="body"></tbody></table><input id="input" /></div>${around[1]}`
  )
  if (dir) root.setAttribute("dir", dir)
  const heard: [YearPickerValue, string][] = []
  const pages: string[] = []
  const props = signal<YearPickerProps>({
    id: "yp",
    locale: "en-US",
    defaultFocusedValue: "2026-01-01",
    onValueChange: (value, details) => void heard.push([value, details.reason]),
    onPageChange: (page) => void pages.push(page),
    ...given,
  })
  const made = createYearPicker(props, { field })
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
          button.dataset.year = each.year
          button.textContent = each.label
          cell.append(button)
          line.append(cell)
          stops.push(bind(cell, made.cell(each.year)), bind(button, made.year(each.year)))
        }
      }
    })
  )
  onTestFinished(() => stops.forEach((stop) => stop()))
  const year = (date: string) => group.querySelector<HTMLElement>(`[data-year="${date}"]`)!
  const at = () => (document.activeElement as HTMLElement | null)?.dataset.year
  const rows = () => [...body.children].map((row) => row.textContent)
  return { root, group, props, made, heard, pages, heading, grid, year, at, rows }
}

const press = (key: string) => userEvent.keyboard(key)

describe("a year picker", () => {
  it("lays a page of years out in rows, from a decade's start", () => {
    const { heading, rows, grid, group, year, root } = picker()
    expect(heading.textContent).toBe("2020 – 2031")
    expect(rows()).toEqual(["202020212022", "202320242025", "202620272028", "202920302031"])
    expect(grid.getAttribute("role")).toBe("grid")
    expect(grid.getAttribute("aria-labelledby")).toBe("yp-heading")
    expect(heading.getAttribute("aria-live")).toBe("polite")
    expect(group.getAttribute("role")).toBe("group")
    expect(group.id).toBe("yp")
    expect(year("2026-01-01").parentElement!.getAttribute("role")).toBe("gridcell")
    expect(find(root, "previous").getAttribute("aria-controls")).toBe("yp-grid")
    // A decade a page, four to a row.
    const decade = picker({ yearsPerPage: 10, columns: 4 })
    expect(decade.heading.textContent).toBe("2020 – 2029")
    expect(decade.rows()).toEqual(["2020202120222023", "2024202520262027", "20282029"])
    // A page that would not hold the year it opens on, from the decade, is the one that does.
    const four = picker({ yearsPerPage: 4, defaultFocusedValue: "2029-05-05" })
    expect(four.heading.textContent).toBe("2028 – 2031")
  })

  it("is counted in the calendar it is given, and its values stay ISO", async () => {
    const persian = picker({
      locale: "fa-IR-u-nu-latn",
      calendarSystem: new PersianCalendar(),
      defaultFocusedValue: "2026-04-10",
    })
    // 1405 begins on 21 March 2026; its page begins at 1400.
    expect(persian.heading.textContent).toContain("1400")
    expect(persian.made.rows.peek()[0]![0]!.label).toContain("1400")
    expect(persian.year("2026-03-21").textContent).toContain("1405")
    await userEvent.click(persian.year("2026-03-21"))
    expect(persian.heard).toEqual([["2026-03-21", "year-press"]])
    // Any day of a year given is that year.
    const held = picker({ value: "2027-05-17" })
    expect(held.made.value.peek()).toBe("2027-01-01")
    expect(held.year("2027-01-01").hasAttribute("data-selected")).toBe(true)
  })

  it("says what each year is: this year, chosen", () => {
    const thisYear = `${new Date().getFullYear()}-01-01`
    const { year } = picker({ defaultFocusedValue: undefined, defaultValue: thisYear })
    expect(year(thisYear).hasAttribute("data-today")).toBe(true)
    expect(year(thisYear).hasAttribute("data-selected")).toBe(true)
    expect(year(thisYear).parentElement!.getAttribute("aria-selected")).toBe("true")
    expect(year(thisYear).getAttribute("tabindex")).toBe("0")
  })

  it("chooses a year by a press, and asks a caller who holds the value", async () => {
    const { year, made, heard } = picker()
    await userEvent.click(year("2024-01-01"))
    expect(made.value.peek()).toBe("2024-01-01")
    expect(year("2024-01-01").hasAttribute("data-selected")).toBe(true)
    expect(heard).toEqual([["2024-01-01", "year-press"]])
    const held = picker({ value: "2021-01-01" })
    await userEvent.click(held.year("2024-01-01"))
    expect(held.made.value.peek()).toBe("2021-01-01")
    expect(held.heard).toEqual([["2024-01-01", "year-press"]])
  })

  it("keeps its rows when the value its caller holds changes, so the year pressed keeps focus", async () => {
    let give = (_value: YearPickerValue) => {}
    const { year, made, props } = picker({ value: null, onValueChange: (value) => give(value) })
    give = (value) => props.set({ ...props.peek(), value })
    const rows = made.rows.peek()
    const pressed = year("2024-01-01")
    await userEvent.click(pressed)
    expect(made.value.peek()).toBe("2024-01-01")
    expect(made.rows.peek()).toBe(rows)
    expect(year("2024-01-01")).toBe(pressed)
    expect(document.activeElement).toBe(pressed)
    props.set({ ...props.peek(), readOnly: true })
    expect(made.rows.peek()).toBe(rows)
    props.set({ ...props.peek(), columns: 4 })
    expect(made.rows.peek()).not.toBe(rows)
    expect(made.rows.peek()[0]![0]).toBe(rows[0]![0])
  })

  it("takes the chosen year away when it is pressed again, unless it is required", async () => {
    const { year, made, heard } = picker({ defaultValue: "2024-01-01" })
    await userEvent.click(year("2024-01-01"))
    expect(made.value.peek()).toBe(null)
    expect(heard).toEqual([[null, "year-deselect"]])
    const kept = picker({
      defaultValue: "2024-01-01",
      onValueChange: (_value, details) => details.cancel(),
    })
    await userEvent.click(kept.year("2024-01-01"))
    expect(kept.made.value.peek()).toBe("2024-01-01")
    const required = picker({ defaultValue: "2024-01-01", required: true })
    await userEvent.click(required.year("2024-01-01"))
    expect(required.made.value.peek()).toBe("2024-01-01")
    expect(required.heard).toEqual([])
    const keys = picker()
    keys.year("2026-01-01").focus()
    await press("{Enter}")
    expect(keys.made.value.peek()).toBe("2026-01-01")
    await press("{ArrowRight}[Space]")
    expect(keys.made.value.peek()).toBe("2027-01-01")
  })

  it("has one year as its stop for Tab, and moves by the keys of a grid", async () => {
    const { root, year, at } = picker()
    expect(root.querySelectorAll('td button[tabindex="0"]').length).toBe(1)
    year("2024-01-01").focus()
    await press("{ArrowRight}")
    expect(at()).toBe("2025-01-01")
    await press("{ArrowDown}")
    expect(at()).toBe("2028-01-01")
    await press("{ArrowUp}{ArrowLeft}")
    expect(at()).toBe("2024-01-01")
    await press("{Home}")
    expect(at()).toBe("2023-01-01")
    await press("{End}")
    expect(at()).toBe("2025-01-01")
    expect(root.querySelectorAll('td button[tabindex="0"]').length).toBe(1)
    // A short last row ends where the page does.
    const decade = picker({ yearsPerPage: 10 })
    decade.year("2029-01-01").focus()
    await press("{End}")
    expect(decade.at()).toBe("2029-01-01")
    await press("{Home}")
    expect(decade.at()).toBe("2029-01-01")
  })

  it("turns the page when the keys leave it, and focus goes with them", async () => {
    const { heading, year, at, pages } = picker()
    year("2020-01-01").focus()
    await press("{ArrowLeft}")
    expect(heading.textContent).toBe("2008 – 2019")
    expect(at()).toBe("2019-01-01")
    await press("{ArrowDown}")
    expect(heading.textContent).toBe("2020 – 2031")
    expect(at()).toBe("2022-01-01")
    await press("{PageDown}")
    expect(heading.textContent).toBe("2032 – 2043")
    expect(at()).toBe("2034-01-01")
    await press("{PageUp}{PageUp}")
    expect(at()).toBe("2010-01-01")
    expect(pages).toEqual(["2008-01-01", "2020-01-01", "2032-01-01", "2020-01-01", "2008-01-01"])
  })

  it("moves the way the text reads", async () => {
    const { year, at } = picker({ locale: "he-IL" }, "rtl")
    year("2024-01-01").focus()
    await press("{ArrowLeft}")
    expect(at()).toBe("2025-01-01")
    await press("{ArrowRight}{ArrowRight}")
    expect(at()).toBe("2023-01-01")
  })

  it("shows another page by its buttons, and leaves focus where it is", async () => {
    const { root, heading, pages, made } = picker()
    await userEvent.click(find(root, "next"))
    expect(heading.textContent).toBe("2032 – 2043")
    expect(document.activeElement?.id).toBe("next")
    expect(made.focused.peek()).toBe("2038-01-01")
    await userEvent.click(find(root, "previous"))
    await userEvent.click(find(root, "previous"))
    expect(heading.textContent).toBe("2008 – 2019")
    expect(pages).toEqual(["2032-01-01", "2020-01-01", "2008-01-01"])
  })

  it("stops at the first and the last year that can be chosen", async () => {
    const { root, year, at, heard } = picker({ min: "2022-06-15", max: "2029-02-02" })
    expect(find(root, "previous").hasAttribute("disabled")).toBe(true)
    expect(find(root, "next").hasAttribute("disabled")).toBe(true)
    expect(year("2021-01-01").getAttribute("aria-disabled")).toBe("true")
    expect(year("2021-01-01").hasAttribute("data-disabled")).toBe(true)
    expect(year("2022-01-01").hasAttribute("data-disabled")).toBe(false)
    expect(year("2029-01-01").hasAttribute("data-disabled")).toBe(false)
    expect(year("2030-01-01").hasAttribute("data-disabled")).toBe(true)
    year("2021-01-01").click()
    expect(heard).toEqual([])
    year("2024-01-01").focus()
    await press("{ArrowUp}{ArrowUp}")
    expect(at()).toBe("2022-01-01")
    await press("{PageDown}")
    expect(at()).toBe("2029-01-01")
    // A page with a year in reach can be shown.
    expect(find(picker({ min: "2019-12-31" }).root, "previous").hasAttribute("disabled")).toBe(
      false
    )
  })

  it("reaches a year that cannot be chosen, and does not choose it", async () => {
    const { year, at, heard } = picker({ isYearUnavailable: (each) => each === "2025-01-01" })
    expect(year("2025-01-01").hasAttribute("data-unavailable")).toBe(true)
    expect(year("2025-01-01").getAttribute("aria-disabled")).toBe("true")
    year("2024-01-01").focus()
    await press("{ArrowRight}")
    expect(at()).toBe("2025-01-01")
    await press("{Enter}")
    expect(heard).toEqual([])
  })

  it("chooses nothing while it is read-only or disabled", async () => {
    const readOnly = picker({ readOnly: true })
    await userEvent.click(readOnly.year("2024-01-01"))
    expect(readOnly.heard).toEqual([])
    expect(readOnly.grid.getAttribute("aria-readonly")).toBe("true")
    expect(readOnly.group.hasAttribute("data-readonly")).toBe(true)
    const disabled = picker({ disabled: true })
    disabled.year("2024-01-01").click()
    expect(disabled.heard).toEqual([])
    expect(disabled.group.hasAttribute("data-disabled")).toBe(true)
    expect(find(disabled.root, "next").hasAttribute("disabled")).toBe(true)
  })

  it("chooses a range by two presses, in either order, and shows it as the pointer goes", async () => {
    const { year, made, heard, grid } = picker({ mode: "range" })
    expect(grid.getAttribute("aria-multiselectable")).toBe("true")
    await userEvent.click(year("2027-01-01"))
    expect(made.value.peek()).toBe(null)
    await userEvent.hover(year("2023-01-01"))
    expect(year("2025-01-01").hasAttribute("data-selected")).toBe(true)
    expect(year("2023-01-01").hasAttribute("data-range-start")).toBe(true)
    expect(year("2027-01-01").hasAttribute("data-range-end")).toBe(true)
    await userEvent.click(year("2023-01-01"))
    expect(made.value.peek()).toEqual({ start: "2023-01-01", end: "2027-01-01" })
    expect(heard).toEqual([[{ start: "2023-01-01", end: "2027-01-01" }, "year-press"]])
    expect(year("2024-01-01").parentElement!.getAttribute("aria-selected")).toBe("true")
    await userEvent.click(year("2029-01-01"))
    await press("{ArrowRight}")
    expect(year("2030-01-01").hasAttribute("data-range-end")).toBe(true)
    await press("{Escape}")
    expect(year("2030-01-01").hasAttribute("data-selected")).toBe(false)
    expect(made.value.peek()).toEqual({ start: "2023-01-01", end: "2027-01-01" })
  })

  it("is submitted by its hidden input, and a form's reset puts its first value back", async () => {
    const root = mount(`<form id="form"></form>`)
    const form = find<HTMLFormElement>(root, "form")
    const single = picker({ name: "year", defaultValue: "2024-01-01" })
    form.append(single.group)
    expect(single.group.querySelector("input")!.type).toBe("hidden")
    expect(new FormData(form).getAll("year")).toEqual(["2024-01-01"])
    await userEvent.click(single.year("2027-01-01"))
    expect(new FormData(form).getAll("year")).toEqual(["2027-01-01"])
    form.reset()
    expect(single.made.value.peek()).toBe("2024-01-01")
    expect(single.heard.at(-1)).toEqual(["2024-01-01", "form-reset"])
    await userEvent.click(single.year("2024-01-01"))
    expect(new FormData(form).getAll("year")).toEqual([""])
    const range = picker({
      name: "span",
      mode: "range",
      defaultValue: { start: "2021-01-01", end: "2023-01-01" },
    })
    form.append(range.group)
    expect(new FormData(form).getAll("span")).toEqual(["2021-01-01", "2023-01-01"])
    // Its hidden inputs are never required: a form could not show their message.
    expect([...form.querySelectorAll("input")].some((each) => each.required)).toBe(false)
    // A form it is not inside, by its id.
    const elsewhere = picker({ name: "away", form: "far", defaultValue: "2020-01-01" })
    expect(elsewhere.group.querySelector("input")!.getAttribute("form")).toBe("far")
  })

  it("is disabled by a fieldset that is", async () => {
    const { group, year, heard } = picker({}, undefined, undefined, [
      "<fieldset disabled>",
      "</fieldset>",
    ])
    await new Promise((done) => setTimeout(done))
    expect(group.hasAttribute("data-disabled")).toBe(true)
    year("2024-01-01").click()
    expect(heard).toEqual([])
  })

  it("is a field's control: named by its label, checked by it", async () => {
    const field = createField(signal({ id: "f", name: "born" }))
    const holder = mount(`<div id="field"><label>Year of birth</label></div>`)
    onTestFinished(bind(find(holder, "field"), field.root))
    const label = holder.querySelector("label")!
    onTestFinished(bind(label, field.label))
    const { group, year, made } = picker({ required: true }, undefined, field)
    find(holder, "field").append(group)
    // The element's own id is kept, and the label is for it.
    expect(group.id).toBe("root")
    expect(group.getAttribute("aria-labelledby")).toBe("f-label")
    expect(label.getAttribute("for")).toBe("root")
    expect(group.querySelector("input")!.name).toBe("born")
    expect(await field.validate()).toBe(false)
    expect(group.hasAttribute("data-invalid")).toBe(true)
    expect(year("2024-01-01").hasAttribute("data-invalid")).toBe(true)
    await userEvent.click(year("2024-01-01"))
    expect(made.value.peek()).toBe("2024-01-01")
    expect(await field.validate()).toBe(true)
    expect(group.hasAttribute("data-filled")).toBe(true)
    expect(group.hasAttribute("data-dirty")).toBe(true)
    await userEvent.click(label)
    expect(document.activeElement).toBe(year("2024-01-01"))
    expect(group.hasAttribute("data-focused")).toBe(true)
  })
})

describe("the page held by the caller", () => {
  it("shows the page it is given, and tells of the page asked for", async () => {
    const { props, heading, root, pages } = picker({ page: "2040-07-09" })
    expect(heading.textContent).toBe("2040 – 2051")
    await userEvent.click(find(root, "next"))
    expect(pages).toEqual(["2052-01-01"])
    expect(heading.textContent).toBe("2040 – 2051")
    props.set({ ...props.peek(), page: "2052-01-01" })
    expect(heading.textContent).toBe("2052 – 2063")
  })

  it("hears why the page changed, and may keep it", async () => {
    const reasons: string[] = []
    const { root, heading, year } = picker({
      onPageChange: (_page, details) => {
        reasons.push(details.reason)
        if (details.reason === "next") details.cancel()
      },
    })
    await userEvent.click(find(root, "next"))
    expect(heading.textContent).toBe("2020 – 2031")
    await userEvent.click(find(root, "previous"))
    expect(heading.textContent).toBe("2008 – 2019")
    year("2019-01-01").focus()
    await press("{ArrowRight}")
    expect(reasons).toEqual(["next", "previous", "keyboard"])
  })

  it("starts on its default page, and Tab then reaches a year of it", () => {
    const { heading, root } = picker({ defaultPage: "1990-06-20" })
    expect(heading.textContent).toBe("1990 – 2001")
    const stops = [...root.querySelectorAll<HTMLElement>('td button[tabindex="0"]')]
    expect(stops.map((each) => each.dataset.year)).toEqual(["1990-01-01"])
  })

  it("follows the keys into a page the caller has not shown yet, once it is shown", async () => {
    const { props, year, at, pages } = picker({ page: "2020-01-01" })
    year("2026-01-01").focus()
    await press("{PageDown}")
    expect(pages).toEqual(["2032-01-01"])
    props.set({ ...props.peek(), page: pages.at(-1)! })
    expect(at()).toBe("2038-01-01")
  })
})
