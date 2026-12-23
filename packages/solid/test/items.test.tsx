// A list whose page keeps its items by place (`<For keyed={false}>`) and gives one another
// value: Solid keeps the item's component, and the item answers for the value it has now, as
// React's does. A list kept so (a virtualized one, or any list kept by place) is how most pages
// come to change an item's value in place. Drawn by Solid's development build with its
// attribution on: moving an element from the part it had to the new one tears nothing.
import { For, createMemo, createSignal, flush } from "solid-js"
import { attribution } from "solid-js/attribution"
import { render } from "@solidjs/web"
import type { JSX } from "@solidjs/web"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { Accordion } from "../src/accordion.tsx"
import { Combobox } from "../src/combobox.tsx"
import { Command } from "../src/command.tsx"
import { Listbox } from "../src/listbox.tsx"
import { Menu } from "../src/menu.tsx"
import { RadioGroup } from "../src/radio-group.tsx"
import { SegmentedControl } from "../src/segmented-control.tsx"
import { Select } from "../src/select.tsx"
import { Tabs } from "../src/tabs.tsx"

/** The values the page first draws its rows with, then the ones it gives the same rows. */
const FIRST = ["apple", "banana"]
const SECOND = ["cherry", "date"]
const named = (value: string) => value[0]!.toUpperCase() + value.slice(1)

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * Draws a page for one test, and takes it away when the test ends, which fails on any warning
 * Solid gave meanwhile.
 */
function draw(page: () => JSX.Element): HTMLElement {
  const seen: string[] = []
  const warn = console.warn
  console.warn = (...args: unknown[]) => {
    seen.push(args.map(String).join(" "))
  }
  const stop = attribution.enable()
  const host = document.createElement("div")
  document.body.append(host)
  const dispose = render(page, host)
  onTestFinished(() => {
    dispose()
    host.remove()
    stop()
    console.warn = warn
    expect(seen).toEqual([])
  })
  return host
}

/** The page's rows, by their place: the same elements before and after their values change. */
function rows() {
  const [values, setValues] = createSignal(FIRST)
  return {
    values,
    /** Each row, kept by its place: `value` is an accessor, `index` its place. */
    each: (row: (value: () => string, index: number) => JSX.Element) => (
      <For each={values()} keyed={false}>
        {row}
      </For>
    ),
    row: (index: number) => {
      const found = document.querySelector<HTMLElement>(`[data-row="${index}"]`)
      if (!found) throw new Error(`no row ${index} in the page`)
      return found
    },
    async change() {
      setValues(SECOND)
      flush()
      await settled()
    },
  }
}

describe("an item whose page gives it another value", () => {
  it("in a listbox, is chosen and highlighted as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    draw(() => (
      <Listbox.Root aria-label="Fruit" onValueChange={(value) => told.push(value)}>
        {page.each((value, index) => (
          <Listbox.Item value={value()} data-row={index}>
            {named(value())}
            <Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
          </Listbox.Item>
        ))}
      </Listbox.Root>
    ))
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
    const host = draw(() => (
      <Select.Root onValueChange={(value) => told.push(value)}>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {page.each((value, index) => (
                <Select.Item value={value()} data-row={index}>
                  <Select.ItemText>{named(value())}</Select.ItemText>
                  <Select.ItemIndicator>✓</Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    ))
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
    draw(() => (
      <Combobox.Root inline onValueChange={(value) => told.push(value)}>
        <Combobox.Input aria-label="Fruit" />
        <Combobox.Popup>
          {page.each((value, index) => (
            <Combobox.Item value={value()} data-row={index}>
              {named(value())}
              <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
            </Combobox.Item>
          ))}
        </Combobox.Popup>
      </Combobox.Root>
    ))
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
    draw(() => (
      <Command.Root onSelect={(value) => told.push(value)}>
        <Command.Input aria-label="Fruit" />
        <Command.List>
          {page.each((value, index) => (
            <Command.Item value={value()} data-row={index}>
              {named(value())}
            </Command.Item>
          ))}
        </Command.List>
      </Command.Root>
    ))
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    expect(told.at(-1)).toBe("cherry")
  })

  it("in a menu's radio group, is checked as the value it has now", async () => {
    const told: unknown[] = []
    const page = rows()
    const host = draw(() => (
      <Menu.Root>
        <Menu.Trigger data-testid="trigger">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.RadioGroup onValueChange={(value) => told.push(value)}>
                {page.each((value, index) => (
                  <Menu.RadioItem value={value()} closeOnClick={false} data-row={index}>
                    {named(value())}
                    <Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    ))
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
    draw(() => (
      <RadioGroup.Root name="fruit" onValueChange={(value) => told.push(value)}>
        {page.each((value, index) => (
          <RadioGroup.Item value={value()} data-row={index}>
            {named(value())}
            <RadioGroup.Indicator>•</RadioGroup.Indicator>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    ))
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
    draw(() => (
      <SegmentedControl.Root name="fruit" onValueChange={(value) => told.push(value)}>
        {page.each((value, index) => (
          <SegmentedControl.Item value={value()} data-row={index}>
            {named(value())}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl.Root>
    ))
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

describe("a part kept by place and given another value", () => {
  it("in tabs, a tab is chosen, and its panel shown, as the value they have now", async () => {
    const told: unknown[] = []
    const page = rows()
    const host = draw(() => (
      <Tabs.Root onValueChange={(value) => told.push(value)}>
        <Tabs.List>
          {page.each((value, index) => (
            <Tabs.Tab value={value()} data-row={index}>
              {named(value())}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {page.each((value, index) => (
          <Tabs.Panel value={value()} data-panel={index}>
            {named(value())}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    ))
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
    draw(() => (
      <Accordion.Root onValueChange={(value) => told.push(value)}>
        {page.each((value, index) => (
          <Accordion.Item value={value()}>
            <Accordion.Header>
              <Accordion.Trigger data-row={index}>{named(value())}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>{named(value())}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    ))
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
    const [query, setQuery] = createSignal("")
    const told: unknown[] = []
    const host = draw(() => {
      const shown = createMemo(() => ITEMS.filter((each) => each.includes(query())))
      return (
        <Combobox.Root
          inline
          filter={null}
          virtualized={{
            count: shown().length,
            label: (index) => shown()[index]!,
            indexOf: (value) => shown().indexOf(value as string),
            scrollToIndex: () => {},
          }}
          onInputValueChange={(text) => setQuery(text)}
          onValueChange={(value) => told.push(value)}
        >
          <Combobox.Input aria-label="Item" />
          <Combobox.Popup>
            <For each={shown().slice(0, SEEN)} keyed={false}>
              {(value, index) => (
                <Combobox.Item value={value()} index={index}>
                  {value()}
                </Combobox.Item>
              )}
            </For>
          </Combobox.Popup>
        </Combobox.Root>
      )
    })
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
