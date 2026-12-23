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
import { computed, effect, signal, untracked } from "../../packages/core/src/reactivity.ts"
import type { ReadonlySignal, Signal } from "../../packages/core/src/reactivity.ts"
import { createSelect } from "../../packages/core/src/select.ts"
import type { SelectProps } from "../../packages/core/src/select.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { find, focused, mount, style } from "./page.ts"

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

const ROW = 20
const OVER = 2

/**
 * A virtualizer as a library keeps one: rows `ROW` tall at their places in a box that scrolls,
 * those in view and `OVER` past each end drawn, drawn again a moment after the box scrolls or
 * changes size. Made with its list, it measures the box as it starts, before the popup is placed:
 * a list whose height waits for its place draws more rows first and fewer after. One that
 * `outlives` its list (held around the popup) starts each new list on the window it last had,
 * and learns where the new box is scrolled once it has measured it.
 */
function virtualizer(draw: (index: number, element: HTMLElement) => () => void, outlives = false) {
  let box: HTMLElement | undefined
  let spacer: HTMLElement | undefined
  let offset = 0
  let height = 0
  let pending = false
  const rows = new Map<number, { element: HTMLElement; undo: () => void }>()
  const paint = () => {
    if (!spacer) return
    const first = Math.max(0, Math.floor(offset / ROW) - OVER)
    const last = Math.min(COUNT - 1, Math.ceil((offset + height) / ROW) - 1 + OVER)
    for (const [index, row] of rows) {
      if (index >= first && index <= last) continue
      rows.delete(index)
      row.undo()
      row.element.remove()
    }
    for (let index = first; index <= last; index++) {
      if (rows.has(index)) continue
      const element = document.createElement("div")
      element.id = `r${index}`
      element.textContent = name(index)
      element.style.cssText = `position: absolute; inset-inline: 0; top: ${index * ROW}px; height: ${ROW}px`
      // In the page's order, and no row that is there moved: a row moved loses focus.
      let next: HTMLElement | null = null
      for (const [at, row] of rows) {
        if (at > index && (!next || at < Number(next.id.slice(1)))) next = row.element
      }
      spacer.insertBefore(element, next)
      rows.set(index, { element, undo: draw(index, element) })
    }
  }
  const later = () => {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      paint()
    })
  }
  return {
    /** Draws into a list's box, as long as it is in the page. */
    into(element: HTMLElement): () => void {
      box = element
      spacer = document.createElement("div")
      spacer.style.cssText = `position: relative; height: ${COUNT * ROW}px`
      element.append(spacer)
      if (!outlives) {
        offset = element.scrollTop
        height = element.clientHeight
      }
      let measured = false
      const observer = new ResizeObserver(() => {
        height = element.clientHeight
        // Kept from its last list until now: where this one is scrolled.
        if (!measured) offset = element.scrollTop
        measured = true
        later()
      })
      observer.observe(element)
      const scrolled = () => {
        offset = element.scrollTop
        later()
      }
      element.addEventListener("scroll", scrolled)
      paint()
      return () => {
        observer.disconnect()
        element.removeEventListener("scroll", scrolled)
        for (const row of rows.values()) row.undo()
        rows.clear()
        spacer?.remove()
        spacer = box = undefined
      }
    },
    scrollToIndex(index: number) {
      if (!box) return
      const top = index * ROW
      if (top < box.scrollTop) box.scrollTop = top
      else if (top + ROW > box.scrollTop + box.clientHeight) {
        box.scrollTop = top + ROW - box.clientHeight
      }
      offset = box.scrollTop
      later()
    },
    /** Whether it has drawn for its box as the box is now: measured, scrolled, painted. */
    steady: () =>
      Boolean(box) && !pending && height === box!.clientHeight && offset === box!.scrollTop,
  }
}

/** Whether a row is wholly inside the box it scrolls in, to the pixel. */
function inView(row: HTMLElement, box: HTMLElement): boolean {
  const at = row.getBoundingClientRect()
  const around = box.getBoundingClientRect()
  return at.top >= around.top - 1 && at.bottom <= around.bottom + 1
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
    /** Draws what `keep` keeps; `given` is handed its collection first, before the rows. */
    filter(keep: (value: number) => boolean, given?: (next: ListCollection) => void) {
      shown = ALL.filter(keep)
      start = 0
      given?.(collection())
      paint()
    },
  }
}

// What a caller filters: ten thousand items, counted from 1 as a person counts them.
const ITEMS = Array.from({ length: COUNT }, (_, at) => `Item ${at + 1}`)
const idOf = (item: string) => item.replace(" ", "-")

/**
 * A caller that filters what it gives a combobox: told the text, it makes the collection of the
 * items that hold it and gives it a moment later, as a framework draws, and its virtualizer
 * draws a window of them, moved back to fit when there are fewer. It starts with `from`.
 */
function filtering(
  host: HTMLElement,
  draw: (item: string, index: number, element: HTMLElement) => () => void,
  from: readonly string[] = ITEMS
) {
  let items = from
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
 * given the first collection, and what to call with the text as it is told. The caller starts
 * with `from`.
 */
function filtered(
  make: (
    first: ListCollection,
    told: (text: string, give: (next: ListCollection) => void) => void
  ) => Combobox,
  from?: readonly string[]
) {
  const root = mount(`<input id="input" /><div id="list"></div>`)
  const input = find<HTMLInputElement>(root, "input")
  const host = find(root, "list")
  const rows = filtering(
    host,
    (item, index, element) =>
      bind(
        element,
        made.item(item, () => ({ id: idOf(item), index }))
      ),
    from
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

  it("asked to, highlights the first row of a collection its caller gives after the text, from none", async () => {
    // A caller that loads: no rows until it answers, a while after what was typed.
    let answer: (() => void) | undefined
    const { input, made, lit } = filtered((virtualized, told) => {
      const props = signal<ComboboxProps<string>>({
        id: "c",
        virtualized,
        autoHighlight: true,
        onInputValueChange: (text) =>
          void (answer = () =>
            told(text, (next) => props.set({ ...props.peek(), virtualized: next }))),
      })
      return createCombobox(props)
    }, [])
    input.focus()
    await userEvent.keyboard("Item 12")
    await settled()
    expect(made.open.peek()).toBe(true)
    expect(lit()).toEqual(NOTHING_LIT)
    answer!()
    await settled()
    expect(lit()).toEqual(litOn("Item 12", 1))
    await press("Enter")
    expect(made.value.peek()).toBe("Item 12")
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

  for (const { order, backwards } of ORDERS) {
    it(`widened, highlights the first row its caller gives now, not the row that was first (${order})`, async () => {
      const root = mount(`<input id="input" /><div id="list"></div>`)
      const host = find(root, "list")
      const chosen: string[] = []
      // The caller keeps its rows by value, and filters by what is typed a moment later.
      const rows = byValue(
        (value, element, index) =>
          bind(
            element,
            made.item(name(value), () => ({ id: `m-${value}`, index: index.get() }))
          ),
        host,
        backwards
      )
      const props = signal<CommandProps>({
        id: "m",
        virtualized: rows.collection(),
        onSelect: (value) => void chosen.push(value),
        onInputValueChange: (text) =>
          queueMicrotask(() => {
            rows.filter((value) => name(value).toLowerCase().includes(text.toLowerCase()))
            props.set({ ...props.peek(), virtualized: rows.collection() })
          }),
      })
      const made = createCommand(props)
      rows.filter(() => true)
      const input = find<HTMLInputElement>(root, "input")
      onTestFinished(bind(input, made.input))
      onTestFinished(bind(host, made.list))
      const active = () => input.getAttribute("aria-activedescendant")
      input.focus()
      await userEvent.keyboard("row 12")
      await settled()
      expect(active()).toBe("m-12")
      await press("Backspace")
      await settled()
      expect(active()).toBe("m-1")
      expect(find(root, "m-12").hasAttribute("data-highlighted")).toBe(false)
      await press("Enter")
      expect(chosen).toEqual(["Row 1"])
    })
  }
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

/**
 * A select over the collection, beside its trigger near the viewport's foot: its list is in the
 * page while it is open, as a portal draws it, and is as tall as the room it is placed in
 * (`--available-height`), the viewport before that. The list's rows are drawn by `virtualizer`.
 */
function placedSelect(given: { chosen: number; outlives?: boolean }) {
  style(`
    #trigger { position: fixed; inset-inline-start: 20px; top: ${window.innerHeight - 160}px; width: 160px; height: 30px; }
    .list { box-sizing: border-box; width: 200px; max-height: var(--available-height, 100dvh); overflow-y: auto; font: 14px/20px sans-serif; }`)
  const root = mount(`<button id="trigger">Pick</button>`)
  const trigger = find(root, "trigger")
  const collection: ListCollection = {
    count: COUNT,
    label: name,
    indexOf: (value) => value as number,
    scrollToIndex: (index) => rows.scrollToIndex(index),
  }
  const made = createSelect(
    signal<SelectProps<number>>({ id: "s", defaultValue: given.chosen, virtualized: collection })
  )
  // Below its trigger whatever the room: the room there is what it is placed in.
  made.positioning.set({ collisionAvoidance: { side: "none" } })
  const rows = virtualizer(
    (index, element) =>
      bind(
        element,
        made.item(index, () => ({ index }))
      ),
    given.outlives
  )
  let list: HTMLElement | undefined
  let undo: (() => void)[] = []
  const stops = [
    made.mount(),
    bind(trigger, made.trigger),
    effect(() => {
      const mounted = made.mounted.get()
      untracked(() => {
        if (mounted && !list) {
          const positioner = document.createElement("div")
          list = document.createElement("div")
          list.className = "list"
          positioner.append(list)
          root.append(positioner)
          // As React attaches them: the rows, the list, then what places it.
          undo = [
            () => positioner.remove(),
            rows.into(list),
            bind(list, made.popup),
            bind(positioner, made.positioner),
          ]
        } else if (!mounted && list) {
          for (const each of undo.reverse()) each()
          undo = []
          list = undefined
        }
      })
    }),
  ]
  onTestFinished(() => {
    for (const each of undo.reverse()) each()
    for (const stop of stops.reverse()) stop()
  })
  /** Waits until the list is placed and its rows are drawn for the room and scroll it has. */
  const steady = async () => {
    const placed = () =>
      Boolean(list?.parentElement?.style.getPropertyValue("--available-height")) && rows.steady()
    await expect.poll(placed).toBe(true)
    await settled()
    await expect.poll(placed).toBe(true)
  }
  return {
    made,
    trigger,
    steady,
    list: () => list!,
    row: (index: number) => find(root, `r${index}`),
  }
}

describe("a select over a collection, placed in less room than it first has", () => {
  it("opens again on its chosen row when its list draws more rows before it is placed than after", async () => {
    const { made, trigger, steady, list, row } = placedSelect({ chosen: 0 })
    trigger.click()
    await steady()
    await userEvent.keyboard("row 25")
    await steady()
    expect(focused()).toBe("r25")
    await press("Enter")
    expect(made.value.peek()).toBe(25)
    expect(made.open.peek()).toBe(false)
    // Before it is placed, the list is the viewport's height and row 25 is drawn; placed, it
    // has room for a few rows.
    trigger.click()
    await steady()
    expect(focused()).toBe("r25")
    expect(row(25).hasAttribute("data-highlighted")).toBe(true)
    expect(inView(row(25), list())).toBe(true)
  })

  it("opens again on its chosen row when its virtualizer first draws the window it last had", async () => {
    const { made, trigger, steady, list, row } = placedSelect({ chosen: 0, outlives: true })
    trigger.click()
    await steady()
    await userEvent.keyboard("row 4000")
    await steady()
    expect(focused()).toBe("r4000")
    await press("Enter")
    expect(made.value.peek()).toBe(4000)
    // Twice: each opening is drawn first with the rows the last one showed, row 4000 among
    // them, in a new list that is at its top.
    for (let opening = 0; opening < 2; opening++) {
      trigger.click()
      await steady()
      expect(focused()).toBe("r4000")
      expect(row(4000).hasAttribute("data-highlighted")).toBe(true)
      expect(inView(row(4000), list())).toBe(true)
      await press("Escape")
      expect(made.open.peek()).toBe(false)
    }
  })

  it("keeps the row it went to when the list shrinks around it with nothing scrolled", async () => {
    const { trigger, steady, list, row } = placedSelect({ chosen: 25 })
    trigger.click()
    await steady()
    expect(focused()).toBe("r25")
    // The trigger grows into the room below it: the list is placed in less, and the rows at
    // its foot are no longer drawn.
    trigger.style.height = "90px"
    await steady()
    expect(focused()).toBe("r25")
    expect(row(25).hasAttribute("data-highlighted")).toBe(true)
    expect(inView(row(25), list())).toBe(true)
  })

  it("leaves a list scrolled away from its row where it was put, and the keys go on from the row", async () => {
    const { trigger, steady, list, row } = placedSelect({ chosen: 25 })
    trigger.click()
    await steady()
    expect(focused()).toBe("r25")
    // As a wheel scrolls it: the row leaves the page, and is not asked for again.
    list().scrollTop = 0
    await steady()
    await settled()
    expect(list().scrollTop).toBe(0)
    expect(document.querySelector("#r25")).toBe(null)
    expect(focused()).toBe("s-popup")
    await press("ArrowDown")
    await steady()
    expect(focused()).toBe("r26")
    expect(inView(row(26), list())).toBe(true)
  })
})

describe("a combobox over a collection, placed in less room than it first has", () => {
  it("opens on its chosen row", async () => {
    style(`
      #input { position: fixed; inset-inline-start: 20px; top: ${window.innerHeight - 160}px; width: 160px; height: 30px; box-sizing: border-box; }
      .list { box-sizing: border-box; width: 200px; max-height: var(--available-height, 100dvh); overflow-y: auto; font: 14px/20px sans-serif; }`)
    const root = mount(`<input id="input" />`)
    const input = find<HTMLInputElement>(root, "input")
    const collection: ListCollection = {
      count: COUNT,
      label: name,
      indexOf: (value) => value as number,
      scrollToIndex: (index) => rows.scrollToIndex(index),
    }
    const made = createCombobox(
      signal<ComboboxProps<number>>({ id: "c", defaultValue: 25, virtualized: collection })
    )
    made.positioning.set({ collisionAvoidance: { side: "none" } })
    const rows = virtualizer((index, element) =>
      bind(
        element,
        made.item(index, () => ({ id: `c-${index}`, index }))
      )
    )
    let list: HTMLElement | undefined
    let undo: (() => void)[] = []
    const stops = [
      made.mount(),
      bind(input, made.input),
      effect(() => {
        const mounted = made.mounted.get()
        untracked(() => {
          if (mounted && !list) {
            const positioner = document.createElement("div")
            list = document.createElement("div")
            list.className = "list"
            positioner.append(list)
            root.append(positioner)
            undo = [
              () => positioner.remove(),
              rows.into(list),
              bind(list, made.popup),
              bind(positioner, made.positioner),
            ]
          } else if (!mounted && list) {
            for (const each of undo.reverse()) each()
            undo = []
            list = undefined
          }
        })
      }),
    ]
    onTestFinished(() => {
      for (const each of undo.reverse()) each()
      for (const stop of stops.reverse()) stop()
    })
    const placed = () =>
      Boolean(list?.parentElement?.style.getPropertyValue("--available-height")) && rows.steady()
    input.focus()
    // Twice: each opening is placed in the same small room.
    for (let opening = 0; opening < 2; opening++) {
      await press("ArrowDown")
      await expect.poll(placed).toBe(true)
      await settled()
      await expect.poll(placed).toBe(true)
      expect(focused()).toBe("input")
      expect(input.getAttribute("aria-activedescendant")).toBe("c-25")
      expect(find(root, "c-25").hasAttribute("data-highlighted")).toBe(true)
      expect(inView(find(root, "c-25"), list!)).toBe(true)
      await press("Escape")
      expect(made.open.peek()).toBe(false)
    }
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
 * A combobox or an autocomplete that highlights its first row as one types (`autoHighlight`),
 * over rows its caller keeps by value and filters by what is typed a moment later. `early`
 * gives the collection before its rows are drawn for it, as a framework that hands the root its
 * props first does; otherwise after. `make` is given the collection, as it is now, and what to
 * call with the text as it is told.
 */
function leading(
  backwards: boolean,
  early: boolean,
  make: (collection: ReadonlySignal<ListCollection>, told: (text: string) => void) => Combobox
) {
  const root = mount(`<input id="input" /><div id="list" class="rows"></div>`)
  const input = find<HTMLInputElement>(root, "input")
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
  const collection = signal(rows.collection())
  const give = (next: ListCollection) => collection.set(next)
  const made = make(collection, (text) =>
    queueMicrotask(() => {
      const keep = (value: number) => name(value).toLowerCase().includes(text.toLowerCase())
      if (early) return rows.filter(keep, give)
      rows.filter(keep)
      give(rows.collection())
    })
  )
  rows.filter(() => true)
  onTestFinished(made.mount())
  onTestFinished(bind(input, made.input))
  onTestFinished(bind(host, made.popup))
  return {
    root,
    input,
    host,
    made,
    /** Gives the collection again, as a caller that makes it anew each time it draws does. */
    again: () => give(rows.collection()),
    scrollToIndex: (index: number) => collection.peek().scrollToIndex(index),
    named: () => input.getAttribute("aria-activedescendant"),
  }
}

const leadingCombobox = (
  collection: ReadonlySignal<ListCollection>,
  told: (text: string) => void
) =>
  createCombobox(
    computed<ComboboxProps<number>>(() => ({
      id: "c",
      autoHighlight: true,
      virtualized: collection.get(),
      onInputValueChange: told,
    }))
  )

describe("a combobox that highlights its first row as one types, over rows its caller filters", () => {
  for (const { order, backwards } of ORDERS) {
    for (const { when, early } of [
      { when: "the collection given after its rows", early: false },
      { when: "the collection given before its rows", early: true },
    ]) {
      it(`widened, highlights the first row the caller gives now, not the row that was first, and Enter takes it (${order}, ${when})`, async () => {
        const { root, input, made, named } = leading(backwards, early, leadingCombobox)
        input.focus()
        await userEvent.keyboard("row 12")
        await settled()
        expect(named()).toBe("c-12")
        // "Row 12" stays in the page, now the fourth: "Row 1", "Row 10" and "Row 11" come first.
        await press("Backspace")
        await settled()
        expect(named()).toBe("c-1")
        expect(find(root, "c-1").hasAttribute("data-highlighted")).toBe(true)
        expect(find(root, "c-12").hasAttribute("data-highlighted")).toBe(false)
        expect(find(root, "c-12").getAttribute("aria-posinset")).toBe("4")
        await press("Enter")
        expect(made.value.peek()).toBe(1)
      })
    }

    it(`held by a caller who writes back each value later, widened, highlights the first row the caller gives now (${order})`, async () => {
      // As a Svelte binding holds it once it has been told: given back a moment later.
      const held = signal<number | null>(null)
      const { root, input, made, named } = leading(backwards, false, (collection, told) =>
        createCombobox(
          computed<ComboboxProps<number>>(() => ({
            id: "c",
            autoHighlight: true,
            virtualized: collection.get(),
            onInputValueChange: told,
            highlightedValue: held.get(),
            onHighlightedValueChange: (value) => queueMicrotask(() => held.set(value)),
          }))
        )
      )
      input.focus()
      await userEvent.keyboard("row 12")
      await settled()
      expect(named()).toBe("c-12")
      expect(held.peek()).toBe(12)
      await press("Backspace")
      await settled()
      expect(named()).toBe("c-1")
      expect(held.peek()).toBe(1)
      expect(find(root, "c-12").hasAttribute("data-highlighted")).toBe(false)
      await press("Enter")
      expect(made.value.peek()).toBe(1)
    })

    it(`an autocomplete: widened, the first suggestion the caller gives now is the one Enter takes (${order})`, async () => {
      const { root, input, named } = leading(backwards, false, (collection, told) =>
        createAutocomplete(
          computed<AutocompleteProps>(() => ({
            id: "c",
            autoHighlight: true,
            virtualized: collection.get(),
            onValueChange: told,
          }))
        )
      )
      input.focus()
      await userEvent.keyboard("row 12")
      await settled()
      expect(named()).toBe("c-12")
      await press("Backspace")
      await settled()
      expect(named()).toBe("c-1")
      expect(find(root, "c-12").hasAttribute("data-highlighted")).toBe(false)
      await press("Enter")
      expect(input.value).toBe("Row 1")
    })
  }

  it("keeps the row an arrow went to when the caller gives its collection again", async () => {
    const { input, made, named, again } = leading(false, false, leadingCombobox)
    input.focus()
    await userEvent.keyboard("row 1")
    await settled()
    expect(named()).toBe("c-1")
    await arrows(2)
    expect(named()).toBe("c-11")
    again()
    await settled()
    expect(named()).toBe("c-11")
    await press("Enter")
    expect(made.value.peek()).toBe(11)
  })

  it("on its first row, leaves the rows a person scrolled to when the caller gives its collection again", async () => {
    // A box that scrolls, as tall as all its rows whichever are drawn. By its class: the popup
    // part gives it an id of its own.
    style(
      `.rows { height: 100px; overflow-y: auto; } .rows::after { content: ""; display: block; height: 1000px; }`
    )
    const { root, input, host, named, again, scrollToIndex } = leading(
      false,
      false,
      leadingCombobox
    )
    input.focus()
    await userEvent.keyboard("row 1")
    await settled()
    expect(named()).toBe("c-1")
    // As a wheel scrolls the list: the virtualizer draws rows further on, and the first leaves.
    host.scrollTop = 40
    scrollToIndex(40)
    await settled()
    expect(root.querySelector("#c-1")).toBe(null)
    // Its first place is the one it is on: nothing is asked of the virtualizer.
    again()
    await settled()
    expect(root.querySelector("#c-1")).toBe(null)
    expect(host.scrollTop).toBe(40)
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
