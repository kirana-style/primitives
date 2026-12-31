// A virtualized list whose highlight its caller holds. Three things come in an order no one
// chooses: the next key, the row the last one asked for, and the caller's answer. Here rows are
// drawn, and the caller answers, only when a test says so, so the order is the test's.
import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { bind } from "../../packages/core/src/bind.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import { createCommand } from "../../packages/core/src/command.ts"
import type { Part, ChangeDetails } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import type { ListCollection } from "../../packages/core/src/services/list.ts"
import { find, mount } from "./page.ts"

const COUNT = 1000
const ROW = 20
const SEEN = 5
const name = (index: number) => `Row ${index}`

/** Rows in a box that scrolls: those in view and one past each end, drawn by `paint`. */
function windowed(host: HTMLElement, draw: (index: number, element: HTMLElement) => () => void) {
  host.style.cssText = `position: relative; height: ${SEEN * ROW}px; overflow-y: auto`
  const spacer = document.createElement("div")
  spacer.style.height = `${COUNT * ROW}px`
  host.append(spacer)
  const drawn = new Map<number, { element: HTMLElement; undo: () => void }>()
  onTestFinished(() => {
    for (const each of drawn.values()) each.undo()
  })
  return {
    scrollToIndex(index: number) {
      const top = index * ROW
      if (top < host.scrollTop) host.scrollTop = top
      else if (top + ROW > host.scrollTop + host.clientHeight) {
        host.scrollTop = top + ROW - host.clientHeight
      }
    },
    paint() {
      const first = Math.max(0, Math.floor(host.scrollTop / ROW) - 1)
      const last = Math.min(COUNT - 1, Math.ceil((host.scrollTop + host.clientHeight) / ROW))
      for (const [index, row] of drawn) {
        if (index >= first && index <= last) continue
        drawn.delete(index)
        row.element.remove()
        row.undo()
      }
      for (let index = first; index <= last; index++) {
        if (drawn.has(index)) continue
        const element = document.createElement("div")
        element.textContent = name(index)
        element.style.cssText = `position: absolute; inset-inline: 0; top: ${index * ROW}px; height: ${ROW}px`
        spacer.append(element)
        drawn.set(index, { element, undo: draw(index, element) })
      }
    },
  }
}

interface Held {
  id: string
  virtualized: ListCollection
  highlightedValue: string | null | undefined
  onHighlightedValueChange: (value: string | null, by: ChangeDetails) => void
}

interface Made {
  input: Part
  box: Part
  item(value: string, options: () => { id: string; index: number }): Part
  start(): () => void
}

const LISTS: Record<string, (props: ReturnType<typeof signal<Held>>) => Made> = {
  combobox(held) {
    const props = signal({ ...held.peek(), inline: true })
    onTestFinished(held.subscribe(() => props.set({ ...held.peek(), inline: true })))
    const made = createCombobox<string>(props)
    return { input: made.input, box: made.popup, item: made.item, start: () => made.mount() }
  },
  command(props) {
    const made = createCommand(props)
    return { input: made.input, box: made.list, item: made.item, start: () => made.mount() }
  },
}

/** Lets what a key queued run, as between two keys: no frame passes, and no row is drawn. */
const task = () => new Promise((resolve) => setTimeout(resolve, 0))

/** One of the lists, held on "Row 2" by a caller who keeps what it is told until `answer`. */
async function listOf(kind: string) {
  const root = mount(`<input id="input" /><div id="list"></div>`)
  const host = find(root, "list")
  const input = find<HTMLInputElement>(root, "input")
  const asked: (string | null)[] = []
  const reasons: string[] = []
  const caller = { refuses: false }
  const held = signal<Held>({
    id: "x",
    virtualized: { count: COUNT, label: name, scrollToIndex: (index) => rows.scrollToIndex(index) },
    highlightedValue: name(2),
    onHighlightedValueChange(value, by) {
      reasons.push(by.reason)
      if (caller.refuses) by.cancel()
      else asked.push(value)
    },
  })
  const made = LISTS[kind]!(held)
  const rows = windowed(host, (index, element) =>
    bind(
      element,
      made.item(name(index), () => ({ id: `x-${index}`, index }))
    )
  )
  onTestFinished(made.start())
  onTestFinished(bind(input, made.input))
  onTestFinished(bind(host, made.box))
  rows.paint()
  input.focus()
  await task()
  asked.length = reasons.length = 0
  const give = (value: string | null) => held.set({ ...held.peek(), highlightedValue: value })
  return {
    host,
    caller,
    reasons,
    give,
    held: () => held.peek().highlightedValue,
    paint: () => rows.paint(),
    lit: () =>
      [...host.querySelectorAll("[data-highlighted]")].map((each) => each.textContent).join(),
    async down(times = 1) {
      for (let step = 0; step < times; step++) {
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
        await task()
      }
    },
    /** The caller gives back all it was told, in that order, each in a task of its own. */
    async answer() {
      while (asked.length > 0) {
        give(asked.shift()!)
        await task()
      }
    },
  }
}

for (const kind of Object.keys(LISTS)) {
  describe(`a virtualized ${kind} whose caller holds the highlight`, () => {
    it("counts every arrow pressed before the page draws, answered between them", async () => {
      const list = await listOf(kind)
      for (let step = 0; step < 40; step++) {
        await list.down()
        await list.answer()
      }
      list.paint()
      await list.answer()
      expect(list.lit()).toBe("Row 42")
      expect(list.held()).toBe("Row 42")
      // The row that arrives is told as the key's move it is.
      expect(new Set(list.reasons)).toEqual(new Set(["list-navigation"]))
    })

    it("counts every arrow past the rows drawn, answered only once the page has drawn", async () => {
      const list = await listOf(kind)
      // Rows 3 to 5 are drawn: each is the caller's to give before the next is asked for.
      for (let step = 0; step < 3; step++) {
        await list.down()
        await list.answer()
      }
      expect(list.lit()).toBe("Row 5")
      await list.down(20)
      // Showing the caller's own row again has not scrolled the list back to it.
      expect(list.host.scrollTop).toBe(26 * ROW - list.host.clientHeight)
      list.paint()
      await list.answer()
      expect(list.lit()).toBe("Row 25")
      await list.down()
      await list.answer()
      list.paint()
      await list.answer()
      expect(list.lit()).toBe("Row 26")
    })

    it("goes on from the row the caller gives while another is on its way", async () => {
      const list = await listOf(kind)
      list.give(name(5))
      await task()
      await list.down()
      list.give(name(4))
      await task()
      list.paint()
      await task()
      expect(list.lit()).toBe("Row 4")
      await list.down()
      await list.answer()
      expect(list.lit()).toBe("Row 5")
    })

    it("stays on the row of a caller who gives no other, and steps from it", async () => {
      const list = await listOf(kind)
      list.give(name(5))
      await task()
      await list.down()
      list.paint()
      await task()
      expect(list.lit()).toBe("Row 5")
      expect(list.held()).toBe("Row 5")
      await list.answer()
      expect(list.lit()).toBe("Row 6")
    })
  })
}

describe("a virtualized combobox whose caller answers or refuses a move", () => {
  it("tells the row that arrives as the move of the key that asked for it", async () => {
    const list = await listOf("combobox")
    list.give(name(5))
    await task()
    await list.down()
    await list.answer()
    list.paint()
    await list.answer()
    expect(list.lit()).toBe("Row 6")
    expect(new Set(list.reasons)).toEqual(new Set(["list-navigation"]))
  })

  it("does not go to the row the refused arrow asked for", async () => {
    const list = await listOf("combobox")
    list.give(name(5))
    await task()
    list.caller.refuses = true
    await list.down()
    list.paint()
    await task()
    expect(list.reasons).toEqual(["list-navigation"])
    expect(list.lit()).toBe("Row 5")
    list.caller.refuses = false
    await list.down()
    await list.answer()
    expect(list.lit()).toBe("Row 6")
  })
})
