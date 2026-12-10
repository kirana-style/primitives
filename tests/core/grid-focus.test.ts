import { describe, expect, it } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import type { Direction } from "../../packages/core/src/direction.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import type { ReadonlySignal } from "../../packages/core/src/reactivity.ts"
import { createGridFocus } from "../../packages/core/src/services/grid-focus.ts"
import { find, focused, mount } from "./page.ts"

// Three rows of three, a short fourth row, and a hidden row the keys pass over. Each cell takes
// focus; the third row's middle cell holds a button.
const GRID = `
  <table id="grid" role="grid">
    <tr role="row"><th id="h1" tabindex="-1">A</th><th id="h2" tabindex="-1">B</th><th id="h3" tabindex="-1">C</th></tr>
    <tr role="row"><td id="a1" tabindex="-1">1</td><td id="a2" tabindex="-1">2</td><td id="a3" tabindex="-1">3</td></tr>
    <tr role="row" hidden><td id="x1" tabindex="-1">x</td><td id="x2" tabindex="-1">x</td><td id="x3" tabindex="-1">x</td></tr>
    <tr role="row"><td id="b1" tabindex="-1">4</td><td id="b2" tabindex="-1"><button id="inner">Go</button></td><td id="b3" tabindex="-1">6</td></tr>
    <tr role="row"><td id="c1" tabindex="-1">7</td></tr>
  </table>`

const CELLS = ["h1", "h2", "h3", "a1", "a2", "a3", "x1", "x2", "x3", "b1", "b2", "b3", "c1"]

const press = (key: string) => userEvent.keyboard(key)

function grid(
  options: {
    direction?: ReadonlySignal<Direction>
    dir?: Direction
    pageSize?: number
    page?: string
    cells?: string[]
  } = {}
) {
  const root = mount(options.page ?? GRID)
  const table = find(root, "grid")
  if (options.dir) table.setAttribute("dir", options.dir)
  const focus = createGridFocus({
    root: () => table,
    direction: options.direction,
    pageSize: () => options.pageSize,
  })
  // Registered out of order: the page's order is what the keys follow.
  for (const id of [...(options.cells ?? CELLS)].reverse()) focus.register(find(root, id))
  const moved: (string | undefined)[] = []
  // What each key did; a modifier held for the next key is no key of its own.
  const MODIFIERS = new Set(["Alt", "Control", "Meta", "Shift"])
  table.addEventListener("keydown", (event) => {
    if (!MODIFIERS.has(event.key)) moved.push(focus.move(event)?.id)
  })
  return { root, table, focus, moved }
}

describe("grid focus", () => {
  it("reads the cells by row and by column, in the page's order, past hidden rows", () => {
    const { focus } = grid()
    expect(focus.rows().map((cells) => cells.map((each) => each.id))).toEqual([
      ["h1", "h2", "h3"],
      ["a1", "a2", "a3"],
      ["b1", "b2", "b3"],
      ["c1"],
    ])
  })

  it("moves a cell along with each arrow, and stays at an edge", async () => {
    const { root, moved } = grid()
    find(root, "a1").focus()
    await press("{ArrowRight}")
    expect(focused()).toBe("a2")
    await press("{ArrowDown}")
    expect(focused()).toBe("b2")
    await press("{ArrowRight}")
    await press("{ArrowRight}")
    expect(focused()).toBe("b3")
    await press("{ArrowUp}")
    await press("{ArrowUp}")
    await press("{ArrowUp}")
    expect(focused()).toBe("h3")
    await press("{ArrowLeft}")
    expect(focused()).toBe("h2")
    // The edge is where focus stays, and the key is still the grid's.
    expect(moved).toEqual(["a2", "b2", "b3", "b3", "a3", "h3", "h3", "h2"])
  })

  it("goes down into a shorter row at its last cell, and back up in the same column", async () => {
    const { root } = grid()
    find(root, "b3").focus()
    await press("{ArrowDown}")
    expect(focused()).toBe("c1")
    await press("{ArrowUp}")
    expect(focused()).toBe("b1")
  })

  it("goes to a row's ends with Home and End, and the grid's with Ctrl", async () => {
    const { root } = grid()
    find(root, "a2").focus()
    await press("{End}")
    expect(focused()).toBe("a3")
    await press("{Home}")
    expect(focused()).toBe("a1")
    await press("{Control>}{End}{/Control}")
    expect(focused()).toBe("c1")
    await press("{Control>}{Home}{/Control}")
    expect(focused()).toBe("h1")
    await press("{Meta>}{End}{/Meta}")
    expect(focused()).toBe("c1")
  })

  it("moves by pages with Page Up and Page Down, held to the first and last rows", async () => {
    const { root } = grid({ pageSize: 2 })
    find(root, "h2").focus()
    await press("{PageDown}")
    expect(focused()).toBe("b2")
    await press("{PageDown}")
    expect(focused()).toBe("c1")
    await press("{PageUp}")
    expect(focused()).toBe("a1")
    await press("{PageUp}")
    expect(focused()).toBe("h1")
  })

  it("moves by ten rows when no page is given", async () => {
    const { root } = grid()
    find(root, "h2").focus()
    await press("{PageDown}")
    expect(focused()).toBe("c1")
  })

  it("turns left and right where the text runs right to left", async () => {
    const { root } = grid({ dir: "rtl" })
    find(root, "a2").focus()
    await press("{ArrowRight}")
    expect(focused()).toBe("a1")
    await press("{ArrowLeft}")
    await press("{ArrowLeft}")
    expect(focused()).toBe("a3")
  })

  it("turns them as a direction provider says, where the page cannot be asked", async () => {
    const { root } = grid({ direction: signal<Direction>("rtl") })
    find(root, "a2").focus()
    await press("{ArrowLeft}")
    expect(focused()).toBe("a3")
  })

  it("leaves a key pressed in a control a cell holds to the control", async () => {
    const { root, moved } = grid()
    find(root, "inner").focus()
    await press("{ArrowRight}")
    expect(focused()).toBe("inner")
    expect(moved).toEqual([undefined])
  })

  it("answers no other key, nor an arrow with Alt or Ctrl", async () => {
    const { root, moved } = grid()
    find(root, "a1").focus()
    await press("a")
    await press("{Alt>}{ArrowRight}{/Alt}")
    await press("{Control>}{ArrowDown}{/Control}")
    expect(focused()).toBe("a1")
    expect(moved).toEqual([undefined, undefined, undefined])
  })

  it("finds the cell an element is in, and not a cell of a grid inside one of its own", () => {
    const { root, focus } = grid({
      page: `
        <table id="grid" role="grid">
          <tr role="row">
            <td id="outer" tabindex="-1">
              <span id="text">Outer</span>
              <table role="grid" id="inside"><tr role="row"><td id="nested" tabindex="-1"><b id="deep">In</b></td></tr></table>
            </td>
          </tr>
        </table>`,
      cells: ["outer"],
    })
    expect(focus.cellOf(find(root, "text"))?.id).toBe("outer")
    expect(focus.cellOf(find(root, "deep"))).toBe(undefined)
    expect(focus.cellOf(find(root, "grid"))).toBe(undefined)
    expect(focus.rows().map((cells) => cells.map((each) => each.id))).toEqual([["outer"]])
  })

  it("forgets a cell that was taken off the set", async () => {
    const { root, focus } = grid({ cells: ["a1", "a2", "a3"] })
    const leave = focus.register(find(root, "b1"))
    expect(focus.rows().length).toBe(2)
    leave()
    expect(focus.rows().length).toBe(1)
    find(root, "a1").focus()
    await press("{ArrowDown}")
    expect(focused()).toBe("a1")
  })
})
