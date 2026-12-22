import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import type { ComboboxProps } from "../../packages/core/src/combobox.ts"
import { createListbox } from "../../packages/core/src/listbox.ts"
import type { ListboxProps } from "../../packages/core/src/listbox.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import type { ReadonlySignal, Signal } from "../../packages/core/src/reactivity.ts"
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
const presses = async (key: string, times: number) => {
  for (let each = 0; each < times; each++) await press(key)
}

/** Every value, and a caller's filter: the rows whose name holds a "1". */
const ALL = Array.from({ length: COUNT }, (_, value) => value)
const ones = (value: number) => name(value).includes("1")

/**
 * The order a framework gets to its rows in when its caller filters: through the page in its
 * order, the rows that left let go of last (React lets go of an element a moment later), or the
 * rows that left first and then the rest from the end.
 */
const ORDERS = [
  { order: "in the page's order", backwards: false },
  { order: "from the end", backwards: true },
]

/**
 * A caller's rows kept by value, as a framework keeps a keyed list: a row that stays in the
 * window keeps its element, and the framework gives it its new place (`index`, a prop of the
 * row) when the caller's filter moves it. `filter` draws the rows a caller keeps, from the top;
 * nothing is drawn until it is first called.
 */
function byValue(
  draw: (value: number, element: HTMLElement, index: ReadonlySignal<number>) => () => void,
  host: HTMLElement,
  backwards: boolean
) {
  let shown = ALL
  let start = 0
  const kept = new Map<number, { element: HTMLElement; index: Signal<number>; undo: () => void }>()
  const paint = () => {
    const window = shown.slice(start, start + SEEN)
    const leaving = [...kept].filter(([value]) => !window.includes(value))
    for (const [value, row] of leaving) {
      row.element.remove()
      kept.delete(value)
    }
    // The rows that come are put among those that stay, which are never moved: a framework
    // that moved the element with focus would take focus away.
    const fresh = new Set<number>()
    let before: HTMLElement | undefined
    for (const value of window) {
      const row = kept.get(value)
      if (row) {
        before = row.element
        continue
      }
      const element = document.createElement("div")
      element.id = `r${value}`
      element.textContent = name(value)
      if (before) before.after(element)
      else host.prepend(element)
      before = element
      kept.set(value, { element, index: signal(-1), undo: () => {} })
      fresh.add(value)
    }
    const letGo = () => {
      for (const [, row] of leaving) row.undo()
    }
    if (backwards) letGo()
    const places = window.map((value, at) => [value, start + at] as const)
    for (const [value, place] of backwards ? places.reverse() : places) {
      const row = kept.get(value)!
      row.index.set(place)
      if (fresh.has(value)) row.undo = draw(value, row.element, row.index)
    }
    if (!backwards) letGo()
  }
  onTestFinished(() => {
    for (const [, row] of kept) row.undo()
  })
  const collection = (): ListCollection => {
    const now = shown
    return {
      count: now.length,
      label: (index) => name(now[index]!),
      indexOf: (value) => now.indexOf(value as number),
      scrollToIndex(index) {
        if (index >= start && index < start + SEEN) return
        start = Math.max(0, Math.min(now.length - SEEN, index - 2))
        queueMicrotask(paint)
      },
    }
  }
  return {
    collection,
    filter(keep: (value: number) => boolean) {
      shown = ALL.filter(keep)
      start = 0
      paint()
    },
  }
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

describe("a row its caller's filter keeps and moves", () => {
  function listboxByValue(backwards: boolean) {
    const root = mount(`<button id="before">Before</button><div id="list"></div>`)
    const host = find(root, "list")
    const rows = byValue(
      (value, element, index) =>
        bind(
          element,
          made.item(value, () => ({ index: index.get() }))
        ),
      host,
      backwards
    )
    const props = signal<ListboxProps<number>>({ id: "list", virtualized: rows.collection() })
    const made = createListbox(props)
    rows.filter(() => true)
    onTestFinished(bind(host, made.root))
    return {
      root,
      // The caller draws its rows, then gives the list the collection they are of.
      filter(keep: (value: number) => boolean) {
        rows.filter(keep)
        props.set({ ...props.peek(), virtualized: rows.collection() })
      },
    }
  }

  function comboboxByValue(backwards: boolean) {
    const root = mount(`<input id="input" /><div id="list"></div>`)
    const host = find(root, "list")
    const rows = byValue(
      (value, element, index) =>
        bind(
          element,
          made.item(value, () => ({ id: `c-${value}`, index: index.get() }))
        ),
      host,
      backwards
    )
    const filter = (keep: (value: number) => boolean) => {
      rows.filter(keep)
      props.set({ ...props.peek(), virtualized: rows.collection() })
    }
    const props = signal<ComboboxProps<number>>({
      id: "c",
      inline: true,
      virtualized: rows.collection(),
      // The caller filters by what is typed, and draws a moment later.
      onInputValueChange: (text) =>
        queueMicrotask(() => filter((value) => name(value).toLowerCase().includes(text))),
    })
    const made = createCombobox(props)
    rows.filter(() => true)
    const input = find(root, "input")
    onTestFinished(bind(input, made.input))
    onTestFinished(bind(host, made.popup))
    return { root, input, filter, named: () => input.getAttribute("aria-activedescendant") }
  }

  for (const { order, backwards } of ORDERS) {
    it(`a listbox: the row the keys are on keeps them as the filter moves it, and the arrows go on from its new place (${order})`, async () => {
      const { root, filter } = listboxByValue(backwards)
      find(root, "before").focus()
      await press("Tab")
      await presses("ArrowDown", 10)
      expect(focused()).toBe("r10")
      // "Row 10" is the second row with a "1" in it, and "Row 19" comes to its place.
      filter(ones)
      await settled()
      expect(focused()).toBe("r10")
      expect(find(root, "r10").hasAttribute("data-highlighted")).toBe(true)
      expect(find(root, "r19").hasAttribute("data-highlighted")).toBe(false)
      expect(find(root, "r10").getAttribute("aria-posinset")).toBe("2")
      await press("ArrowDown")
      expect(focused()).toBe("r11")
      expect(find(root, "r11").getAttribute("aria-posinset")).toBe("3")
      // A row drawn for the filter.
      await press("ArrowDown")
      expect(focused()).toBe("r12")
      await presses("ArrowUp", 3)
      expect(focused()).toBe("r1")
      expect(find(root, "r1").getAttribute("aria-posinset")).toBe("1")
    })

    it(`a listbox: the row that comes to the place of one the filter took away takes the keys (${order})`, async () => {
      const { root, filter } = listboxByValue(backwards)
      find(root, "before").focus()
      await press("Tab")
      await presses("ArrowDown", 5)
      expect(focused()).toBe("r5")
      // "Row 5" has no "1"; the sixth row that has one is "Row 14".
      filter(ones)
      await settled()
      expect(focused()).toBe("r14")
      expect(find(root, "r14").getAttribute("aria-posinset")).toBe("6")
      await press("ArrowDown")
      expect(focused()).toBe("r15")
    })

    it(`a combobox: the highlighted row keeps the highlight as the filter moves it, and the arrows go on from its new place (${order})`, async () => {
      const { root, input, filter, named } = comboboxByValue(backwards)
      input.focus()
      await presses("ArrowDown", 11)
      expect(named()).toBe("c-10")
      filter(ones)
      await settled()
      expect(named()).toBe("c-10")
      expect(find(root, "c-10").hasAttribute("data-highlighted")).toBe(true)
      expect(find(root, "c-19").hasAttribute("data-highlighted")).toBe(false)
      expect(find(root, "c-10").getAttribute("aria-posinset")).toBe("2")
      await press("ArrowDown")
      expect(named()).toBe("c-11")
      await presses("ArrowUp", 2)
      expect(named()).toBe("c-1")
      expect(focused()).toBe("input")
    })

    // Focus stays in the input, so nothing is blurred as the row's element goes: the row that
    // came to its place first is handed the highlight as the row leaves.
    it(`a combobox: the row that comes to the place of the highlighted one the filter took away is highlighted (${order})`, async () => {
      const { root, input, filter, named } = comboboxByValue(backwards)
      input.focus()
      await presses("ArrowDown", 6)
      expect(named()).toBe("c-5")
      filter(ones)
      await settled()
      expect(named()).toBe("c-14")
      expect(find(root, "c-14").hasAttribute("data-highlighted")).toBe(true)
      await press("ArrowDown")
      expect(named()).toBe("c-15")
    })
  }

  it("a combobox: what is typed moves the rows it keeps, and the arrows go one place at a time through them", async () => {
    const { root, named } = comboboxByValue(false)
    await userEvent.click(find(root, "input"))
    await userEvent.keyboard("1")
    await settled()
    await press("ArrowDown")
    expect(named()).toBe("c-1")
    await press("ArrowDown")
    expect(named()).toBe("c-10")
    await press("ArrowDown")
    expect(named()).toBe("c-11")
    expect(find(root, "c-11").getAttribute("aria-posinset")).toBe("3")
    // A row drawn for what was typed.
    await press("ArrowDown")
    expect(named()).toBe("c-12")
  })
})

/**
 * A caller's rows kept by place, as a virtualizer keys them unless told otherwise: the element
 * at a place stays, and when the filter puts another row there the framework lets go of the old
 * row's part and binds the new row's to the same element (React makes a part for each value).
 * `backwards` binds the new one before letting go of the old.
 */
function byPlaceKept(
  draw: (value: number, place: number, element: HTMLElement) => () => void,
  host: HTMLElement,
  backwards: boolean
) {
  let shown = ALL
  const drawn: { element: HTMLElement; value: number; undo: () => void }[] = []
  const paint = () => {
    for (let place = 0; place < SEEN; place++) {
      const value = shown[place]!
      const row = drawn[place]
      if (!row) {
        const element = document.createElement("div")
        element.id = `p${place}`
        element.textContent = name(value)
        host.append(element)
        drawn[place] = { element, value, undo: draw(value, place, element) }
        continue
      }
      if (row.value === value) continue
      row.element.textContent = name(value)
      const before = row.undo
      if (!backwards) before()
      row.undo = draw(value, place, row.element)
      if (backwards) before()
      row.value = value
    }
  }
  onTestFinished(() => {
    for (const row of drawn) row.undo()
  })
  return {
    collection: (): ListCollection => {
      const now = shown
      return {
        count: now.length,
        label: (index) => name(now[index]!),
        indexOf: (value) => now.indexOf(value as number),
        // The tests stay inside the rows drawn first.
        scrollToIndex: () => {},
      }
    },
    filter(keep: (value: number) => boolean) {
      shown = ALL.filter(keep)
      paint()
    },
  }
}

describe("rows kept by place, given another value by the filter", () => {
  for (const { order, backwards } of [
    { order: "the old row let go of first", backwards: false },
    { order: "the new row bound first", backwards: true },
  ]) {
    it(`a listbox goes on by place: the row a filter puts where the keys were takes them (${order})`, async () => {
      const root = mount(`<button id="before">Before</button><div id="list"></div>`)
      const host = find(root, "list")
      const rows = byPlaceKept(
        (value, place, element) =>
          bind(
            element,
            made.item(value, () => ({ index: place }))
          ),
        host,
        backwards
      )
      const props = signal<ListboxProps<number>>({ id: "list", virtualized: rows.collection() })
      const made = createListbox(props)
      rows.filter(() => true)
      onTestFinished(bind(host, made.root))
      find(root, "before").focus()
      await press("Tab")
      await presses("ArrowDown", 10)
      expect(focused()).toBe("p10")
      rows.filter(ones)
      props.set({ ...props.peek(), virtualized: rows.collection() })
      await settled()
      // The eleventh row with a "1" in it.
      expect(focused()).toBe("p10")
      expect(find(root, "p10").textContent).toBe("Row 19")
      expect(find(root, "p10").hasAttribute("data-highlighted")).toBe(true)
      await press("ArrowUp")
      expect(focused()).toBe("p9")
      await press(" ")
      expect(made.value.peek()).toEqual([18])
      await presses("ArrowUp", 9)
      expect(focused()).toBe("p0")
      expect(find(root, "p0").textContent).toBe("Row 1")
    })
  }
})
