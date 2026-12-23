import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import type { ComboboxProps } from "../../packages/core/src/combobox.ts"
import { createCommand } from "../../packages/core/src/command.ts"
import type { CommandProps } from "../../packages/core/src/command.ts"
import { createListbox } from "../../packages/core/src/listbox.ts"
import type { ListboxProps } from "../../packages/core/src/listbox.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createSelect } from "../../packages/core/src/select.ts"
import type { SelectProps } from "../../packages/core/src/select.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { find, mount } from "./page.ts"

const COUNT = 10_000
// What a caller's filter leaves of them.
const LEFT = 1_111
const SEEN = 12
const name = (index: number) => `Row ${index}`

/** A collection of `count` rows. */
const rowsOf = (count: number): ListCollection => ({
  count,
  label: name,
  indexOf: (value) => (typeof value === "number" && value < count ? value : -1),
  scrollToIndex: () => {},
})

/**
 * The first `SEEN` rows, drawn once and kept: a virtualizer at the top of a list keeps the rows
 * it has drawn, at the places they had, when its caller gives a list of fewer.
 */
function kept(host: HTMLElement, draw: (index: number, element: HTMLElement) => () => void) {
  const rows: HTMLElement[] = []
  const undo: (() => void)[] = []
  for (let index = 0; index < SEEN; index++) {
    const element = document.createElement("div")
    element.textContent = name(index)
    host.append(element)
    rows.push(element)
    undo.push(draw(index, element))
  }
  onTestFinished(() => {
    for (const each of undo) each()
  })
  return rows
}

/** What a row says of its place: among how many, and which. */
const placeOf = (row: HTMLElement) => [
  row.getAttribute("aria-setsize"),
  row.getAttribute("aria-posinset"),
]

const settled = () => new Promise((resolve) => setTimeout(resolve, 10))

/**
 * A list given ten thousand rows, then fewer, then none, then ten thousand again, while the same
 * rows stay in the page: each says its place among the rows it is in now. `fewer` gives the
 * smaller collection as the list's caller does.
 */
async function followsItsCollection(
  rows: HTMLElement[],
  give: (next: ListCollection | undefined) => void,
  fewer: () => Promise<void> = async () => give(rowsOf(LEFT))
) {
  expect(placeOf(rows[3]!)).toEqual([String(COUNT), "4"])
  await fewer()
  await settled()
  // The same rows, at the same places, among fewer.
  expect(placeOf(rows[3]!)).toEqual([String(LEFT), "4"])
  expect(placeOf(rows[0]!)).toEqual([String(LEFT), "1"])
  expect(placeOf(rows[SEEN - 1]!)).toEqual([String(LEFT), String(SEEN)])
  // Given none, the rows in the page are all there are: none says a place.
  give(undefined)
  await settled()
  expect(placeOf(rows[3]!)).toEqual([null, null])
  give(rowsOf(COUNT))
  await settled()
  expect(placeOf(rows[3]!)).toEqual([String(COUNT), "4"])
}

describe("a virtualized row's place follows the collection it is in", () => {
  it("in a combobox its caller filters as one types", async () => {
    const root = mount(`<input id="input" /><div id="list"></div>`)
    const input = find<HTMLInputElement>(root, "input")
    const host = find(root, "list")
    const props = signal<ComboboxProps<number>>({
      id: "c",
      virtualized: rowsOf(COUNT),
      // The caller's filter, a moment after the text: the first rows stay where they were.
      onInputValueChange: (text) =>
        queueMicrotask(() =>
          props.set({ ...props.peek(), virtualized: rowsOf(text === "" ? COUNT : LEFT) })
        ),
    })
    const made = createCombobox(props)
    onTestFinished(made.mount())
    onTestFinished(bind(input, made.input))
    onTestFinished(bind(host, made.popup))
    const rows = kept(host, (index, element) =>
      bind(
        element,
        made.item(index, () => ({ id: `c-${index}`, index }))
      )
    )
    await followsItsCollection(
      rows,
      (virtualized) => props.set({ ...props.peek(), virtualized }),
      async () => {
        input.focus()
        await userEvent.keyboard("1")
        await settled()
        expect(made.open.peek()).toBe(true)
      }
    )
  })

  it("in a select", async () => {
    const root = mount(`<button id="trigger">Pick</button><div id="list" tabindex="-1"></div>`)
    const host = find(root, "list")
    const props = signal<SelectProps<number>>({ id: "s", virtualized: rowsOf(COUNT) })
    const made = createSelect(props)
    onTestFinished(made.mount())
    onTestFinished(bind(find(root, "trigger"), made.trigger))
    const rows = kept(host, (index, element) =>
      bind(
        element,
        made.item(index, () => ({ index }))
      )
    )
    onTestFinished(bind(host, made.popup))
    find(root, "trigger").click()
    await settled()
    expect(made.open.peek()).toBe(true)
    await followsItsCollection(rows, (virtualized) => props.set({ ...props.peek(), virtualized }))
  })

  it("in a listbox", async () => {
    const root = mount(`<div id="list"></div>`)
    const host = find(root, "list")
    const props = signal<ListboxProps<number>>({ id: "l", virtualized: rowsOf(COUNT) })
    const made = createListbox(props)
    const rows = kept(host, (index, element) =>
      bind(
        element,
        made.item(index, () => ({ index }))
      )
    )
    onTestFinished(bind(host, made.root))
    await followsItsCollection(rows, (virtualized) => props.set({ ...props.peek(), virtualized }))
  })

  it("in a command", async () => {
    const root = mount(`<input id="input" /><div id="list"></div>`)
    const host = find(root, "list")
    const props = signal<CommandProps>({ id: "m", virtualized: rowsOf(COUNT) })
    const made = createCommand(props)
    onTestFinished(bind(find(root, "input"), made.input))
    onTestFinished(bind(host, made.list))
    const rows = kept(host, (index, element) =>
      bind(
        element,
        made.item(undefined, () => ({ id: `m-${index}`, index }))
      )
    )
    await followsItsCollection(rows, (virtualized) => props.set({ ...props.peek(), virtualized }))
  })
})
