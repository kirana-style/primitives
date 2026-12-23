// A list whose page keeps its items by place and gives one another value: Vue keeps the item's
// component, and the item answers for the value it has now, as React's does. A list kept so (a
// virtualized one, or any `v-for` keyed by index) is how most pages come to change an item's
// value in place.
import { computed, createApp, h, ref } from "vue"
import type { VNode } from "vue"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { Accordion } from "../src/accordion.ts"
import { Combobox } from "../src/combobox.ts"
import { Command } from "../src/command.ts"
import { Listbox } from "../src/listbox.ts"
import { Menu } from "../src/menu.ts"
import { RadioGroup } from "../src/radio-group.ts"
import { Select } from "../src/select.ts"
import { SegmentedControl } from "../src/segmented-control.ts"
import { Tabs } from "../src/tabs.ts"

/** The values the page first draws its rows with, then the ones it gives the same rows. */
const FIRST = ["apple", "banana"]
const SECOND = ["cherry", "date"]
const named = (value: string) => value[0]!.toUpperCase() + value.slice(1)

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

/** Draws a page for one test, and takes it away when the test ends. */
function draw(render: () => VNode): HTMLElement {
  const host = document.createElement("div")
  document.body.append(host)
  const app = createApp({ render })
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    host.remove()
  })
  return host
}

/** The page's rows, by their place: the same elements before and after their values change. */
function rows() {
  const values = ref(FIRST)
  return {
    values,
    /** Each row's value and its place, the place its key. */
    each: () => values.value.map((value, index) => ({ value, index, key: index })),
    row: (index: number) => {
      const found = document.querySelector<HTMLElement>(`[data-row="${index}"]`)
      if (!found) throw new Error(`no row ${index} in the page`)
      return found
    },
    async change() {
      values.value = SECOND
      await settled()
    },
  }
}

describe("an item whose page gives it another value", () => {
  it("in a listbox, is chosen and highlighted as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(
        Listbox.Root,
        { "aria-label": "Fruit", onValueChange: (value: unknown) => told.push(value) },
        () =>
          page
            .each()
            .map(({ value, index, key }) =>
              h(Listbox.Item, { key, value, "data-row": index }, () => [
                named(value),
                h(Listbox.ItemIndicator, () => "✓"),
              ])
            )
      )
    )
    await settled()
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    expect(told.at(-1)).toEqual(["cherry"])
    expect(first.getAttribute("aria-selected")).toBe("true")
    expect(first.textContent).toBe("Cherry✓")
    await userEvent.keyboard("{ArrowDown}")
    expect(page.row(1).hasAttribute("data-highlighted")).toBe(true)
    await userEvent.keyboard("{Enter}")
    expect(told.at(-1)).toEqual(["date"])
  })

  it("in a select, is chosen as the value it has now, and its text is the trigger's", async () => {
    const told: unknown[] = []
    const page = rows()
    const host = draw(() =>
      h(Select.Root, { onValueChange: (value: unknown) => told.push(value) }, () => [
        h(Select.Trigger, { "data-testid": "trigger" }, () => h(Select.Value)),
        h(Select.Portal, () =>
          h(Select.Positioner, () =>
            h(Select.Popup, () =>
              page
                .each()
                .map(({ value, index, key }) =>
                  h(Select.Item, { key, value, "data-row": index }, () => [
                    h(Select.ItemText, () => named(value)),
                    h(Select.ItemIndicator, () => "✓"),
                  ])
                )
            )
          )
        ),
      ])
    )
    const trigger = host.querySelector<HTMLElement>('[data-testid="trigger"]')!
    await userEvent.click(trigger)
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(told.at(-1)).toBe("cherry")
    expect(trigger.textContent).toBe("Cherry")
    await userEvent.click(trigger)
    await settled()
    expect(page.row(0).getAttribute("aria-selected")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry✓")
    await userEvent.keyboard("{Escape}")
  })

  it("in a combobox, is chosen as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(
        Combobox.Root,
        { inline: true, onValueChange: (value: unknown) => told.push(value) },
        () => [
          h(Combobox.Input, { "aria-label": "Fruit" }),
          h(Combobox.Popup, () =>
            page
              .each()
              .map(({ value, index, key }) =>
                h(Combobox.Item, { key, value, "data-row": index }, () => [
                  named(value),
                  h(Combobox.ItemIndicator, () => "✓"),
                ])
              )
          ),
        ]
      )
    )
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(told.at(-1)).toBe("cherry")
    expect(page.row(0).getAttribute("aria-selected")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry✓")
  })

  it("in a command, is run as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(Command.Root, { onSelect: (value: string) => told.push(value) }, () => [
        h(Command.Input, { "aria-label": "Fruit" }),
        h(Command.List, () =>
          page
            .each()
            .map(({ value, index, key }) =>
              h(Command.Item, { key, value, "data-row": index }, () => named(value))
            )
        ),
      ])
    )
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    expect(told.at(-1)).toBe("cherry")
  })

  it("in a menu's radio group, is checked as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    const host = draw(() =>
      h(Menu.Root, () => [
        h(Menu.Trigger, { "data-testid": "trigger" }, () => "View"),
        h(Menu.Portal, () =>
          h(Menu.Positioner, () =>
            h(Menu.Popup, () =>
              h(Menu.RadioGroup, { onValueChange: (value: unknown) => told.push(value) }, () =>
                page
                  .each()
                  .map(({ value, index, key }) =>
                    h(
                      Menu.RadioItem,
                      { key, value, closeOnClick: false, "data-row": index },
                      () => [named(value), h(Menu.RadioItemIndicator, () => "•")]
                    )
                  )
              )
            )
          )
        ),
      ])
    )
    const trigger = host.querySelector<HTMLElement>('[data-testid="trigger"]')!
    await userEvent.click(trigger)
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(told.at(-1)).toBe("cherry")
    expect(page.row(0).getAttribute("aria-checked")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry•")
    await userEvent.keyboard("{Escape}")
  })

  it("in a radio group, is checked as the value it has now, and its input sends it", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(
        RadioGroup.Root,
        { name: "fruit", onValueChange: (value: unknown) => told.push(value) },
        () =>
          page
            .each()
            .map(({ value, index, key }) =>
              h(RadioGroup.Item, { key, value, "data-row": index }, () => [
                named(value),
                h(RadioGroup.Indicator, () => "•"),
              ])
            )
      )
    )
    await settled()
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    await settled()
    expect(told.at(-1)).toBe("cherry")
    expect(first.getAttribute("aria-checked")).toBe("true")
    expect(first.querySelector("input")!.value).toBe("cherry")
    expect(first.textContent).toBe("Cherry•")
  })

  it("in a segmented control, is chosen as the value it has now, and its input sends it", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(
        SegmentedControl.Root,
        { name: "fruit", onValueChange: (value: unknown) => told.push(value) },
        () =>
          page
            .each()
            .map(({ value, index, key }) =>
              h(SegmentedControl.Item, { key, value, "data-row": index }, () => named(value))
            )
      )
    )
    await settled()
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    await settled()
    expect(told.at(-1)).toBe("cherry")
    expect(first.querySelector("input")!.value).toBe("cherry")
    expect(first.querySelector("input")!.checked).toBe(true)
  })
})

describe("a part made from its item's value, whose page gives it another", () => {
  it("in tabs, a tab is chosen, and its panel shown, as the value they have now", async () => {
    const told: unknown[] = []
    const page = rows()
    const host = draw(() =>
      h(Tabs.Root, { onValueChange: (value: unknown) => told.push(value) }, () => [
        h(Tabs.List, () =>
          page
            .each()
            .map(({ value, index, key }) =>
              h(Tabs.Tab, { key, value, "data-row": index }, () => named(value))
            )
        ),
        ...page
          .each()
          .map(({ value, index, key }) =>
            h(Tabs.Panel, { key, value, "data-panel": index }, () => named(value))
          ),
      ])
    )
    await settled()
    await page.change()
    await userEvent.click(page.row(1))
    await settled()
    expect(told.at(-1)).toBe("date")
    expect(page.row(1).getAttribute("aria-selected")).toBe("true")
    const shown = [...host.querySelectorAll<HTMLElement>("[data-panel]")].filter(
      (panel) => !panel.hidden
    )
    expect(shown.map((panel) => panel.textContent)).toEqual(["Date"])
  })

  it("in an accordion, an item opens as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() =>
      h(Accordion.Root, { onValueChange: (value: unknown) => told.push(value) }, () =>
        page
          .each()
          .map(({ value, index, key }) =>
            h(Accordion.Item, { key, value }, () => [
              h(Accordion.Header, () =>
                h(Accordion.Trigger, { "data-row": index }, () => named(value))
              ),
              h(Accordion.Panel, () => named(value)),
            ])
          )
      )
    )
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(told.at(-1)).toEqual(["cherry"])
    expect(page.row(0).getAttribute("aria-expanded")).toBe("true")
  })
})

describe("a virtualized combobox whose rows are kept by their place", () => {
  it("follows its caller's filter: the arrows highlight, and Enter chooses, the value each row has now", async () => {
    const ITEMS = Array.from({ length: 200 }, (_, index) => `Item ${index + 1}`)
    const SEEN = 20
    const query = ref("")
    const shown = computed(() => ITEMS.filter((each) => each.includes(query.value)))
    const told: unknown[] = []
    const host = draw(() =>
      h(
        Combobox.Root,
        {
          inline: true,
          filter: null,
          virtualized: {
            count: shown.value.length,
            label: (index: number) => shown.value[index]!,
            indexOf: (value: unknown) => shown.value.indexOf(value as string),
            scrollToIndex: () => {},
          },
          onInputValueChange: (text: string) => (query.value = text),
          onValueChange: (value: unknown) => told.push(value),
        },
        () => [
          h(Combobox.Input, { "aria-label": "Item" }),
          h(Combobox.Popup, () =>
            shown.value
              .slice(0, SEEN)
              .map((value, index) => h(Combobox.Item, { key: index, value, index }, () => value))
          ),
        ]
      )
    )
    await settled()
    const input = host.querySelector("input")!
    await userEvent.click(input)
    await userEvent.fill(input, "Item 1")
    await settled()
    for (let step = 0; step < 3; step++) await userEvent.keyboard("{ArrowDown}")
    const lit = host.querySelector<HTMLElement>("[data-highlighted]")
    expect(lit?.textContent).toBe("Item 11")
    expect(lit?.getAttribute("aria-posinset")).toBe("3")
    await userEvent.keyboard("{Enter}")
    expect(told.at(-1)).toBe("Item 11")
  })
})
