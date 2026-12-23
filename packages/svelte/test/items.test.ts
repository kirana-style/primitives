// A list whose page keeps its items by place and gives one another value: Svelte keeps the
// item's component, and the item answers for the value it has now, as React's does. A list kept
// so (a virtualized one, or any `{#each}` keyed by index) is how most pages come to change an
// item's value in place.
import { flushSync, mount, unmount } from "svelte"
import type { Component } from "svelte"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { held } from "./held.svelte.ts"
import ComboboxPage from "./pages/ComboboxPage.svelte"
import CommandPage from "./pages/CommandPage.svelte"
import ListboxPage from "./pages/ListboxPage.svelte"
import MenuPage from "./pages/MenuPage.svelte"
import RadioGroupPage from "./pages/RadioGroupPage.svelte"
import SegmentedControlPage from "./pages/SegmentedControlPage.svelte"
import SelectPage from "./pages/SelectPage.svelte"
import VirtualComboboxPage from "./pages/VirtualComboboxPage.svelte"

/** The values the page first draws its rows with, then the ones it gives the same rows. */
const FIRST = ["apple", "banana"]
const SECOND = ["cherry", "date"]

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

type Page = Component<{ values: string[]; told: (value: unknown) => void }>

/**
 * Draws a page of rows for one test, and takes it away when the test ends. Answers what the
 * list told, the page, and `change`, which gives the same rows the second values.
 */
async function draw(page: Page) {
  const told: unknown[] = []
  const host = document.createElement("div")
  document.body.append(host)
  const props = held({ values: FIRST, told: (value: unknown) => void told.push(value) })
  const drawn = mount(page, { target: host, props })
  onTestFinished(() => {
    void unmount(drawn)
    host.remove()
  })
  await settled()
  return {
    told,
    host,
    row(index: number) {
      const found = document.querySelector<HTMLElement>(`[data-row="${index}"]`)
      if (!found) throw new Error(`no row ${index} in the page`)
      return found
    },
    async change() {
      props.values = SECOND
      flushSync()
      await settled()
    },
  }
}

describe("an item whose page gives it another value", () => {
  it("in a listbox, is chosen and highlighted as the value it has now", async () => {
    const page = await draw(ListboxPage)
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    expect(page.told.at(-1)).toEqual(["cherry"])
    expect(first.getAttribute("aria-selected")).toBe("true")
    expect(first.textContent).toBe("Cherry✓")
    await userEvent.keyboard("{ArrowDown}")
    expect(page.row(1).hasAttribute("data-highlighted")).toBe(true)
    await userEvent.keyboard("{Enter}")
    expect(page.told.at(-1)).toEqual(["date"])
  })

  it("in a select, is chosen as the value it has now, and its text is the trigger's", async () => {
    const page = await draw(SelectPage)
    const trigger = page.host.querySelector<HTMLElement>('[data-testid="trigger"]')!
    await userEvent.click(trigger)
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(page.told.at(-1)).toBe("cherry")
    expect(trigger.textContent).toBe("Cherry")
    await userEvent.click(trigger)
    await settled()
    expect(page.row(0).getAttribute("aria-selected")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry✓")
    await userEvent.keyboard("{Escape}")
  })

  it("in a combobox, is chosen as the value it has now", async () => {
    const page = await draw(ComboboxPage)
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(page.told.at(-1)).toBe("cherry")
    expect(page.row(0).getAttribute("aria-selected")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry✓")
  })

  it("in a command, is run as the value it has now", async () => {
    const page = await draw(CommandPage)
    await page.change()
    await userEvent.click(page.row(0))
    expect(page.told.at(-1)).toBe("cherry")
  })

  it("in a menu's radio group, is checked as the value it has now", async () => {
    const page = await draw(MenuPage)
    const trigger = page.host.querySelector<HTMLElement>('[data-testid="trigger"]')!
    await userEvent.click(trigger)
    await settled()
    await page.change()
    await userEvent.click(page.row(0))
    await settled()
    expect(page.told.at(-1)).toBe("cherry")
    expect(page.row(0).getAttribute("aria-checked")).toBe("true")
    expect(page.row(0).textContent).toBe("Cherry•")
    await userEvent.keyboard("{Escape}")
  })

  it("in a radio group, is checked as the value it has now, and its input sends it", async () => {
    const page = await draw(RadioGroupPage)
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    await settled()
    expect(page.told.at(-1)).toBe("cherry")
    expect(first.getAttribute("aria-checked")).toBe("true")
    expect(first.querySelector("input")!.value).toBe("cherry")
    expect(first.textContent).toBe("Cherry•")
  })

  it("in a segmented control, is chosen as the value it has now, and its input sends it", async () => {
    const page = await draw(SegmentedControlPage)
    await page.change()
    const first = page.row(0)
    await userEvent.click(first)
    await settled()
    expect(page.told.at(-1)).toBe("cherry")
    expect(first.querySelector("input")!.value).toBe("cherry")
    expect(first.querySelector("input")!.checked).toBe(true)
  })
})

describe("a virtualized combobox whose rows are kept by their place", () => {
  it("follows its caller's filter: the arrows highlight, and Enter chooses, the value each row has now", async () => {
    const page = await draw(VirtualComboboxPage as unknown as Page)
    const input = page.host.querySelector("input")!
    await userEvent.click(input)
    await userEvent.fill(input, "Item 1")
    await settled()
    for (let step = 0; step < 3; step++) await userEvent.keyboard("{ArrowDown}")
    const lit = page.host.querySelector<HTMLElement>("[data-highlighted]")
    expect(lit?.textContent).toBe("Item 11")
    expect(lit?.getAttribute("aria-posinset")).toBe("3")
    await userEvent.keyboard("{Enter}")
    expect(page.told.at(-1)).toBe("Item 11")
  })
})
