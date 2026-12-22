import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { createAutocomplete } from "../../packages/core/src/autocomplete.ts"
import type { AutocompleteProps } from "../../packages/core/src/autocomplete.ts"
import { bind } from "../../packages/core/src/bind.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import type { Combobox, ComboboxProps } from "../../packages/core/src/combobox.ts"
import { createCommand } from "../../packages/core/src/command.ts"
import type { CommandProps } from "../../packages/core/src/command.ts"
import { createListbox } from "../../packages/core/src/listbox.ts"
import type { ListboxProps } from "../../packages/core/src/listbox.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createSelect } from "../../packages/core/src/select.ts"
import type { SelectProps } from "../../packages/core/src/select.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { find, focused, mount } from "./page.ts"

const COUNT = 10_000
const SEEN = 12
const name = (index: number) => `Row ${index}`

/**
 * A window of rows as a virtualizer keeps one: `SEEN` rows in the page from `start`, drawn a
 * moment after it is asked to move, as a framework draws.
 */
function windowed(draw: (index: number, element: HTMLElement) => () => void, host: HTMLElement) {
  let start = 0
  let undo: (() => void)[] = []
  const paint = () => {
    for (const each of undo) each()
    undo = []
    for (const each of host.querySelectorAll("div")) each.remove()
    for (let index = start; index < Math.min(COUNT, start + SEEN); index++) {
      const element = document.createElement("div")
      element.id = `r${index}`
      element.textContent = name(index)
      host.append(element)
      undo.push(draw(index, element))
    }
  }
  paint()
  onTestFinished(() => {
    for (const each of undo) each()
  })
  return {
    drawn: () => host.querySelectorAll("div").length,
    scrollToIndex(index: number) {
      if (index >= start && index < start + SEEN) return
      start = Math.max(0, Math.min(COUNT - SEEN, index - 2))
      queueMicrotask(paint)
    },
  }
}

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 10))

// What a caller filters: ten thousand items, counted from 1 as a person counts them.
const ITEMS = Array.from({ length: COUNT }, (_, at) => `Item ${at + 1}`)
const idOf = (item: string) => item.replace(" ", "-")

/**
 * A caller that filters what it gives a combobox: told the text, it makes the collection of the
 * items that hold it and gives it a moment later, as a framework draws, and its virtualizer
 * draws a window of them, moved back to fit when there are fewer.
 */
function filtering(
  host: HTMLElement,
  draw: (item: string, index: number, element: HTMLElement) => () => void
) {
  let items = ITEMS
  let start = 0
  let undo: (() => void)[] = []
  const paint = () => {
    for (const each of undo) each()
    undo = []
    for (const each of host.querySelectorAll("div")) each.remove()
    start = Math.max(0, Math.min(start, items.length - SEEN))
    for (let index = start; index < Math.min(items.length, start + SEEN); index++) {
      const item = items[index]!
      const element = document.createElement("div")
      element.id = idOf(item)
      element.textContent = item
      host.append(element)
      undo.push(draw(item, index, element))
    }
  }
  const collection = (): ListCollection => {
    const now = items
    return {
      count: now.length,
      label: (index) => now[index]!,
      scrollToIndex(index) {
        if (index >= start && index < start + SEEN) return
        start = Math.max(0, Math.min(now.length - SEEN, index - 2))
        queueMicrotask(paint)
      },
    }
  }
  onTestFinished(() => {
    for (const each of undo) each()
  })
  return {
    collection,
    paint,
    /** Heard as the text changes: what is left is given a moment later. */
    filter(text: string, give: (next: ListCollection) => void) {
      queueMicrotask(() => {
        items = ITEMS.filter((each) => each.includes(text))
        give(collection())
        paint()
      })
    },
  }
}

/**
 * A combobox or an autocomplete over the items a caller filters, its list drawn. `make` is
 * given the first collection, and what to call with the text as it is told.
 */
function filtered(
  make: (
    first: ListCollection,
    told: (text: string, give: (next: ListCollection) => void) => void
  ) => Combobox
) {
  const root = mount(`<input id="input" /><div id="list"></div>`)
  const input = find<HTMLInputElement>(root, "input")
  const host = find(root, "list")
  const rows = filtering(host, (item, index, element) =>
    bind(
      element,
      made.item(item, () => ({ id: idOf(item), index }))
    )
  )
  const made = make(rows.collection(), rows.filter)
  onTestFinished(made.mount())
  onTestFinished(bind(input, made.input))
  onTestFinished(bind(host, made.popup))
  rows.paint()
  /** The highlighted row: what the input names, the rows that say so, and its place. */
  const lit = () => {
    const named = input.getAttribute("aria-activedescendant")
    const marked = [...host.querySelectorAll("[data-highlighted]")].map((each) => each.id)
    return { named, marked, place: named ? find(host, named).getAttribute("aria-posinset") : null }
  }
  return { input, made, lit }
}

/** A combobox whose caller filters from `onInputValueChange`. */
const combobox = (given: Partial<ComboboxProps<string>> = {}) =>
  filtered((virtualized, told) => {
    const props = signal<ComboboxProps<string>>({
      id: "c",
      virtualized,
      onInputValueChange: (text) =>
        told(text, (next) => props.set({ ...props.peek(), virtualized: next })),
      ...given,
    })
    return createCombobox(props)
  })

const NOTHING_LIT = { named: null, marked: [], place: null }
const litOn = (item: string, place: number) => ({
  named: idOf(item),
  marked: [idOf(item)],
  place: String(place),
})

/** Arrows down `times`, the first opening the list where it is not always there. */
async function arrows(times: number) {
  for (let step = 0; step < times; step++) await press("ArrowDown")
  await settled()
}

function listbox(given: Partial<ListboxProps<number>> = {}) {
  const root = mount(`<button id="before">Before</button><div id="list"></div>`)
  const host = find(root, "list")
  const collection: ListCollection = {
    count: COUNT,
    label: name,
    disabled: (index) => index === 1,
    indexOf: (value) => value as number,
    scrollToIndex: (index) => rows.scrollToIndex(index),
  }
  const made = createListbox(
    signal<ListboxProps<number>>({ id: "list", virtualized: collection, ...given })
  )
  const rows = windowed(
    (index, element) =>
      bind(
        element,
        made.item(index, () => ({ index, disabled: index === 1 }))
      ),
    host
  )
  onTestFinished(bind(host, made.root))
  return { root, made, rows }
}

describe("a list of which only some rows are in the page", () => {
  it("draws a window of ten thousand, and says each row's place among them all", () => {
    const { root, rows } = listbox()
    expect(rows.drawn()).toBe(SEEN)
    expect(find(root, "r3").getAttribute("aria-setsize")).toBe(String(COUNT))
    expect(find(root, "r3").getAttribute("aria-posinset")).toBe("4")
  })

  it("goes to a row that is not drawn: it is brought in, and takes focus", async () => {
    const { root, made } = listbox()
    find(root, "before").focus()
    await press("Tab")
    expect(focused()).toBe("r0")
    await press("ArrowDown")
    // Past a disabled row, by its place.
    expect(focused()).toBe("r2")
    await press("End")
    await settled()
    expect(focused()).toBe(`r${COUNT - 1}`)
    expect(root.querySelector("#r0")).toBe(null)
    await press("ArrowDown")
    expect(focused()).toBe(`r${COUNT - 1}`)
    await press(" ")
    expect(made.value.peek()).toEqual([COUNT - 1])
    await press("Home")
    await settled()
    expect(focused()).toBe("r0")
  })

  it("focused again by a script, goes back to its row rather than keeping focus itself", async () => {
    const { root } = listbox()
    const list = find(root, "list")
    // As a test tool focuses: twice.
    list.focus()
    list.focus()
    expect(focused()).toBe("r0")
  })

  it("finds a row far away by typing its name", async () => {
    const { root } = listbox()
    find(root, "before").focus()
    await press("Tab")
    await userEvent.keyboard("row 77")
    await settled()
    expect(focused()).toBe("r77")
    expect(find(root, "r77").hasAttribute("data-highlighted")).toBe(true)
  })

  it("is entered at what is chosen, wherever that is", async () => {
    const { root } = listbox({ defaultValue: [5000] })
    find(root, "before").focus()
    await press("Tab")
    await settled()
    expect(focused()).toBe("r5000")
    expect(find(root, "r5000").getAttribute("aria-selected")).toBe("true")
  })

  it("moves through ten thousand rows without reading the page for them", async () => {
    const { root } = listbox()
    find(root, "before").focus()
    await press("Tab")
    const began = performance.now()
    for (let step = 0; step < 40; step++) {
      find(root, "list").dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })
      )
      await Promise.resolve()
    }
    await settled()
    expect(focused()).toBe("r41")
    // Forty steps: a list that walked every row for each would take far longer.
    expect(performance.now() - began).toBeLessThan(500)
  })
})

describe("a combobox over a collection", () => {
  it("moves its highlight by place, and the caller does the filtering", async () => {
    const root = mount(`<input id="input" /><div id="list"></div>`)
    const host = find(root, "list")
    const collection: ListCollection = {
      count: COUNT,
      label: name,
      scrollToIndex: (index) => rows.scrollToIndex(index),
    }
    const made = createCombobox(signal({ id: "c", inline: true, virtualized: collection }))
    const rows = windowed(
      (index, element) =>
        bind(
          element,
          made.item(index, () => ({ id: `c-${index}`, index }))
        ),
      host
    )
    onTestFinished(bind(find(root, "input"), made.input))
    onTestFinished(bind(host, made.popup))
    const input = find(root, "input")
    input.focus()
    await press("ArrowDown")
    expect(input.getAttribute("aria-activedescendant")).toBe("c-0")
    await press("ArrowUp")
    await press("ArrowUp")
    // Focus never leaves the input; every row drawn is shown, whatever was typed.
    await userEvent.keyboard("zz")
    await settled()
    expect(focused()).toBe("input")
    expect(root.querySelectorAll("[hidden]").length).toBe(0)
    expect(made.empty.peek()).toBe(false)
  })

  it("typing forgets the place the arrows were on: nothing is highlighted, and the next arrow goes to the first", async () => {
    const { input, made, lit } = combobox()
    input.focus()
    // The first opens the list, on nothing.
    await arrows(14)
    expect(lit()).toEqual(litOn("Item 13", 13))
    // The caller's collection is now the nineteen items that hold it. The thirteenth of them
    // is not what the arrows were on.
    await userEvent.keyboard("999")
    await settled()
    expect(lit()).toEqual(NOTHING_LIT)
    // Nothing to choose.
    await press("Enter")
    expect(made.value.peek()).toBe(null)
    await arrows(1)
    expect(lit()).toEqual(litOn("Item 999", 1))
  })

  it("asked to, typing highlights the first row the caller gives", async () => {
    const { input, made, lit } = combobox({ autoHighlight: true })
    input.focus()
    await arrows(14)
    expect(lit()).toEqual(litOn("Item 13", 13))
    await userEvent.keyboard("999")
    await settled()
    expect(lit()).toEqual(litOn("Item 999", 1))
    await arrows(1)
    expect(lit()).toEqual(litOn("Item 1999", 2))
    await press("Enter")
    expect(made.value.peek()).toBe("Item 1999")
  })

  it("in a palette, typing forgets the place too", async () => {
    const { input, lit } = combobox({ inline: true })
    input.focus()
    await arrows(20)
    expect(lit()).toEqual(litOn("Item 20", 20))
    await userEvent.keyboard("99")
    await settled()
    expect(lit()).toEqual(NOTHING_LIT)
    await arrows(1)
    expect(lit()).toEqual(litOn("Item 99", 1))
  })

  it("opened again by typing, or by an arrow, starts from the first row", async () => {
    const { input, made, lit } = combobox()
    input.focus()
    await arrows(14)
    // The list stays in the page while it is closed, its rows drawn.
    await press("Escape")
    await settled()
    expect(made.open.peek()).toBe(false)
    await userEvent.keyboard("9")
    await settled()
    expect(made.open.peek()).toBe(true)
    expect(lit()).toEqual(NOTHING_LIT)
    await arrows(1)
    expect(lit()).toEqual(litOn("Item 9", 1))
    await arrows(12)
    // Closed, the input goes back to what is chosen (nothing), and the caller to every item.
    await press("Escape")
    await settled()
    expect(input.value).toBe("")
    await arrows(1)
    expect(made.open.peek()).toBe(true)
    expect(lit()).toEqual(NOTHING_LIT)
    await arrows(1)
    expect(lit()).toEqual(litOn("Item 1", 1))
  })
})

describe("an autocomplete over a collection", () => {
  it("typing forgets the place the arrows were on: Enter keeps the text as typed", async () => {
    const { input, made, lit } = filtered((virtualized, told) => {
      const props = signal<AutocompleteProps>({
        id: "a",
        virtualized,
        onValueChange: (text) =>
          told(text, (next) => props.set({ ...props.peek(), virtualized: next })),
      })
      return createAutocomplete(props)
    })
    input.focus()
    await arrows(14)
    expect(lit()).toEqual(litOn("Item 13", 13))
    await userEvent.keyboard("999")
    await settled()
    expect(lit()).toEqual(NOTHING_LIT)
    // No suggestion is on: Enter keeps what was typed and closes the list.
    await press("Enter")
    await settled()
    expect(input.value).toBe("999")
    expect(made.open.peek()).toBe(false)
    await arrows(2)
    expect(lit()).toEqual(litOn("Item 999", 1))
  })
})

describe("a command over a collection", () => {
  function palette(given: Partial<CommandProps> = {}) {
    const root = mount(`<input id="input" /><div id="line"></div><div id="list"></div>`)
    const host = find(root, "list")
    const chosen: string[] = []
    const told: string[] = []
    const collection: ListCollection = {
      count: COUNT,
      label: name,
      scrollToIndex: (index) => rows.scrollToIndex(index),
    }
    const props = signal<CommandProps>({
      id: "m",
      virtualized: collection,
      onSelect: (value) => void chosen.push(value),
      onHighlightedValueChange: (value, by) => void told.push(`${value} ${by.reason}`),
      ...given,
    })
    const made = createCommand(props)
    // Given no value: each is named by its text, "Row 12".
    const rows = windowed(
      (index, element) =>
        bind(
          element,
          made.item(undefined, () => ({ id: `m-${index}`, index }))
        ),
      host
    )
    onTestFinished(bind(find(root, "line"), made.separator()))
    onTestFinished(bind(find(root, "input"), made.input))
    onTestFinished(bind(host, made.list))
    const input = find<HTMLInputElement>(root, "input")
    const active = () => input.getAttribute("aria-activedescendant")
    return { root, props, made, input, active, chosen, told }
  }

  it("goes by place to rows that are not drawn, which take the highlight as they come", async () => {
    const { root, input, active, chosen, told } = palette({ loop: true })
    // The first place is highlighted from the start, and says where it is among them all.
    expect(find(root, "m-0").hasAttribute("data-highlighted")).toBe(true)
    expect(find(root, "m-0").getAttribute("aria-setsize")).toBe(String(COUNT))
    expect(find(root, "m-0").getAttribute("aria-posinset")).toBe("1")
    input.focus()
    await settled()
    expect(active()).toBe("m-0")
    for (let step = 1; step < SEEN; step++) await press("ArrowDown")
    // While the next row is brought in, no other row is highlighted (not the first, which a
    // command highlights by itself when nothing else is): only the row that arrives.
    const lit: string[] = []
    const watch = new MutationObserver((records) => {
      for (const each of records) {
        const element = each.target as HTMLElement
        if (each.oldValue === null && element.hasAttribute("data-highlighted")) lit.push(element.id)
      }
    })
    watch.observe(root, {
      subtree: true,
      attributeFilter: ["data-highlighted"],
      attributeOldValue: true,
    })
    await press("ArrowDown")
    await settled()
    watch.disconnect()
    expect(lit).toEqual([`m-${SEEN}`])
    // Past the last row drawn: the virtualizer was asked for it, and it came highlighted.
    expect(active()).toBe(`m-${SEEN}`)
    expect(find(root, `m-${SEEN}`).hasAttribute("data-highlighted")).toBe(true)
    expect(find(root, `m-${SEEN}`).getAttribute("aria-posinset")).toBe(String(SEEN + 1))
    expect(root.querySelector("#m-0")).toBe(null)
    // Each step told once, the last as its row arrived: nothing else was highlighted meanwhile.
    expect(told).toEqual(Array.from({ length: SEEN }, (_, at) => `Row ${at + 1} list-navigation`))
    // Back past the first, round to the last of them all.
    for (let step = 0; step <= SEEN; step++) await press("ArrowUp")
    await settled()
    expect(active()).toBe(`m-${COUNT - 1}`)
    expect(find(root, `m-${COUNT - 1}`).getAttribute("aria-posinset")).toBe(String(COUNT))
    expect(told.at(-1)).toBe(`Row ${COUNT - 1} list-navigation`)
    await press("Enter")
    expect(chosen).toEqual([`Row ${COUNT - 1}`])
    await press("ArrowDown")
    await settled()
    expect(active()).toBe("m-0")
    // Focus never left the input.
    expect(focused()).toBe("input")
  })

  it("filters nothing itself: the caller draws what is left, and the first is highlighted", async () => {
    const { root, props, made, input, active, told } = palette()
    input.focus()
    await settled()
    await press("End")
    // The input's own End: the caret's, not the list's.
    expect(active()).toBe("m-0")
    for (let step = 0; step < SEEN + 3; step++) await press("ArrowDown")
    await settled()
    expect(active()).toBe(`m-${SEEN + 3}`)
    await userEvent.keyboard("zz")
    await settled()
    // Every row drawn is shown, and the line between groups stays: what is left is the caller's.
    expect(root.querySelectorAll("[hidden]").length).toBe(0)
    expect(made.empty.peek()).toBe(false)
    // What is typed puts the highlight on the first place, brought back into the page.
    expect(active()).toBe("m-0")
    expect(find(root, "m-0").hasAttribute("data-highlighted")).toBe(true)
    expect(told.at(-1)).toBe("Row 0 input-change")
    // A collection with nothing left is empty.
    props.set({ ...props.peek(), virtualized: { count: 0, scrollToIndex: () => {} } })
    expect(made.empty.peek()).toBe(true)
  })
})

describe("a select over a collection", () => {
  it("opens on its chosen row, wherever that is among them all", async () => {
    const root = mount(`<button id="trigger">Pick</button><div id="list" tabindex="-1"></div>`)
    const host = find(root, "list")
    const collection: ListCollection = {
      count: COUNT,
      label: name,
      indexOf: (value) => value as number,
      scrollToIndex: (index) => rows.scrollToIndex(index),
    }
    const made = createSelect(
      signal<SelectProps<number>>({ id: "s", defaultValue: 7000, virtualized: collection })
    )
    onTestFinished(made.mount())
    onTestFinished(bind(find(root, "trigger"), made.trigger))
    const rows = windowed(
      (index, element) =>
        bind(
          element,
          made.item(index, () => ({ index }))
        ),
      host
    )
    onTestFinished(bind(host, made.popup))
    find(root, "trigger").click()
    await settled()
    await settled()
    expect(focused()).toBe("r7000")
    expect(find(root, "r7000").getAttribute("aria-selected")).toBe("true")
    expect(find(root, "r7000").getAttribute("aria-posinset")).toBe("7001")
    await press("ArrowDown")
    expect(focused()).toBe("r7001")
  })

  it("with several values, opens on the first of them by place, and names them in that order", async () => {
    const root = mount(`<button id="trigger">Pick</button><div id="list" tabindex="-1"></div>`)
    const host = find(root, "list")
    const collection: ListCollection = {
      count: COUNT,
      label: name,
      indexOf: (value) => value as number,
      scrollToIndex: (index) => rows.scrollToIndex(index),
    }
    const made = createSelect(
      signal<SelectProps<number>>({
        id: "s",
        multiple: true,
        defaultValues: [7000, 4000],
        virtualized: collection,
      })
    )
    onTestFinished(made.mount())
    onTestFinished(bind(find(root, "trigger"), made.trigger))
    const rows = windowed(
      (index, element) =>
        bind(
          element,
          made.item(index, () => ({ index }))
        ),
      host
    )
    onTestFinished(bind(host, made.popup))
    // Neither row has been in the page: named by their values, in the collection's order.
    expect(made.label.peek()).toBe("4000, 7000")
    find(root, "trigger").click()
    await settled()
    await settled()
    expect(focused()).toBe("r4000")
    expect(find(root, "r4000").getAttribute("aria-selected")).toBe("true")
    expect(host.getAttribute("aria-multiselectable")).toBe("true")
    await press("ArrowDown")
    expect(focused()).toBe("r4001")
    // A press adds it, and the list stays open on the row.
    await press("Enter")
    expect(made.values.peek()).toEqual([7000, 4000, 4001])
    expect(made.open.peek()).toBe(true)
    expect(focused()).toBe("r4001")
    expect(made.label.peek()).toBe("Row 4000, Row 4001, 7000")
    await press("End")
    await settled()
    expect(focused()).toBe(`r${COUNT - 1}`)
    await press("Enter")
    expect(made.shown.peek().values).toEqual([4000, 4001, 7000, COUNT - 1])
  })
})
