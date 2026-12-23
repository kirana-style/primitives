import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import type { ChangeDetails } from "../../packages/core/src/part.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { faults } from "../../packages/core/src/testing.ts"
import "../../packages/web/src/index.ts"
import { focused, style } from "./page.ts"

/**
 * A custom element's list item is the page's own element, which the page may keep and give
 * another `kui-value`: a page that draws again in place, or a virtualizer that keeps its rows by
 * their place and writes into each the row that is there now. The item answers for the value
 * its element has now, as every other adapter's does.
 */

type Told = CustomEvent<Record<string, unknown> & { details?: ChangeDetails }>
type Elements = HTMLElementTagNameMap

/** What an element told, as `"value cherry item-press"`. */
function hear(host: EventTarget, event: string, prop: string): string[] {
  const heard: string[] = []
  host.addEventListener(event, (told) => {
    const { detail } = told as Told
    heard.push(`${prop} ${String(detail[prop])} ${detail.details?.reason ?? ""}`.trim())
  })
  return heard
}

/**
 * Markup for one test, made before it is in the page so the test can hold its own elements (a
 * popup is out of the page while it is closed, and no lookup finds it then), and put in the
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
  const rows = () => Array.from(root.querySelectorAll<HTMLElement>("[data-row]"))
  return { root, own, rows, show: () => document.body.append(root) }
}

/** The values the page first draws its rows with, then the ones it gives the same rows. */
const FIRST = ["apple", "banana"]
const SECOND = ["cherry", "date"]
const named = (value: string) => value[0]!.toUpperCase() + value.slice(1)

/**
 * A row for each of the first values, as the page writes them: `inner` after its name, `own`
 * among its attributes (`{at}` its place), `text` among its name's (an item's text part).
 */
const written = (part: string, inner = "", own = "", text = "") =>
  FIRST.map(
    (value, at) =>
      `<div kui-part="${part}" kui-value="${value}" data-row="${at}" ${own.replaceAll("{at}", String(at))}><span class="name" ${text}>${named(value)}</span>${inner}</div>`
  ).join("")

/** The page keeps its rows where they are and gives them other values, with their names. */
function give(rows: readonly HTMLElement[], values = SECOND) {
  rows.forEach((row, at) => {
    row.setAttribute("kui-value", values[at]!)
    row.querySelector(".name")!.textContent = named(values[at]!)
  })
}

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))
async function presses(key: string, times: number) {
  for (let each = 0; each < times; each++) await press(key)
  await settled()
}

describe("a custom element's item whose page gives it another value", () => {
  it("in a listbox, is chosen, highlighted and told as the value it has now", async () => {
    const { own, rows, show } = markup(`
      <kui-listbox kui-id="lb">
        <div kui-part="root" aria-label="Fruit">
          ${written("item", '<span kui-part="indicator">✓</span>')}
        </div>
      </kui-listbox>`)
    const host = own<Elements["kui-listbox"]>("kui-listbox")
    const chosen = hear(host, "value-change", "value")
    show()
    await settled()
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    give([first, second])
    await settled()
    await userEvent.click(first)
    expect(chosen).toEqual(["value cherry item-press"])
    expect(first.getAttribute("aria-selected")).toBe("true")
    expect(first.textContent).toBe("Cherry✓")
    await press("ArrowDown")
    expect(second.hasAttribute("data-highlighted")).toBe(true)
    await press("Enter")
    expect(chosen.at(-1)).toBe("value date item-press")
    expect(second.getAttribute("aria-selected")).toBe("true")
    expect(first.getAttribute("aria-selected")).toBe("false")
    // A value the page gives the list is the row's that has it now, and the old one is none's.
    host.value = "cherry"
    await settled()
    expect(first.getAttribute("aria-selected")).toBe("true")
    expect(second.textContent).toBe("Date")
    host.value = "banana"
    await settled()
    expect(rows().filter((row) => row.getAttribute("aria-selected") === "true")).toEqual([])
  })

  it("in a select, is chosen as the value it has now, and its text is the trigger's", async () => {
    const { root, own, rows, show } = markup(`
      <kui-select kui-id="s">
        <button kui-part="trigger" data-testid="trigger"><span kui-part="value"></span></button>
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Fruit">
              ${written("item", '<span kui-part="item-indicator">✓</span>', "", 'kui-part="item-text"')}
            </div>
          </div>
        </div>
      </kui-select>`)
    const host = own<Elements["kui-select"]>("kui-select")
    const chosen = hear(host, "value-change", "value")
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    show()
    own('[data-testid="trigger"]').click()
    await expect.poll(() => first.isConnected).toBe(true)
    await settled()
    give([first, second])
    await settled()
    await userEvent.click(first)
    expect(chosen).toEqual(["value cherry item-press"])
    await expect.poll(() => own('[kui-part="value"]').textContent).toBe("Cherry")
    await expect.poll(() => first.isConnected).toBe(false)
    own('[data-testid="trigger"]').click()
    await expect.poll(() => first.hasAttribute("data-highlighted")).toBe(true)
    expect(first.getAttribute("aria-selected")).toBe("true")
    expect(first.textContent).toBe("Cherry✓")
    await press("ArrowDown")
    expect(second.hasAttribute("data-highlighted")).toBe(true)
    await press("Enter")
    expect(chosen.at(-1)).toBe("value date item-press")
    await expect.poll(() => own('[kui-part="value"]').textContent).toBe("Date")
    expect(faults(root)).toEqual([])
  })

  it("in a combobox, is highlighted, chosen and told as the value it has now", async () => {
    const { own, rows, show } = markup(`
      <kui-combobox kui-id="c">
        <input kui-part="input" aria-label="Fruit" />
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Fruit">
              ${written("item", '<span kui-part="item-indicator">✓</span>', 'kui-id="c-{at}"')}
            </div>
          </div>
        </div>
      </kui-combobox>`)
    const host = own<Elements["kui-combobox"]>("kui-combobox")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const chosen = hear(host, "value-change", "value")
    const lit = hear(host, "highlighted-value-change", "highlightedValue")
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    show()
    input.focus()
    // The first opens the list, on nothing.
    await presses("ArrowDown", 1)
    expect(first.isConnected).toBe(true)
    give([first, second])
    await settled()
    await presses("ArrowDown", 1)
    expect(input.getAttribute("aria-activedescendant")).toBe("c-0")
    expect(lit.at(-1)).toMatch(/^highlightedValue cherry /)
    await presses("ArrowDown", 1)
    expect(lit.at(-1)).toMatch(/^highlightedValue date /)
    await presses("ArrowUp", 1)
    await press("Enter")
    expect(chosen).toEqual(["value cherry item-press"])
    expect(input.value).toBe("Cherry")
    await presses("ArrowDown", 1)
    await expect.poll(() => first.getAttribute("aria-selected")).toBe("true")
    expect(first.textContent).toBe("Cherry✓")
    await userEvent.click(second)
    expect(chosen.at(-1)).toBe("value date item-press")
    expect(input.value).toBe("Date")
  })

  it("in an autocomplete, is highlighted and told as the value it has now", async () => {
    const { own, rows, show } = markup(`
      <kui-autocomplete kui-id="a">
        <input kui-part="input" aria-label="Fruit" />
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup" aria-label="Fruit">
              ${written("item", "", 'kui-id="a-{at}"')}
            </div>
          </div>
        </div>
      </kui-autocomplete>`)
    const host = own<Elements["kui-autocomplete"]>("kui-autocomplete")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const lit = hear(host, "highlighted-value-change", "highlightedValue")
    const told = hear(host, "value-change", "value")
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    show()
    input.focus()
    await presses("ArrowDown", 1)
    expect(first.isConnected).toBe(true)
    give([first, second])
    await settled()
    await presses("ArrowDown", 2)
    expect(input.getAttribute("aria-activedescendant")).toBe("a-1")
    expect(lit.at(-1)).toMatch(/^highlightedValue date /)
    // Its value is its text: the item's name.
    await press("Enter")
    expect(told.at(-1)).toBe("value Date item-press")
    expect(input.value).toBe("Date")
  })

  it("in a command, is highlighted, run and told as the value it has now", async () => {
    const { own, rows, show } = markup(`
      <kui-command kui-id="m">
        <div kui-part="root">
          <input kui-part="input" aria-label="Command" />
          <div kui-part="list" aria-label="Commands">
            ${written("item", "", 'kui-id="m-{at}"')}
          </div>
        </div>
      </kui-command>`)
    const host = own<Elements["kui-command"]>("kui-command")
    const input = own<HTMLInputElement>('[kui-part="input"]')
    const lit = hear(host, "highlighted-value-change", "highlightedValue")
    const ran: string[] = []
    host.addEventListener("select", (event) => ran.push(event.detail.value))
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    show()
    await settled()
    expect(first.hasAttribute("data-highlighted")).toBe(true)
    // The highlighted row is given another value: it is still the first, and has the highlight.
    give([first, second])
    await settled()
    expect(first.hasAttribute("data-highlighted")).toBe(true)
    input.focus()
    await settled()
    expect(input.getAttribute("aria-activedescendant")).toBe("m-0")
    await press("Enter")
    expect(ran).toEqual(["cherry"])
    await presses("ArrowDown", 1)
    expect(lit.at(-1)).toMatch(/^highlightedValue date /)
    await press("Enter")
    expect(ran).toEqual(["cherry", "date"])
    await userEvent.click(first)
    expect(ran.at(-1)).toBe("cherry")
  })

  it("in a menu's radio group, is checked and told as the value it has now", async () => {
    const { own, rows, show } = markup(`
      <kui-menu kui-id="mn">
        <button kui-part="trigger" data-testid="trigger">View</button>
        <div kui-part="portal">
          <div kui-part="positioner">
            <div kui-part="popup">
              <div kui-part="radio-group">
                ${written("radio-item", '<span kui-part="radio-item-indicator">•</span>', 'kui-close-on-click="false"')}
              </div>
            </div>
          </div>
        </div>
      </kui-menu>`)
    // Told from the group, which is drawn at the page's end.
    const chosen = hear(document.body, "value-change", "value")
    const [first, second] = rows() as [HTMLElement, HTMLElement]
    show()
    own('[data-testid="trigger"]').click()
    await expect.poll(() => first.isConnected).toBe(true)
    await settled()
    give([first, second])
    await settled()
    await userEvent.click(first)
    expect(chosen).toEqual(["value cherry item-press"])
    expect(first.getAttribute("aria-checked")).toBe("true")
    expect(first.textContent).toBe("Cherry•")
    await userEvent.click(second)
    expect(chosen.at(-1)).toBe("value date item-press")
    expect(second.getAttribute("aria-checked")).toBe("true")
    expect(first.getAttribute("aria-checked")).toBe("false")
    expect(first.textContent).toBe("Cherry")
    await press("Escape")
  })
})

const COUNT = 1000
const SEEN = 12
const VALUES = Array.from({ length: COUNT }, (_, at) => String(at))
const name = (value: string) => `Row ${value}`

// A list's box, as tall as some rows: what a virtualizer measures.
const BOX = `.rows { display: block; block-size: 240px; overflow-y: auto; font: 14px/20px sans-serif; }`

/**
 * A virtualizer that keeps its rows by their place: `SEEN` elements, made once, each given the
 * row that is at its place now (its `kui-value`, its `kui-index` and its name, `first` written
 * first). Each element keeps its id. It draws again a moment after it is asked to move, and as
 * its holder comes into the page (a popup's list).
 */
function byPlace(
  holder: HTMLElement,
  given: { prefix: string; idBy: "id" | "kui-id"; first: "value" | "index" }
) {
  let start = 0
  let pending = false
  const slots: HTMLElement[] = []
  const paint = () => {
    if (!holder.isConnected) return
    start = Math.max(0, Math.min(start, COUNT - SEEN))
    for (let slot = 0; slot < SEEN; slot++) {
      let row = slots[slot]
      if (!row) {
        row = document.createElement("div")
        row.setAttribute("kui-part", "item")
        row.setAttribute(given.idBy, `${given.prefix}${slot}`)
        holder.append(row)
        slots.push(row)
      }
      const index = start + slot
      const value = VALUES[index]!
      const each = row
      const writes = [
        () => each.setAttribute("kui-value", value),
        () => each.setAttribute("kui-index", String(index)),
      ]
      if (given.first === "index") writes.reverse()
      for (const write of writes) write()
      row.textContent = name(value)
    }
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
    collection(): ListCollection {
      return {
        count: COUNT,
        label: (index) => name(VALUES[index]!),
        indexOf: (value) => VALUES.indexOf(value as string),
        scrollToIndex(index) {
          if (index >= start && index < start + SEEN) return
          start = index < start ? index : index - SEEN + 1
          soon()
        },
      }
    },
    /** Scrolled by rows, as a wheel scrolls it: each element is given the row now at its place. */
    scroll(by: number) {
      start += by
      paint()
    },
  }
}

describe("a virtualized list whose page keeps its rows by place", () => {
  for (const first of ["value", "index"] as const) {
    it(`a listbox (each row's ${first} written first): the keys go to, and choose, the row each element holds now, and the highlight stays on its row as the rows move`, async () => {
      style(BOX)
      const { root, own, show } = markup(`
        <button id="before">Before</button>
        <kui-listbox kui-id="lb">
          <div kui-part="root" class="rows" aria-label="Rows"></div>
        </kui-listbox>`)
      const host = own<Elements["kui-listbox"]>("kui-listbox")
      const rows = byPlace(own('[kui-part="root"]'), { prefix: "r", idBy: "id", first })
      const chosen = hear(host, "value-change", "value")
      host.virtualized = rows.collection()
      show()
      await settled()
      const at = () => {
        const row = document.activeElement as HTMLElement
        return { text: row.textContent, place: row.getAttribute("aria-posinset") }
      }
      own("#before").focus()
      await press("Tab")
      expect(at()).toEqual({ text: "Row 0", place: "1" })
      // Past the window: the elements are given the rows after.
      await presses("ArrowDown", 15)
      expect(at()).toEqual({ text: "Row 15", place: "16" })
      await press(" ")
      expect(chosen).toEqual(["value 15 item-press"])
      expect(document.activeElement!.getAttribute("aria-selected")).toBe("true")
      // The page moves its rows on by one: the row with the highlight is the element before.
      const held = document.activeElement
      rows.scroll(1)
      await settled()
      expect(at()).toEqual({ text: "Row 15", place: "16" })
      expect(document.activeElement).not.toBe(held)
      expect(document.activeElement!.hasAttribute("data-highlighted")).toBe(true)
      expect(document.activeElement!.getAttribute("aria-selected")).toBe("true")
      expect(root.querySelectorAll("[data-highlighted]").length).toBe(1)
      await press("ArrowDown")
      expect(at()).toEqual({ text: "Row 16", place: "17" })
      await press(" ")
      expect(chosen.at(-1)).toBe("value 16 item-press")
      await press("Home")
      await settled()
      expect(at()).toEqual({ text: "Row 0", place: "1" })
      expect(focused()).toBe("r0")
      expect(faults(root)).toEqual([])
    })

    it(`a combobox (each row's ${first} written first): the arrows highlight, Enter chooses, and the input names, the row each element holds now`, async () => {
      style(BOX)
      const { root, own, show } = markup(`
        <kui-combobox kui-id="c">
          <input kui-part="input" aria-label="Row" />
          <div kui-part="portal">
            <div kui-part="positioner">
              <div kui-part="popup" aria-label="Rows"><div class="rows"></div></div>
            </div>
          </div>
        </kui-combobox>`)
      const host = own<Elements["kui-combobox"]>("kui-combobox")
      const input = own<HTMLInputElement>('[kui-part="input"]')
      const rows = byPlace(own(".rows"), { prefix: "c-", idBy: "kui-id", first })
      host.virtualized = rows.collection()
      const chosen = hear(host, "value-change", "value")
      const told = hear(host, "highlighted-value-change", "highlightedValue")
      show()
      const lit = () => {
        const row = document.getElementById(input.getAttribute("aria-activedescendant") ?? "")
        return { text: row?.textContent, place: row?.getAttribute("aria-posinset") }
      }
      input.focus()
      // The first opens the list, on nothing.
      await presses("ArrowDown", 1)
      await presses("ArrowDown", 15)
      expect(lit()).toEqual({ text: "Row 14", place: "15" })
      expect(told.at(-1)).toMatch(/^highlightedValue 14 /)
      // The page moves its rows on by one: the row with the highlight is the element before.
      const held = input.getAttribute("aria-activedescendant")
      rows.scroll(1)
      await settled()
      expect(lit()).toEqual({ text: "Row 14", place: "15" })
      expect(input.getAttribute("aria-activedescendant")).not.toBe(held)
      expect(root.ownerDocument.querySelectorAll("[data-highlighted]").length).toBe(1)
      await press("Enter")
      expect(chosen).toEqual(["value 14 item-press"])
      expect(input.value).toBe("Row 14")
      await presses("ArrowDown", 1)
      await presses("ArrowDown", 1)
      expect(lit()).toEqual({ text: "Row 15", place: "16" })
      await press("Enter")
      expect(chosen.at(-1)).toBe("value 15 item-press")
    })
  }
})
