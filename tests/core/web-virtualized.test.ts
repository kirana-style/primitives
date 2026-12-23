import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import type { ChangeDetails } from "../../packages/core/src/part.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { TYPEAHEAD_RESET } from "../../packages/core/src/services/typeahead.ts"
import { faults } from "../../packages/core/src/testing.ts"
import "../../packages/web/src/index.ts"
import { focused, style } from "./page.ts"

/**
 * The lists as custom elements over ten thousand rows, of which the page draws a window. What
 * the lists do with a collection is the core's (`virtualized.test.ts`); here, that the elements
 * take it as a page gives it, and that each row's `kui-index` is followed.
 */

const COUNT = 10_000
const SEEN = 12
const VALUES = Array.from({ length: COUNT }, (_, at) => String(at))
const name = (value: string) => `Row ${value}`

type Told = CustomEvent<Record<string, unknown> & { details: ChangeDetails }>
type Elements = HTMLElementTagNameMap

/** What an element told, as `"value 7001 item-press"`. */
function hear(host: HTMLElement, event: string, prop: string): string[] {
  const heard: string[] = []
  host.addEventListener(event, (told) => {
    const { detail } = told as Told
    heard.push(`${prop} ${String(detail[prop])} ${detail.details?.reason ?? ""}`.trim())
  })
  return heard
}

/**
 * Markup for one test, made before it is in the page so the page can hold its own elements
 * (a popup is out of the page while it is closed, and no lookup finds it then), and put in the
 * page by `show`.
 */
function markup(html: string) {
  const root = document.createElement("div")
  root.innerHTML = html
  onTestFinished(() => root.remove())
  const own = <Found extends HTMLElement = HTMLElement>(selector: string) => {
    const found = root.querySelector<Found>(selector)
    if (!found) throw new Error(`no ${selector} in the markup`)
    return found
  }
  return { root, own, show: () => document.body.append(root) }
}

/**
 * A virtualizer of the page's own, as a page with no framework writes one: `SEEN` of the values
 * the page has, drawn into `holder` from `start`, each an `item` with its `kui-value`, its
 * `kui-index` and an id (`kui-id` where the part writes the element's id from it). It draws
 * again a moment after it is asked to move, and as its holder comes into the page (a popup's
 * list): it measures its box, as a library's does. A row that stays keeps its element, and the
 * page writes its new place when a filter moves it.
 */
function windowed(
  holder: HTMLElement,
  given: { prefix: string; idBy: "id" | "kui-id"; disabled?: string }
) {
  let shown: readonly string[] = VALUES
  let start = 0
  let pending = false
  const drawn = new Map<string, HTMLElement>()
  const paint = () => {
    if (!holder.isConnected) return
    start = Math.max(0, Math.min(start, shown.length - SEEN))
    const window = shown.slice(start, start + SEEN)
    const staying = new Set(window)
    for (const [value, row] of drawn) {
      if (staying.has(value)) continue
      drawn.delete(value)
      row.remove()
    }
    // The rows that come are put among those that stay, which are never moved: a row moved
    // would lose focus.
    let before: HTMLElement | undefined
    window.forEach((value, at) => {
      let row = drawn.get(value)
      if (!row) {
        row = document.createElement("div")
        row.setAttribute("kui-part", "item")
        row.setAttribute("kui-value", value)
        row.setAttribute(given.idBy, `${given.prefix}${value}`)
        if (value === given.disabled) row.setAttribute("kui-disabled", "")
        row.textContent = name(value)
        if (before) before.after(row)
        else holder.prepend(row)
        drawn.set(value, row)
      }
      row.setAttribute("kui-index", String(start + at))
      before = row
    })
  }
  const soon = () => {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      paint()
    })
  }
  const observer = new ResizeObserver(soon)
  observer.observe(holder)
  onTestFinished(() => observer.disconnect())
  return {
    paint,
    drawn: () => holder.querySelectorAll('[kui-part="item"]').length,
    /** The rows as they are now, for the list's `virtualized`. */
    collection(): ListCollection {
      const now = shown
      return {
        count: now.length,
        label: (index) => name(now[index]!),
        disabled: (index) => now[index] === given.disabled,
        indexOf: (value) => now.indexOf(value as string),
        scrollToIndex(index) {
          if (index >= start && index < start + SEEN && drawn.get(now[index]!)?.isConnected) return
          start = Math.max(0, Math.min(now.length - SEEN, index - 2))
          soon()
        },
      }
    },
    /** What the page keeps, from the top: drawn at once, and its collection given after. */
    filter(keep: (value: string) => boolean) {
      shown = VALUES.filter(keep)
      start = 0
      paint()
    },
  }
}

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))
async function presses(key: string, times: number) {
  for (let each = 0; each < times; each++) await press(key)
  await settled()
}

// A list's box, as tall as some rows: what a virtualizer measures.
const BOX = `.rows { display: block; block-size: 240px; overflow-y: auto; font: 14px/20px sans-serif; }`

describe("a list element over a collection, of which the page draws a window", () => {
  it("a listbox: each row says its place among them all, and the keys go by place", async () => {
    style(BOX)
    const { root, own, show } = markup(`
      <button id="before">Before</button>
      <kui-listbox kui-id="lb">
        <div kui-part="root" class="rows" aria-label="Rows"></div>
      </kui-listbox>`)
    const host = own<Elements["kui-listbox"]>("kui-listbox")
    const rows = windowed(own('[kui-part="root"]'), { prefix: "r", idBy: "id", disabled: "1" })
    const chosen = hear(host, "value-change", "value")
    show()
    // Given once it is in the page, as a page that makes its collection later does.
    host.virtualized = rows.collection()
    rows.paint()
    await settled()
    expect(rows.drawn()).toBe(SEEN)
    const row = (value: string) => root.querySelector<HTMLElement>(`#r${value}`)
    expect(row("3")!.getAttribute("aria-setsize")).toBe(String(COUNT))
    expect(row("3")!.getAttribute("aria-posinset")).toBe("4")
    root.querySelector<HTMLElement>("#before")!.focus()
    await press("Tab")
    expect(focused()).toBe("r0")
    // Past the disabled row, by its place.
    await press("ArrowDown")
    expect(focused()).toBe("r2")
    await press("End")
    await settled()
    expect(focused()).toBe(`r${COUNT - 1}`)
    expect(row(String(COUNT - 1))!.getAttribute("aria-posinset")).toBe(String(COUNT))
    expect(row("0")).toBe(null)
    expect(rows.drawn()).toBe(SEEN)
    await press("ArrowUp")
    expect(focused()).toBe(`r${COUNT - 2}`)
    // A row far away, found by its name in the collection.
    await userEvent.keyboard("row 4321")
    await settled()
    expect(focused()).toBe("r4321")
    expect(row("4321")!.hasAttribute("data-highlighted")).toBe(true)
    // Past the pause that ends a name: Space is then a press, not a letter.
    await new Promise((resolve) => setTimeout(resolve, TYPEAHEAD_RESET + 100))
    await press(" ")
    expect(row("4321")!.getAttribute("aria-selected")).toBe("true")
    expect(chosen).toEqual(["value 4321 item-press"])
    await press("Home")
    await settled()
    expect(focused()).toBe("r0")
    expect(faults(root)).toEqual([])
  })

  it("a listbox: given its collection before it is defined, and a new one as the page filters, a row kept and moved goes on from its new place", async () => {
    style(BOX)
    // Its markup in a document of no page: the element is not defined there, and is defined as
    // it comes into this one.
    const elsewhere = document.implementation.createHTMLDocument("")
    elsewhere.body.innerHTML = `
      <button id="before">Before</button>
      <kui-listbox kui-id="lb">
        <div kui-part="root" class="rows" aria-label="Rows"></div>
      </kui-listbox>`
    const host = elsewhere.querySelector("kui-listbox")!
    expect(host).not.toBeInstanceOf(customElements.get("kui-listbox")!)
    const rows = windowed(elsewhere.querySelector<HTMLElement>('[kui-part="root"]')!, {
      prefix: "r",
      idBy: "id",
    })
    const first = rows.collection()
    host.virtualized = first
    const { root, show } = markup("")
    show()
    root.append(...elsewhere.body.children)
    expect(host).toBeInstanceOf(customElements.get("kui-listbox")!)
    expect(host.virtualized).toBe(first)
    rows.paint()
    await settled()
    const row = (value: string) => root.querySelector<HTMLElement>(`#r${value}`)!
    expect(row("3").getAttribute("aria-setsize")).toBe(String(COUNT))
    root.querySelector<HTMLElement>("#before")!.focus()
    await press("Tab")
    await presses("ArrowDown", 10)
    expect(focused()).toBe("r10")
    // "Row 10" is the second row with a "1" in it: the page keeps its element and writes its
    // new place, then gives the list the collection it is of.
    rows.filter((value) => value.includes("1"))
    host.virtualized = rows.collection()
    await settled()
    expect(focused()).toBe("r10")
    expect(row("10").hasAttribute("data-highlighted")).toBe(true)
    expect(row("10").getAttribute("aria-posinset")).toBe("2")
    expect(row("10").getAttribute("aria-setsize")).toBe(String(rows.collection().count))
    await press("ArrowDown")
    expect(focused()).toBe("r11")
    expect(row("11").getAttribute("aria-posinset")).toBe("3")
    await presses("ArrowUp", 2)
    expect(focused()).toBe("r1")
    expect(row("1").getAttribute("aria-posinset")).toBe("1")
  })

  it("a select: opens on its chosen row, wherever that is among them all", async () => {
    style(BOX)
    const { root, own, show } = markup(`
      <kui-select kui-id="s" default-value="7000">
        <button kui-part="trigger" id="trigger"><span kui-part="value"></span></button>
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Rows"><div class="rows"></div></div>
          </div>
        </div>
      </kui-select>`)
    const host = own<Elements["kui-select"]>("kui-select")
    // The page's own element, held: no lookup finds it while the popup is closed.
    const box = own(".rows")
    const rows = windowed(box, { prefix: "r", idBy: "id" })
    // Given before it is in the page.
    host.virtualized = rows.collection()
    const chosen = hear(host, "value-change", "value")
    show()
    own("#trigger").click()
    await expect.poll(focused).toBe("r7000")
    const row = (value: string) => document.querySelector<HTMLElement>(`#r${value}`)!
    expect(row("7000").getAttribute("aria-selected")).toBe("true")
    expect(row("7000").getAttribute("aria-posinset")).toBe("7001")
    expect(rows.drawn()).toBe(SEEN)
    await press("ArrowDown")
    expect(focused()).toBe("r7001")
    await press("Enter")
    expect(chosen).toEqual(["value 7001 item-press"])
    await expect.poll(() => own('[kui-part="value"]').textContent).toBe("Row 7001")
    expect(faults(root)).toEqual([])
    // Closed, its list is out of the page; opened again, it is the same element, and the rows
    // the page left in it are taken again.
    await expect.poll(() => box.isConnected).toBe(false)
    own("#trigger").click()
    await expect.poll(focused).toBe("r7001")
    expect(row("7001").getAttribute("aria-selected")).toBe("true")
    expect(row("7001").getAttribute("aria-posinset")).toBe("7002")
    await press("ArrowUp")
    expect(focused()).toBe("r7000")
  })

  it("a combobox: the page filters by the text it is told, and draws what is left; its empty part shows at none", async () => {
    style(BOX)
    const { own, show } = markup(`
      <kui-combobox kui-id="c">
        <input kui-part="input" aria-label="Row" />
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Rows">
              <div class="rows"></div>
              <div kui-part="empty" id="c-empty">Nothing found</div>
            </div>
          </div>
        </div>
      </kui-combobox>`)
    const host = own<Elements["kui-combobox"]>("kui-combobox")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const rows = windowed(own(".rows"), { prefix: "c-", idBy: "kui-id" })
    host.virtualized = rows.collection()
    // As a page filters: told the text, it gives what is left a moment later.
    host.addEventListener("input-value-change", (event) => {
      const text = event.detail.inputValue.toLowerCase()
      queueMicrotask(() => {
        rows.filter((value) => name(value).toLowerCase().includes(text))
        host.virtualized = rows.collection()
      })
    })
    const chosen = hear(host, "value-change", "value")
    show()
    const lit = () => {
      const named = input.getAttribute("aria-activedescendant")
      const row = named ? document.getElementById(named) : null
      return { named, place: row?.getAttribute("aria-posinset") ?? null }
    }
    const empty = () => document.getElementById("c-empty")
    input.focus()
    // The first opens the list, on nothing.
    await presses("ArrowDown", 14)
    expect(lit()).toEqual({ named: "c-12", place: "13" })
    expect(rows.drawn()).toBe(SEEN)
    // Nineteen rows hold it: what the arrows were on is forgotten.
    await userEvent.keyboard("999")
    await settled()
    expect(lit()).toEqual({ named: null, place: null })
    expect(rows.drawn()).toBe(SEEN)
    expect(document.querySelector('[kui-part="popup"] [hidden]')).toBe(null)
    expect(empty()).toBe(null)
    await presses("ArrowDown", 1)
    expect(lit()).toEqual({ named: "c-999", place: "1" })
    // None holds it.
    await userEvent.keyboard("z")
    await settled()
    expect(rows.drawn()).toBe(0)
    expect(empty()).not.toBe(null)
    expect(lit()).toEqual({ named: null, place: null })
    await press("Backspace")
    await settled()
    expect(empty()).toBe(null)
    await presses("ArrowDown", 2)
    expect(lit()).toEqual({ named: "c-1999", place: "2" })
    await press("Enter")
    expect(chosen).toEqual(["value 1999 item-press"])
    expect(input.value).toBe("Row 1999")
  })

  it("an autocomplete: with nothing highlighted after typing, Enter keeps the text as typed", async () => {
    style(BOX)
    const { own, show } = markup(`
      <kui-autocomplete kui-id="a">
        <input kui-part="input" aria-label="Row" />
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Rows"><div class="rows"></div></div>
          </div>
        </div>
      </kui-autocomplete>`)
    const host = own<Elements["kui-autocomplete"]>("kui-autocomplete")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const rows = windowed(own(".rows"), { prefix: "a-", idBy: "kui-id" })
    host.virtualized = rows.collection()
    // Its text is its value: the page filters by what `value-change` tells it.
    host.addEventListener("value-change", (event) => {
      const text = event.detail.value.toLowerCase()
      queueMicrotask(() => {
        rows.filter((value) => name(value).toLowerCase().includes(text))
        host.virtualized = rows.collection()
      })
    })
    const opened = hear(host, "open-change", "open")
    show()
    const named = () => input.getAttribute("aria-activedescendant")
    input.focus()
    await presses("ArrowDown", 14)
    expect(named()).toBe("a-12")
    await userEvent.keyboard("999")
    await settled()
    expect(named()).toBe(null)
    await press("Enter")
    await settled()
    expect(input.value).toBe("999")
    expect(opened.at(-1)).toMatch(/^open false/)
    await presses("ArrowDown", 2)
    expect(named()).toBe("a-999")
    expect(document.getElementById("a-999")!.getAttribute("aria-posinset")).toBe("1")
  })

  it("a command: highlighted from the start, round to the last of them all, the page's filter, and its empty part at none", async () => {
    style(BOX)
    const { root, own, show } = markup(`
      <kui-command kui-id="m" loop>
        <div kui-part="root">
          <input kui-part="input" aria-label="Command" />
          <div kui-part="list" aria-label="Commands">
            <div class="rows"></div>
            <div kui-part="empty" id="m-empty">Nothing found</div>
          </div>
        </div>
      </kui-command>`)
    const host = own<Elements["kui-command"]>("kui-command")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const rows = windowed(own(".rows"), { prefix: "m-", idBy: "kui-id" })
    host.virtualized = rows.collection()
    host.addEventListener("input-value-change", (event) => {
      const text = event.detail.inputValue
      queueMicrotask(() => {
        rows.filter((value) => value.includes(text))
        host.virtualized = rows.collection()
      })
    })
    const told = hear(host, "highlighted-value-change", "highlightedValue")
    const ran: string[] = []
    host.addEventListener("select", (event) => ran.push(event.detail.value))
    show()
    rows.paint()
    await settled()
    const row = (value: string) => document.getElementById(`m-${value}`)
    const active = () => input.getAttribute("aria-activedescendant")
    expect(row("0")!.hasAttribute("data-highlighted")).toBe(true)
    expect(row("3")!.getAttribute("aria-setsize")).toBe(String(COUNT))
    expect(row("3")!.getAttribute("aria-posinset")).toBe("4")
    input.focus()
    await settled()
    expect(active()).toBe("m-0")
    // A step back from the first goes round to the last, which is brought in.
    await presses("ArrowUp", 1)
    expect(active()).toBe(`m-${COUNT - 1}`)
    expect(row(String(COUNT - 1))!.getAttribute("aria-posinset")).toBe(String(COUNT))
    expect(row("0")).toBe(null)
    expect(rows.drawn()).toBe(SEEN)
    expect(told.at(-1)).toBe(`highlightedValue ${COUNT - 1} list-navigation`)
    await press("ArrowUp")
    await press("Enter")
    expect(ran).toEqual([String(COUNT - 2)])
    // Focus never left the input.
    expect(document.activeElement).toBe(input)
    // What the page leaves is every row drawn, all shown, the first highlighted.
    await userEvent.keyboard("12")
    await settled()
    expect(root.querySelectorAll("[hidden]").length).toBe(0)
    expect(active()).toBe("m-12")
    expect(row("12")!.getAttribute("aria-posinset")).toBe("1")
    expect(row("112")!.getAttribute("aria-posinset")).toBe("2")
    expect(document.getElementById("m-empty")).toBe(null)
    await press("ArrowDown")
    expect(active()).toBe("m-112")
    // Nothing left: the empty part is drawn.
    await userEvent.keyboard("z")
    await settled()
    expect(rows.drawn()).toBe(0)
    expect(document.getElementById("m-empty")).not.toBe(null)
    expect(active()).toBe(null)
  })
})
