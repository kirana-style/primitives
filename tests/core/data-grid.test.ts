import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createDataGrid } from "../../packages/core/src/data-grid.ts"
import type {
  DataGridProps,
  DataGridRowOptions,
  DataGridSort,
} from "../../packages/core/src/data-grid.ts"
import { dataGridVocabulary } from "../../packages/core/src/data-grid.vocabulary.ts"
import type { Direction } from "../../packages/core/src/direction.ts"
import { forElement } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { faults, known, recorder } from "../../packages/core/src/testing.ts"
import { focused, mount } from "./page.ts"

// A header row (the select-all box, two sortable columns and one that is not) and four rows of
// files; the third is disabled. Each row has a cell with its own box; Beta's last cell holds two
// buttons, Delta's a text field.
const ROWS = ["alpha", "beta", "gamma", "delta"]
const PAGE = `
  <button id="before">Before</button>
  <table id="grid" aria-label="Files">
    <thead id="head">
      <tr id="head-row">
        <th id="h-pick"><button id="all">All</button></th>
        <th id="h-name">Name</th>
        <th id="h-size">Size</th>
        <th id="h-kind">Kind</th>
      </tr>
    </thead>
    <tbody id="body">
      ${ROWS.map(
        (row) => `
      <tr id="${row}">
        <td id="${row}-pick"><button id="${row}-box">Pick</button></td>
        <td id="${row}-name">${row[0]!.toUpperCase()}${row.slice(1)}</td>
        <td id="${row}-size">${row.length} KB</td>
        <td id="${row}-kind">${
          row === "beta"
            ? `<button id="beta-open">Open</button><button id="beta-share">Share</button>`
            : row === "delta"
              ? `<input id="delta-note" aria-label="Note" />`
              : "File"
        }</td>
      </tr>`
      ).join("")}
    </tbody>
  </table>
  <button id="after">After</button>`

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const press = (key: string) => userEvent.keyboard(key)

function grid(
  given: Partial<DataGridProps<string>> = {},
  options: { direction?: ReturnType<typeof signal<Direction>>; dir?: Direction } = {}
) {
  const root = mount(PAGE)
  // The page's elements by the ids they had before any part was bound: the root takes its own.
  const elements = new Map(
    [...root.querySelectorAll<HTMLElement>("[id]")].map((each) => [each.id, each])
  )
  const get = (id: string) => {
    const element = elements.get(id)
    if (!element) throw new Error(`no #${id} in the page`)
    return element
  }
  if (options.dir) get("grid").setAttribute("dir", options.dir)
  const selected = recorder<string[]>()
  const sorted = recorder<DataGridSort>()
  const props = signal<DataGridProps<string>>({
    id: "g",
    onSelectedChange: selected.listen,
    onSortChange: sorted.listen,
    ...given,
  })
  const made = createDataGrid(props, { direction: options.direction })
  const stops: (() => void)[] = []
  const on = (id: string, part: Parameters<typeof bind>[1]) => stops.push(bind(get(id), part))
  on("grid", made.root)
  on("head", made.header)
  on("body", made.body)
  on("head-row", made.row().root)
  on("h-pick", made.columnHeader())
  on("all", made.selectAll)
  on(
    "h-name",
    made.columnHeader(() => ({ column: "name", sortable: true }))
  )
  on(
    "h-size",
    made.columnHeader(() => ({ column: "size", sortable: true }))
  )
  on(
    "h-kind",
    made.columnHeader(() => ({ column: "kind" }))
  )
  // Each row's options, which a test may change while it is in the page.
  const extra = signal<Record<string, DataGridRowOptions>>({})
  for (const value of ROWS) {
    const row = made.row(value, () => ({ disabled: value === "gamma", ...extra.get()[value] }))
    on(value, row.root)
    on(`${value}-box`, row.checkbox)
    for (const cell of ["pick", "name", "size", "kind"]) on(`${value}-${cell}`, made.cell())
  }
  stops.push(made.mount())
  onTestFinished(() => {
    for (const stop of stops.reverse()) stop()
  })
  return { root, made, props, selected, sorted, extra, get }
}

const attribute = (element: Element, name: string) => element.getAttribute(name)
/** A press with keys held, as the pointer's click carries them. */
const click = (element: HTMLElement, modifiers: MouseEventInit = {}) =>
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, ...modifiers })
  )
const chosen = (root: HTMLElement) =>
  [...root.querySelectorAll('[aria-selected="true"]')].map((each) => each.id)

describe("a data grid", () => {
  it("is a grid of rows and cells, and is itself the stop for Tab until a cell has been", async () => {
    const { root, get } = grid({ selectionMode: "multiple", defaultSelectedValue: ["beta"] })
    await tick()
    expect(attribute(get("grid"), "role")).toBe("grid")
    expect(attribute(get("grid"), "tabindex")).toBe("0")
    expect(attribute(get("grid"), "aria-multiselectable")).toBe("true")
    expect(attribute(get("head"), "role")).toBe("rowgroup")
    expect(attribute(get("body"), "role")).toBe("rowgroup")
    expect(attribute(get("head-row"), "role")).toBe("row")
    // A header's row is never chosen, and says nothing of it.
    expect(attribute(get("head-row"), "aria-selected")).toBe(null)
    expect(attribute(get("h-name"), "role")).toBe("columnheader")
    expect(attribute(get("alpha-name"), "role")).toBe("gridcell")
    for (const id of ["h-pick", "h-name", "alpha-pick", "alpha-name", "delta-kind"])
      expect(attribute(get(id), "tabindex")).toBe("-1")
    expect(attribute(get("alpha"), "aria-selected")).toBe("false")
    expect(attribute(get("beta"), "aria-selected")).toBe("true")
    expect(attribute(get("beta"), "data-selected")).toBe("")
    expect(attribute(get("gamma"), "aria-disabled")).toBe("true")
    expect(attribute(get("gamma"), "data-disabled")).toBe("")
    expect(chosen(root)).toEqual(["beta"])
    expect(faults(root, known(dataGridVocabulary))).toEqual([])
  })

  it("says nothing of choosing where rows are not chosen", async () => {
    const { get } = grid()
    await tick()
    expect(attribute(get("grid"), "aria-multiselectable")).toBe(null)
    expect(attribute(get("alpha"), "aria-selected")).toBe(null)
    expect(attribute(get("alpha-box"), "aria-disabled")).toBe("true")
    expect(attribute(get("all"), "aria-disabled")).toBe("true")
  })

  it("takes Tab to its first cell, and that cell is the stop from then on", async () => {
    const { get } = grid()
    get("before").focus()
    await press("{Tab}")
    expect(focused()).toBe("h-pick")
    await tick()
    expect(attribute(get("h-pick"), "tabindex")).toBe("0")
    expect(attribute(get("h-pick"), "data-highlighted")).toBe("")
    expect(attribute(get("grid"), "tabindex")).toBe("-1")
  })

  it("moves by row and by column, by the cells in the page", async () => {
    const { get } = grid()
    get("alpha-name").focus()
    await press("{ArrowDown}")
    expect(focused()).toBe("beta-name")
    await press("{ArrowRight}")
    expect(focused()).toBe("beta-size")
    await press("{End}")
    expect(focused()).toBe("beta-kind")
    await press("{Control>}{Home}{/Control}")
    expect(focused()).toBe("h-pick")
    await press("{Control>}{End}{/Control}")
    expect(focused()).toBe("delta-kind")
    await press("{PageUp}")
    expect(focused()).toBe("h-kind")
    await tick()
    expect(attribute(get("h-kind"), "data-highlighted")).toBe("")
    expect(attribute(get("delta-kind"), "data-highlighted")).toBe(null)
    expect(attribute(get("delta-kind"), "tabindex")).toBe("-1")
  })

  it("reaches a disabled row's cells, so its data is read", async () => {
    const { get } = grid({ selectionMode: "multiple" })
    get("beta-name").focus()
    await press("{ArrowDown}")
    expect(focused()).toBe("gamma-name")
  })

  it("turns left and right with the reading direction", async () => {
    const { get } = grid({}, { dir: "rtl" })
    get("alpha-size").focus()
    await press("{ArrowLeft}")
    expect(focused()).toBe("alpha-kind")
    const provided = grid({}, { direction: signal<Direction>("rtl") })
    provided.get("alpha-size").focus()
    await press("{ArrowRight}")
    expect(focused()).toBe("alpha-name")
  })

  it("lets Tab leave past the controls its cells hold, either way, and comes back to its stop", async () => {
    const { get } = grid()
    get("alpha-size").focus()
    await press("{Tab}")
    expect(focused()).toBe("after")
    await press("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("alpha-size")
    await press("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("before")
    await press("{Tab}")
    expect(focused()).toBe("alpha-size")
    await tick()
    expect(attribute(get("alpha-size"), "tabindex")).toBe("0")
  })

  it("gives Enter and F2 the controls a cell holds, and Escape or F2 takes focus back", async () => {
    const { get } = grid()
    get("beta-kind").focus()
    await press("{Enter}")
    expect(focused()).toBe("beta-open")
    // In a control, the arrows and Tab are the page's: Tab goes on to the next control.
    await press("{ArrowRight}")
    expect(focused()).toBe("beta-open")
    await press("{Tab}")
    expect(focused()).toBe("beta-share")
    await press("{Escape}")
    expect(focused()).toBe("beta-kind")
    await press("{F2}")
    expect(focused()).toBe("beta-open")
    await press("{F2}")
    expect(focused()).toBe("beta-kind")
    await press("{ArrowDown}")
    await press("{ArrowDown}")
    expect(focused()).toBe("delta-kind")
    await press("{Enter}")
    expect(focused()).toBe("delta-note")
    await press("ab")
    expect((get("delta-note") as HTMLInputElement).value).toBe("ab")
    await press("{ArrowLeft}")
    expect(focused()).toBe("delta-note")
    await press("{Escape}")
    expect(focused()).toBe("delta-kind")
    // A cell with nothing to give focus to keeps it.
    get("alpha-name").focus()
    await press("{Enter}")
    expect(focused()).toBe("alpha-name")
  })

  it("keeps the Escape it takes from what is around it", async () => {
    const { get } = grid()
    let heard: boolean | undefined
    const listen = (event: KeyboardEvent) => void (heard = event.defaultPrevented)
    document.addEventListener("keydown", listen)
    onTestFinished(() => document.removeEventListener("keydown", listen))
    get("beta-open").focus()
    await press("{Escape}")
    expect(focused()).toBe("beta-kind")
    expect(heard).toBe(true)
    // On a cell, Escape is not the grid's.
    await press("{Escape}")
    expect(heard).toBe(false)
  })

  it("takes a control a press gave focus to as the stop's, and Tab from outside to its stop", async () => {
    const { get } = grid()
    await userEvent.click(get("delta-note"))
    expect(focused()).toBe("delta-note")
    await tick()
    expect(attribute(get("delta-kind"), "tabindex")).toBe("0")
    expect(attribute(get("delta-kind"), "data-highlighted")).toBe("")
    // So is a control a script gives focus to.
    get("beta-share").focus()
    expect(focused()).toBe("beta-share")
    await tick()
    expect(attribute(get("beta-kind"), "tabindex")).toBe("0")
    get("after").focus()
    // Shift+Tab from after lands on the last control the grid holds: it goes on to the stop.
    await press("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("beta-kind")
  })

  it("chooses a row by a press, adds with Ctrl or ⌘, and a range with Shift", async () => {
    const { root, get, selected } = grid({ selectionMode: "multiple" })
    await userEvent.click(get("alpha-name"))
    expect(chosen(root)).toEqual(["alpha"])
    expect(focused()).toBe("alpha-name")
    click(get("delta-size"), { shiftKey: true })
    // Past the disabled row.
    expect(chosen(root)).toEqual(["alpha", "beta", "delta"])
    click(get("beta-name"), { ctrlKey: true })
    expect(chosen(root)).toEqual(["alpha", "delta"])
    click(get("beta-size"), { metaKey: true })
    expect(chosen(root)).toEqual(["alpha", "beta", "delta"])
    await userEvent.click(get("delta-name"))
    expect(chosen(root)).toEqual(["delta"])
    expect(selected.said()).toEqual([
      "alpha row-press",
      "alpha,beta,delta row-press",
      "alpha,delta row-press",
      "alpha,delta,beta row-press",
      "delta row-press",
    ])
    expect(selected.calls[0]!.source).toBe("mouse")
  })

  it("chooses nothing by a press on a control of a cell, on a disabled row or on a header", async () => {
    const { root, get } = grid({ selectionMode: "multiple" })
    await userEvent.click(get("beta-open"))
    await userEvent.click(get("delta-note"))
    get("gamma-name").click()
    await userEvent.click(get("h-kind"))
    expect(chosen(root)).toEqual([])
  })

  it("chooses one row at a time where it is single, and takes it away with Ctrl", async () => {
    const { root, get } = grid({ selectionMode: "single" })
    await userEvent.click(get("alpha-name"))
    click(get("beta-name"), { shiftKey: true })
    expect(chosen(root)).toEqual(["beta"])
    await userEvent.click(get("beta-name"))
    expect(chosen(root)).toEqual(["beta"])
    click(get("beta-name"), { ctrlKey: true })
    expect(chosen(root)).toEqual([])
  })

  it("chooses with Space, a range with Shift and the arrows, and every row with Ctrl+A", async () => {
    const { root, get, selected } = grid({ selectionMode: "multiple" })
    get("alpha-name").focus()
    await press(" ")
    expect(chosen(root)).toEqual(["alpha"])
    await press(" ")
    expect(chosen(root)).toEqual([])
    await press("{Shift>}{ArrowDown}{/Shift}")
    expect(focused()).toBe("beta-name")
    expect(chosen(root)).toEqual(["alpha", "beta"])
    await press("{ArrowDown}")
    await press("{ArrowDown}")
    expect(focused()).toBe("delta-name")
    await press("{Shift>} {/Shift}")
    expect(chosen(root)).toEqual(["alpha", "beta", "delta"])
    await press("{Control>}a{/Control}")
    expect(chosen(root)).toEqual(["alpha", "beta", "delta"])
    await press("{ArrowUp}")
    await press(" ")
    // A disabled row is passed over.
    expect(chosen(root)).toEqual(["alpha", "beta", "delta"])
    expect(selected.calls.at(-1)?.source).toBe("keyboard")
    expect(selected.calls.at(-1)?.reason).toBe("keyboard")
  })

  it("toggles one row with Space where it is single", async () => {
    const { root, get } = grid({ selectionMode: "single", defaultSelectedValue: ["alpha"] })
    get("beta-size").focus()
    await press(" ")
    expect(chosen(root)).toEqual(["beta"])
    await press(" ")
    expect(chosen(root)).toEqual([])
  })

  it("says by its select-all box whether none, some or every row is chosen, and flips them", async () => {
    const { root, get, selected } = grid({
      selectionMode: "multiple",
      defaultSelectedValue: ["gamma"],
    })
    await tick()
    const all = get("all")
    // The disabled row's own choice is not one the box can take away.
    expect(attribute(all, "aria-checked")).toBe("false")
    expect(attribute(all, "data-unchecked")).toBe("")
    expect(attribute(all, "role")).toBe("checkbox")
    expect(attribute(all, "type")).toBe("button")
    expect(attribute(all, "aria-label")).toBe("Select all")
    await userEvent.click(get("beta-box"))
    await tick()
    expect(attribute(all, "aria-checked")).toBe("mixed")
    expect(attribute(all, "data-indeterminate")).toBe("")
    expect(attribute(all, "data-checked")).toBe(null)
    expect(attribute(all, "data-unchecked")).toBe(null)
    await userEvent.click(all)
    await tick()
    expect(chosen(root)).toEqual(["alpha", "beta", "gamma", "delta"])
    expect(attribute(all, "aria-checked")).toBe("true")
    expect(attribute(all, "data-checked")).toBe("")
    await userEvent.click(all)
    await tick()
    expect(chosen(root)).toEqual(["gamma"])
    expect(selected.said()).toEqual([
      "gamma,beta checkbox-press",
      "gamma,beta,alpha,delta select-all-press",
      "gamma select-all-press",
    ])
  })

  it("chooses a row by its own box, whatever keys are held", async () => {
    const { root, get } = grid({ selectionMode: "multiple" })
    await userEvent.click(get("alpha-box"))
    await userEvent.click(get("delta-box"))
    expect(chosen(root)).toEqual(["alpha", "delta"])
    await tick()
    expect(attribute(get("alpha-box"), "aria-checked")).toBe("true")
    expect(attribute(get("alpha-box"), "data-checked")).toBe("")
    expect(attribute(get("beta-box"), "data-unchecked")).toBe("")
    expect(attribute(get("alpha-box"), "aria-label")).toBe("Select row")
    expect(attribute(get("gamma-box"), "aria-disabled")).toBe("true")
    // Pressed all the same: the runner would wait for a box that says it is disabled.
    get("gamma-box").click()
    await userEvent.click(get("alpha-box"))
    expect(chosen(root)).toEqual(["delta"])
  })

  it("is named in the page's words by labels, and a box's own aria-label wins", () => {
    const { get, made, props } = grid({
      selectionMode: "multiple",
      labels: { selectRow: (row) => `Choisir ${row}` },
    })
    expect(attribute(get("alpha-box"), "aria-label")).toBe("Choisir alpha")
    expect(attribute(get("beta-box"), "aria-label")).toBe("Choisir beta")
    // A word that is not given stays the default.
    expect(attribute(get("all"), "aria-label")).toBe("Select all")
    props.set({ ...props.peek(), labels: { selectAll: "Tout choisir" } })
    expect(attribute(get("all"), "aria-label")).toBe("Tout choisir")
    expect(attribute(get("alpha-box"), "aria-label")).toBe("Select row")
    const own = mount(`<button aria-label="Ma ligne"></button>`).querySelector("button")!
    onTestFinished(bind(own, made.row("alpha").checkbox))
    expect(own.getAttribute("aria-label")).toBe("Ma ligne")
    // A framework lays each part's props over its caller's the same way.
    for (const part of [made.selectAll, made.row("alpha").checkbox]) {
      const placed = forElement(part.props.peek(), { "aria-label": "Ma ligne" }, "button")
      expect(placed["aria-label"]).toBeUndefined()
    }
  })

  it("asks for a sort when a sortable header is pressed, and says the sort", async () => {
    const { get, sorted } = grid()
    await tick()
    expect(attribute(get("h-name"), "data-sortable")).toBe("")
    expect(attribute(get("h-kind"), "data-sortable")).toBe(null)
    expect(attribute(get("h-name"), "aria-sort")).toBe(null)
    await userEvent.click(get("h-name"))
    await tick()
    expect(attribute(get("h-name"), "aria-sort")).toBe("ascending")
    expect(attribute(get("h-name"), "data-sort-direction")).toBe("ascending")
    await userEvent.click(get("h-name"))
    await tick()
    expect(attribute(get("h-name"), "aria-sort")).toBe("descending")
    await userEvent.click(get("h-size"))
    await tick()
    // One header says the sort at a time.
    expect(attribute(get("h-name"), "aria-sort")).toBe(null)
    expect(attribute(get("h-size"), "aria-sort")).toBe("ascending")
    await userEvent.click(get("h-kind"))
    expect(focused()).toBe("h-kind")
    await press("{ArrowLeft}")
    await press("{Enter}")
    await press(" ")
    expect(
      sorted.calls.map((each) => `${each.value.column} ${each.value.direction} ${each.reason}`)
    ).toEqual([
      "name ascending column-press",
      "name descending column-press",
      "size ascending column-press",
      "size descending keyboard",
      "size ascending keyboard",
    ])
  })

  it("keeps the sort its caller holds, and one it refuses", async () => {
    const { get, props, sorted } = grid({ sort: { column: "size", direction: "descending" } })
    await tick()
    expect(attribute(get("h-size"), "aria-sort")).toBe("descending")
    await userEvent.click(get("h-size"))
    await tick()
    expect(sorted.calls.at(-1)?.value).toEqual({ column: "size", direction: "ascending" })
    expect(attribute(get("h-size"), "aria-sort")).toBe("descending")
    props.set({ ...props.peek(), sort: null })
    await tick()
    expect(attribute(get("h-size"), "aria-sort")).toBe(null)
    const own = grid()
    own.sorted.refuse()
    await userEvent.click(own.get("h-name"))
    await tick()
    expect(attribute(own.get("h-name"), "aria-sort")).toBe(null)
  })

  it("is the stop again once the cell that was leaves the page", async () => {
    const { get } = grid()
    get("delta-name").focus()
    await tick()
    expect(attribute(get("grid"), "tabindex")).toBe("-1")
    get("delta").remove()
    await tick()
    expect(attribute(get("grid"), "tabindex")).toBe("0")
    get("before").focus()
    await press("{Tab}")
    expect(focused()).toBe("h-pick")
  })

  it("keeps a grid drawn inside one of its cells to itself", async () => {
    const { get } = grid()
    const inner = createDataGrid(signal({ id: "inner" }))
    const table = document.createElement("table")
    table.innerHTML = `<tr><td>One</td><td>Two</td></tr>`
    get("alpha-kind").replaceChildren(table)
    const [first, second] = table.querySelectorAll("td")
    const stops = [
      bind(table, inner.root),
      bind(table.querySelector("tr")!, inner.row().root),
      bind(first!, inner.cell()),
      bind(second!, inner.cell()),
    ]
    onTestFinished(() => stops.forEach((stop) => stop()))
    get("alpha-kind").focus()
    await press("{Enter}")
    // The grid inside is its control: its own stop, then its first cell.
    expect(document.activeElement).toBe(first)
    await press("{ArrowRight}")
    expect(document.activeElement).toBe(second)
    await press("{ArrowDown}")
    expect(document.activeElement).toBe(second)
    await press("{Escape}")
    expect(focused()).toBe("alpha-kind")
  })

  it("writes what a server sends with no page: the grid as the stop, and no cell", () => {
    const made = createDataGrid(
      signal<DataGridProps<string>>({
        id: "s",
        selectionMode: "multiple",
        defaultSelectedValue: ["a"],
        defaultSort: { column: "name", direction: "ascending" },
      })
    )
    expect(made.root.props.peek().tabindex).toBe("0")
    expect(made.cell().props.peek().tabindex).toBe("-1")
    expect(made.row("a").root.props.peek()["aria-selected"]).toBe("true")
    expect(made.row("b").root.props.peek()["aria-selected"]).toBe("false")
    // The rows are not counted before there is a page: some are chosen.
    expect(made.selectAll.props.peek()["aria-checked"]).toBe("mixed")
    const header = made.columnHeader(() => ({ column: "name", sortable: true }))
    expect(header.props.peek()["aria-sort"]).toBe("ascending")
  })
})
