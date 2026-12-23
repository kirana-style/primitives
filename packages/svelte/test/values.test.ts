// What a root hands the core and its caller when its values are objects. Svelte keeps a plain
// object or a list written to a `$bindable()` prop, or to a page's bound `$state`, as a deep
// proxy of it, and the core compares values by identity: a root that handed the core what its
// prop then held had nothing chosen, however it was chosen, and a virtualized list found no
// place for it.
import { flushSync, mount, unmount } from "svelte"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import AccordionPage from "./values/Accordion.svelte"
import ComboboxPage from "./values/Combobox.svelte"
import DataGridPage from "./values/DataGrid.svelte"
import { ROWS } from "./values/held.ts"
import type { Hold, Row } from "./values/held.ts"
import ListboxPage from "./values/Listbox.svelte"
import MenuRadioGroupPage from "./values/MenuRadioGroup.svelte"
import NavigationMenuPage from "./values/NavigationMenu.svelte"
import RadioGroupPage from "./values/RadioGroup.svelte"
import SegmentedControlPage from "./values/SegmentedControl.svelte"
import SelectPage from "./values/Select.svelte"
import TabsPage from "./values/Tabs.svelte"
import ToggleGroupPage from "./values/ToggleGroup.svelte"
import TreePage from "./values/Tree.svelte"

const HOLDS: Hold[] = ["own", "state", "raw"]
const [, B, C] = ROWS as [Row, Row, Row]

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

/** A page of these tests (`values/*.svelte`), as the checker sees a `.svelte` file. */
type Page = Parameters<typeof mount>[0]

/** What a page gives back: what its caller holds, the value and a tree's open branches. */
interface Exports {
  held(): unknown
  open?(): unknown
}

interface Drawn {
  made: Exports
  /** Each value the root told, in order. */
  told: unknown[]
  /** Each value a virtualized list's `indexOf` was asked for. */
  asked: unknown[]
  /** Each list of open branches a tree told. */
  opened: unknown[]
  by(id: string): HTMLElement
}

/** Draws a page into the document, taken away when the test ends. */
function draw(page: Page, props: Record<string, unknown>): Drawn {
  const told: unknown[] = []
  const asked: unknown[] = []
  const opened: unknown[] = []
  const host = document.createElement("div")
  document.body.append(host)
  const made = mount(page, {
    target: host,
    props: {
      rows: ROWS,
      ...props,
      told: (value: unknown) => void told.push(value),
      asked: (value: unknown) => void asked.push(value),
      opened: (value: unknown) => void opened.push(value),
    },
  }) as Exports
  flushSync()
  onTestFinished(() => {
    void unmount(made)
    host.remove()
  })
  const by = (id: string) => {
    const found = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
    if (!found) throw new Error(`nothing in the page is "${id}"`)
    return found
  }
  return { made, told, asked, opened, by }
}

const press = async (element: HTMLElement) => {
  await userEvent.click(element)
  await tick()
}

/** The row itself, or a list of only the row: never a copy, nor Svelte's proxy of it. */
function isRow(value: unknown, row: Row, list: boolean) {
  if (!list) return expect(value).toBe(row)
  expect(Array.isArray(value)).toBe(true)
  expect((value as unknown[]).length).toBe(1)
  expect((value as unknown[])[0]).toBe(row)
}

/** Every object a virtualized list was asked for is one of the rows themselves, the row among them. */
function askedFor(asked: unknown[], row: Row) {
  const objects = asked.filter((each) => typeof each === "object" && each !== null)
  expect(objects.every((each) => ROWS.includes(each as Row))).toBe(true)
  expect(objects).toContain(row)
}

interface Case {
  page: Page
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
    page: ComboboxPage,
    choose: opensWith("trigger"),
    again: reopen("trigger"),
    chosen: says("aria-selected"),
    lands: highlighted,
    virtualized: true,
  },
  "a select": {
    page: SelectPage,
    choose: opensWith("trigger"),
    again: reopen("trigger"),
    chosen: says("aria-selected"),
    lands: highlighted,
    virtualized: true,
  },
  "a listbox": {
    page: ListboxPage,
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
  "a radio group": { page: RadioGroupPage, choose: pressing, chosen: says("aria-checked") },
  "a segmented control": {
    page: SegmentedControlPage,
    choose: pressing,
    chosen: says("aria-checked"),
  },
  "a tab set": { page: TabsPage, choose: pressing, chosen: says("aria-selected") },
  "an accordion": {
    page: AccordionPage,
    list: true,
    choose: pressing,
    chosen: says("aria-expanded"),
  },
  "a toggle group": {
    page: ToggleGroupPage,
    list: true,
    choose: pressing,
    chosen: says("aria-pressed"),
  },
  "a menu's radio group": {
    page: MenuRadioGroupPage,
    async choose(page, row) {
      if (!document.querySelector('[role="menu"]')) await press(page.by("trigger"))
      await press(page.by(row.value))
    },
    chosen: says("aria-checked"),
  },
  "a data grid's rows": {
    page: DataGridPage,
    list: true,
    choose: async (page, row) => press(page.by(`${row.value}-cell`)),
    chosen: says("aria-selected"),
  },
  "a navigation menu": {
    page: NavigationMenuPage,
    choose: pressing,
    chosen: says("aria-expanded"),
  },
}

for (const [name, test] of Object.entries(CASES)) {
  describe(`${name} whose values are objects`, () => {
    for (const hold of HOLDS) {
      it(`shows the object chosen as chosen, and tells its caller that object (held: ${hold})`, async () => {
        const page = draw(test.page, { hold })
        await test.choose(page, B)
        isRow(page.told.at(-1), B, Boolean(test.list))
        if (hold === "raw") isRow(page.made.held(), B, Boolean(test.list))
        page.asked.length = 0
        await test.again?.(page)
        expect(test.chosen(page, B)).toBe(true)
        if (test.lands) expect(test.lands(page, B)).toBe(true)
        if (test.virtualized) askedFor(page.asked, B)
        // Another, chosen after it, takes its place.
        await test.choose(page, C)
        isRow(page.told.at(-1), C, Boolean(test.list))
        if (hold === "raw") isRow(page.made.held(), C, Boolean(test.list))
        page.asked.length = 0
        await test.again?.(page)
        expect(test.chosen(page, C)).toBe(true)
        expect(test.chosen(page, B)).toBe(false)
        if (test.lands) expect(test.lands(page, C)).toBe(true)
        if (test.virtualized) askedFor(page.asked, C)
      })
    }
  })
}

describe("a combobox whose items are objects, moved through with the keys", () => {
  for (const hold of HOLDS) {
    it(`chooses the object highlighted, and opens again on it (held: ${hold})`, async () => {
      const page = draw(ComboboxPage, { hold })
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
      if (hold === "raw") expect(page.made.held()).toBe(B)
      page.asked.length = 0
      await press(page.by("trigger"))
      expect(says("aria-selected")(page, B)).toBe(true)
      expect(highlighted(page, B)).toBe(true)
      askedFor(page.asked, B)
    })
  }
})

describe("a combobox of several values that are objects", () => {
  for (const hold of HOLDS) {
    for (const several of hold === "own" ? [false] : [false, true]) {
      it(`shows each object chosen as chosen, and tells its caller those objects (held: ${hold}${several ? ", in `values`" : ""})`, async () => {
        const page = draw(ComboboxPage, { hold, multiple: true, several })
        await press(page.by("trigger"))
        await press(page.by(B.value))
        await press(page.by(C.value))
        const told = page.told.at(-1) as unknown[]
        expect(told).toHaveLength(2)
        expect(told[0]).toBe(B)
        expect(told[1]).toBe(C)
        if (hold === "raw") {
          const held = page.made.held() as unknown[]
          expect(held[0]).toBe(B)
          expect(held[1]).toBe(C)
        }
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
        if (hold === "raw") isRow(page.made.held(), C, true)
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
        const page = draw(SelectPage, { hold, multiple: true, several })
        await press(page.by("trigger"))
        await press(page.by(B.value))
        await press(page.by(C.value))
        const told = page.told.at(-1) as unknown[]
        expect(told).toHaveLength(2)
        expect(told[0]).toBe(B)
        expect(told[1]).toBe(C)
        if (hold === "raw") {
          const held = page.made.held() as unknown[]
          expect(held[0]).toBe(B)
          expect(held[1]).toBe(C)
        }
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
        if (hold === "raw") isRow(page.made.held(), C, true)
        expect(page.by(B.value).getAttribute("aria-selected")).toBe("false")
        expect(page.by(C.value).getAttribute("aria-selected")).toBe("true")
      })
    }
  }
})

describe("a tree whose values are objects", () => {
  for (const hold of HOLDS) {
    it(`shows the node chosen and opened as such, and tells its caller that object (held: ${hold})`, async () => {
      const page = draw(TreePage, { hold })
      await press(page.by(`${B.value}-row`))
      isRow(page.told.at(-1), B, true)
      isRow(page.opened.at(-1), B, true)
      if (hold === "raw") {
        isRow(page.made.held(), B, true)
        isRow(page.made.open?.(), B, true)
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
