// What a root hands the core and its caller when its values are objects. A Vue `ref`, a
// `reactive` and a reactive list hand an object on as a reactive proxy of it, and the core
// compares values by identity: a root that handed the core the proxy had nothing chosen, however
// it was chosen, and a virtualized list was asked for the proxy, which is no row.
import { createApp, reactive, toRaw } from "vue"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import * as pages from "./values.ts"
import type { Given, Hold, Page, Row } from "./values.ts"

const { ROWS } = pages
const HOLDS: Hold[] = ["own", "ref", "shallow"]
const [, B, C] = ROWS as [Row, Row, Row]

/**
 * The rows as a caller's list gives them: its own objects, or a reactive list of them, which
 * hands each row on as Vue's proxy of it.
 */
const LISTS = { plain: ROWS, reactive: reactive([...ROWS]) as readonly Row[] }
type List = keyof typeof LISTS

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

interface Drawn {
  page: Page
  /** Each value the root told, in order. */
  told: unknown[]
  /** Each value a virtualized list's `indexOf` was asked for. */
  asked: unknown[]
  /** Each list of open branches a tree told. */
  opened: unknown[]
  by(id: string): HTMLElement
}

type Options = Pick<Given, "hold" | "multiple" | "several" | "actions"> & { list?: List }

/** Draws a page into the document, taken away when the test ends. */
async function draw(make: (given: Given) => Page, options: Options): Promise<Drawn> {
  const told: unknown[] = []
  const asked: unknown[] = []
  const opened: unknown[] = []
  const host = document.createElement("div")
  document.body.append(host)
  let page: Page | undefined
  const app = createApp({
    setup() {
      page = make({
        ...options,
        rows: LISTS[options.list ?? "plain"],
        told: (value) => void told.push(value),
        asked: (value) => void asked.push(value),
        opened: (value) => void opened.push(value),
      })
      return page.render
    },
  })
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    host.remove()
  })
  await tick()
  const by = (id: string) => {
    const found = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
    if (!found) throw new Error(`nothing in the page is "${id}"`)
    return found
  }
  return { page: page!, told, asked, opened, by }
}

const press = async (element: HTMLElement) => {
  await userEvent.click(element)
  await tick()
}

/** What was told is the row itself, or a list of only the row: never Vue's proxy of it. */
function isRow(value: unknown, row: Row, list: boolean) {
  if (!list) return expect(value).toBe(row)
  expect(Array.isArray(value)).toBe(true)
  expect((value as unknown[]).length).toBe(1)
  expect((value as unknown[])[0]).toBe(row)
}

/** What the caller holds is the row, or a list of only the row: a `ref` holds Vue's proxy of it. */
function holds(value: unknown, row: Row, list: boolean) {
  if (!list) return expect(toRaw(value)).toBe(row)
  expect(Array.isArray(value)).toBe(true)
  expect((value as unknown[]).length).toBe(1)
  expect(toRaw((value as unknown[])[0])).toBe(row)
}

/** Every object a virtualized list was asked for is one of the rows themselves, the row among them. */
function askedFor(asked: unknown[], row: Row) {
  const objects = asked.filter((each) => typeof each === "object" && each !== null)
  expect(objects.every((each) => ROWS.includes(each as Row))).toBe(true)
  expect(objects).toContain(row)
}

interface Case {
  page: (given: Given) => Page
  /** Whether the value is a list. */
  list?: boolean
  /** Presses what chooses a row, opening its popup first where it has one. */
  choose(page: Drawn, row: Row): Promise<void>
  /** Opens again what closed as the row was chosen. */
  again?(page: Drawn): Promise<void>
  /** Whether the row's element says it is chosen. */
  chosen(page: Drawn, row: Row): boolean
  /** Whether what opened again is on the row: its highlight, or focus. */
  lands?(page: Drawn, row: Row): boolean
  /** Whether a virtualized list is asked where the chosen row is as it opens again. */
  virtualized?: boolean
  /** Brings the rows into the page where they are in a popup, and `again` would close it. */
  show?(page: Drawn): Promise<void>
}

const opensWith = (trigger: string) => async (page: Drawn, row: Row) => {
  const shown = document.querySelector(`[data-testid="${row.value}"]`)
  if (!shown?.checkVisibility()) await press(page.by(trigger))
  await press(page.by(row.value))
}
const pressing = async (page: Drawn, row: Row) => press(page.by(row.value))
const reopen = (trigger: string) => async (page: Drawn) => {
  await press(page.by(trigger))
}
const says = (attribute: string) => (page: Drawn, row: Row) =>
  page.by(row.value).getAttribute(attribute) === "true"
const highlighted = (page: Drawn, row: Row) => page.by(row.value).hasAttribute("data-highlighted")

const CASES: Record<string, Case> = {
  "a combobox": {
    page: pages.combobox,
    choose: opensWith("trigger"),
    again: reopen("trigger"),
    chosen: says("aria-selected"),
    lands: highlighted,
    virtualized: true,
  },
  "a select": {
    page: pages.select,
    choose: opensWith("trigger"),
    again: reopen("trigger"),
    chosen: says("aria-selected"),
    lands: highlighted,
    virtualized: true,
  },
  "a listbox": {
    page: pages.listbox,
    list: true,
    choose: pressing,
    // Focus comes back into the list at what is chosen.
    async again(page) {
      await press(page.by("away"))
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
      await tick()
    },
    chosen: says("aria-selected"),
    lands: (page, row) => document.activeElement === page.by(row.value),
    virtualized: true,
  },
  "a radio group": { page: pages.radioGroup, choose: pressing, chosen: says("aria-checked") },
  "a segmented control": {
    page: pages.segmentedControl,
    choose: pressing,
    chosen: says("aria-checked"),
  },
  "a tab set": { page: pages.tabs, choose: pressing, chosen: says("aria-selected") },
  "an accordion": {
    page: pages.accordion,
    list: true,
    choose: pressing,
    chosen: says("aria-expanded"),
  },
  "a toggle group": {
    page: pages.toggleGroup,
    list: true,
    choose: pressing,
    chosen: says("aria-pressed"),
  },
  "a menu's radio group": {
    page: pages.menuRadioGroup,
    async choose(page, row) {
      if (!document.querySelector('[role="menu"]')) await press(page.by("trigger"))
      await press(page.by(row.value))
    },
    show: reopen("trigger"),
    chosen: says("aria-checked"),
  },
  "a data grid's rows": {
    page: pages.dataGrid,
    list: true,
    choose: async (page, row) => press(page.by(`${row.value}-cell`)),
    chosen: says("aria-selected"),
  },
  "a navigation menu": {
    page: pages.navigationMenu,
    choose: pressing,
    chosen: says("aria-expanded"),
  },
}

for (const [name, test] of Object.entries(CASES)) {
  describe(`${name} whose values are objects`, () => {
    for (const list of Object.keys(LISTS) as List[]) {
      for (const hold of HOLDS) {
        it(`shows the object chosen as chosen, and tells its caller that object (held: ${hold}, rows: ${list})`, async () => {
          const page = await draw(test.page, { hold, list })
          const several = Boolean(test.list)
          await test.choose(page, B)
          isRow(page.told.at(-1), B, several)
          if (hold !== "own") holds(page.page.held?.value, B, several)
          page.asked.length = 0
          await test.again?.(page)
          expect(test.chosen(page, B)).toBe(true)
          if (test.lands) expect(test.lands(page, B)).toBe(true)
          if (test.virtualized) askedFor(page.asked, B)
          // Another, chosen after it, takes its place.
          await test.choose(page, C)
          isRow(page.told.at(-1), C, several)
          if (hold !== "own") holds(page.page.held?.value, C, several)
          page.asked.length = 0
          await test.again?.(page)
          expect(test.chosen(page, C)).toBe(true)
          expect(test.chosen(page, B)).toBe(false)
          if (test.lands) expect(test.lands(page, C)).toBe(true)
          if (test.virtualized) askedFor(page.asked, C)
        })
      }
    }
    for (const hold of HOLDS.filter((each) => each !== "own")) {
      it(`shows an object its caller sets itself as chosen, the caller holding Vue's proxy of it (held: ${hold})`, async () => {
        const page = await draw(test.page, { hold })
        // A row read from a reactive list: Vue's proxy of it, which a `shallowRef` keeps too.
        page.page.held!.value = test.list ? [reactive(B)] : reactive(B)
        await tick()
        await (test.show ?? test.again)?.(page)
        expect(test.chosen(page, B)).toBe(true)
        expect(test.chosen(page, C)).toBe(false)
        if (test.lands) expect(test.lands(page, B)).toBe(true)
        if (test.virtualized) askedFor(page.asked, B)
      })
    }
  })
}

describe("a combobox and a select whose `items` hold Vue's proxies of their values", () => {
  const input = () => document.querySelector<HTMLInputElement>('[data-testid="input"]')!.value
  const shown = () => document.querySelector('[data-testid="shown"]')!.textContent
  const cases = [
    { name: "a combobox", page: pages.comboboxOfItems, label: input },
    { name: "a select", page: pages.selectOfItems, label: shown },
  ]
  for (const { name, page: make, label } of cases) {
    it(`names ${name}'s value as \`items\` do, and shows it chosen`, async () => {
      const page = await draw(make, { hold: "ref" })
      const gamma = toRaw(pages.CITIES)[2]
      // Held before the list is ever opened: only `items` name it.
      expect(label()).toBe("Beta")
      await press(page.by("trigger"))
      expect(page.by("b").getAttribute("aria-selected")).toBe("true")
      await press(page.by("c"))
      expect(toRaw(page.page.held!.value)).toBe(gamma)
      expect(label()).toBe("Gamma")
    })
  }
})

describe("a navigation menu opened by its actions", () => {
  for (const list of Object.keys(LISTS) as List[]) {
    it(`opens the item of the object it is given, given Vue's proxy of it (rows: ${list})`, async () => {
      const actions: { current: { open(value: unknown): void; close(): void } | null } = {
        current: null,
      }
      const page = await draw(pages.navigationMenu, { hold: "own", list, actions })
      // A row read from a reactive list, or a `ref` holding one: Vue's proxy of it.
      actions.current!.open(reactive(B))
      await tick()
      expect(page.by(B.value).getAttribute("aria-expanded")).toBe("true")
      expect(page.told.at(-1)).toBe(B)
      actions.current!.open(reactive(C))
      await tick()
      expect(page.by(C.value).getAttribute("aria-expanded")).toBe("true")
      expect(page.by(B.value).getAttribute("aria-expanded")).toBe("false")
      actions.current!.close()
      await tick()
      expect(page.by(C.value).getAttribute("aria-expanded")).toBe("false")
    })
  }
  it("takes its actions out of the caller's ref as it leaves the page", async () => {
    const actions: { current: unknown } = { current: null }
    const host = document.createElement("div")
    document.body.append(host)
    const app = createApp({
      setup: () =>
        pages.navigationMenu({
          rows: ROWS,
          hold: "own",
          actions,
          told: () => {},
          asked: () => {},
          opened: () => {},
        }).render,
    })
    app.mount(host)
    await tick()
    expect(actions.current).not.toBe(null)
    app.unmount()
    host.remove()
    expect(actions.current).toBe(null)
  })
})

describe("a combobox whose items are objects, moved through with the keys", () => {
  for (const hold of HOLDS) {
    it(`chooses the object highlighted, and opens again on it (held: ${hold})`, async () => {
      const page = await draw(pages.combobox, { hold })
      await press(page.by("trigger"))
      await userEvent.keyboard("{ArrowDown}")
      await tick()
      for (let at = 0; at < ROWS.length && !highlighted(page, B); at++) {
        await userEvent.keyboard("{ArrowDown}")
        await tick()
      }
      expect(highlighted(page, B)).toBe(true)
      await userEvent.keyboard("{Enter}")
      await tick()
      expect(page.told.at(-1)).toBe(B)
      if (hold !== "own") expect(toRaw(page.page.held?.value)).toBe(B)
      page.asked.length = 0
      await press(page.by("trigger"))
      expect(says("aria-selected")(page, B)).toBe(true)
      expect(highlighted(page, B)).toBe(true)
      askedFor(page.asked, B)
    })
  }
})

/** The rows a caller holds, each its own object. */
function holdsBoth(value: unknown) {
  const held = value as unknown[]
  expect(held).toHaveLength(2)
  expect(toRaw(held[0])).toBe(B)
  expect(toRaw(held[1])).toBe(C)
}

describe("a combobox of several values that are objects", () => {
  for (const hold of HOLDS) {
    for (const several of hold === "own" ? [false] : [false, true]) {
      it(`shows each object chosen as chosen, and tells its caller those objects (held: ${hold}${several ? ", in `values`" : ""})`, async () => {
        const page = await draw(pages.combobox, { hold, multiple: true, several })
        await press(page.by("trigger"))
        await press(page.by(B.value))
        await press(page.by(C.value))
        const told = page.told.at(-1) as unknown[]
        expect(told).toHaveLength(2)
        expect(told[0]).toBe(B)
        expect(told[1]).toBe(C)
        if (hold !== "own") holdsBoth(page.page.held?.value)
        await userEvent.keyboard("{Escape}")
        await tick()
        await press(page.by("trigger"))
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("true")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
        // A chip's remove button takes its row away, and what is left is the caller's own.
        await userEvent.keyboard("{Escape}")
        await tick()
        await press(page.by(`remove-${B.value}`))
        isRow(page.told.at(-1), C, true)
        if (hold !== "own") holds(page.page.held?.value, C, true)
        await press(page.by("trigger"))
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("false")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
      })
    }
  }
})

describe("a select of several values that are objects", () => {
  for (const hold of HOLDS) {
    for (const several of hold === "own" ? [false] : [false, true]) {
      it(`shows each object chosen as chosen, and tells its caller those objects (held: ${hold}${several ? ", in `values`" : ""})`, async () => {
        const page = await draw(pages.select, { hold, multiple: true, several })
        await press(page.by("trigger"))
        await press(page.by(B.value))
        await press(page.by(C.value))
        const told = page.told.at(-1) as unknown[]
        expect(told).toHaveLength(2)
        expect(told[0]).toBe(B)
        expect(told[1]).toBe(C)
        if (hold !== "own") holdsBoth(page.page.held?.value)
        await userEvent.keyboard("{Escape}")
        await tick()
        page.asked.length = 0
        await press(page.by("trigger"))
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("true")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
        askedFor(page.asked, B)
        // Pressed again, a row is taken away, and what is left is the caller's own.
        await press(page.by(B.value))
        isRow(page.told.at(-1), C, true)
        if (hold !== "own") holds(page.page.held?.value, C, true)
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("false")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
      })
    }
  }
})

describe("a tree whose values are objects", () => {
  for (const hold of HOLDS) {
    if (hold !== "own")
      it(`shows the nodes its caller sets itself as chosen and open, given Vue's proxies of them (held: ${hold})`, async () => {
        const page = await draw(pages.tree, { hold })
        page.page.held!.value = [reactive(B)]
        page.page.open!.value = [reactive(B)]
        await tick()
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("true")
        expect(page.by(B.value).getAttribute("aria-expanded")).toBe("true")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("false")
        expect(page.by(C.value).getAttribute("aria-expanded")).toBe("false")
      })
    it(`shows the node chosen and opened as such, and tells its caller that object (held: ${hold})`, async () => {
      const page = await draw(pages.tree, { hold })
      await press(page.by(`${B.value}-row`))
      isRow(page.told.at(-1), B, true)
      isRow(page.opened.at(-1), B, true)
      if (hold !== "own") {
        holds(page.page.held?.value, B, true)
        holds(page.page.open?.value, B, true)
      }
      expect(page.by(B.value).getAttribute("aria-selected")).toBe("true")
      expect(page.by(B.value).getAttribute("aria-expanded")).toBe("true")
      await press(page.by(`${C.value}-row`))
      isRow(page.told.at(-1), C, true)
      const open = page.opened.at(-1) as unknown[]
      expect(open).toHaveLength(2)
      expect(open[0]).toBe(B)
      expect(open[1]).toBe(C)
      expect(page.by(B.value).getAttribute("aria-selected")).toBe("false")
      expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
      expect(page.by(B.value).getAttribute("aria-expanded")).toBe("true")
      expect(page.by(C.value).getAttribute("aria-expanded")).toBe("true")
    })
  }
})
