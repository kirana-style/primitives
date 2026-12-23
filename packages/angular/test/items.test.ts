// A list whose page keeps its items by place and gives one another value: Angular keeps the
// item's directive, and the item answers for the value it has now, as React's does. A list kept
// so (a virtualized one, or any `@for` tracked by `$index`) is how most pages come to change an
// item's value in place.
// Angular's own packages come partly compiled, and are finished in the browser by its compiler;
// the adapter and these pages are compiled ahead of time.
import "@angular/compiler"
import { Component, computed, provideZonelessChangeDetection, signal } from "@angular/core"
import type { ApplicationRef, Type } from "@angular/core"
import { createApplication } from "@angular/platform-browser"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import {
  KpAccordion,
  KpAccordionHeader,
  KpAccordionItem,
  KpAccordionPanel,
  KpAccordionTrigger,
} from "../src/accordion.ts"
import {
  KpCombobox,
  KpComboboxInput,
  KpComboboxItem,
  KpComboboxItemIndicator,
  KpComboboxPopup,
} from "../src/combobox.ts"
import { KpCommand, KpCommandInput, KpCommandItem, KpCommandList } from "../src/command.ts"
import { KpListbox, KpListboxItem, KpListboxItemIndicator } from "../src/listbox.ts"
import {
  KpMenu,
  KpMenuPopup,
  KpMenuPortal,
  KpMenuPositioner,
  KpMenuRadioGroup,
  KpMenuRadioItem,
  KpMenuRadioItemIndicator,
  KpMenuTrigger,
} from "../src/menu.ts"
import { KpRadioGroup, KpRadioGroupIndicator, KpRadioGroupItem } from "../src/radio-group.ts"
import { KpSegmentedControl, KpSegmentedControlItem } from "../src/segmented-control.ts"
import {
  KpSelect,
  KpSelectItem,
  KpSelectItemIndicator,
  KpSelectItemText,
  KpSelectPopup,
  KpSelectPortal,
  KpSelectPositioner,
  KpSelectTrigger,
  KpSelectValue,
} from "../src/select.ts"
import { KpTabs, KpTabsList, KpTabsPanel, KpTabsTab } from "../src/tabs.ts"

/** The values the page first draws its rows with, then the ones it gives the same rows. */
const FIRST = ["apple", "banana"]
const SECOND = ["cherry", "date"]

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

/** What every page holds: its rows' values, kept by place, and what its list told it. */
abstract class Rows {
  readonly values = signal(FIRST)
  readonly told: unknown[] = []
  readonly named = (value: string) => value[0]!.toUpperCase() + value.slice(1)
}

/** Draws a page for one test, and takes it away when the test ends. */
async function draw<Page extends Rows>(page: Type<Page>) {
  const host = document.createElement("kp-page")
  document.body.append(host)
  const app: ApplicationRef = await createApplication({
    providers: [provideZonelessChangeDetection()],
  })
  const drawn = app.bootstrap(page, host)
  onTestFinished(() => {
    app.destroy()
    host.remove()
  })
  const settle = async () => {
    app.tick()
    await settled()
    app.tick()
    await settled()
  }
  await settle()
  return {
    page: drawn.instance,
    settle,
    row(index: number) {
      const found = document.querySelector<HTMLElement>(`[data-row="${index}"]`)
      if (!found) throw new Error(`no row ${index} in the page`)
      return found
    },
    /** The page gives its rows other values, in the same places. */
    async change() {
      drawn.instance.values.set(SECOND)
      await settle()
    },
  }
}

@Component({
  selector: "kp-page",
  imports: [KpListbox, KpListboxItem, KpListboxItemIndicator],
  template: `
    <div kpListbox aria-label="Fruit" (valueChanged)="told.push($event.value)">
      @for (each of values(); track $index) {
        <div kpListboxItem [value]="each" [attr.data-row]="$index">
          {{ named(each) }}<span *kpListboxItemIndicator>✓</span>
        </div>
      }
    </div>
  `,
})
class ListboxPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [
    KpSelect,
    KpSelectTrigger,
    KpSelectValue,
    KpSelectPortal,
    KpSelectPositioner,
    KpSelectPopup,
    KpSelectItem,
    KpSelectItemText,
    KpSelectItemIndicator,
  ],
  template: `
    <ng-container kpSelect (valueChanged)="told.push($event.value)">
      <button kpSelectTrigger data-testid="trigger"><span kpSelectValue></span></button>
      <ng-template kpSelectPortal>
        <div kpSelectPositioner>
          <div kpSelectPopup>
            @for (each of values(); track $index) {
              <div kpSelectItem [value]="each" [attr.data-row]="$index">
                <span kpSelectItemText>{{ named(each) }}</span><span *kpSelectItemIndicator>✓</span>
              </div>
            }
          </div>
        </div>
      </ng-template>
    </ng-container>
  `,
})
class SelectPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpCombobox, KpComboboxInput, KpComboboxPopup, KpComboboxItem, KpComboboxItemIndicator],
  template: `
    <ng-container kpCombobox [inline]="true" (valueChanged)="told.push($event.value)">
      <input kpComboboxInput aria-label="Fruit" />
      <div kpComboboxPopup>
        @for (each of values(); track $index) {
          <div kpComboboxItem [value]="each" [attr.data-row]="$index">
            {{ named(each) }}<span *kpComboboxItemIndicator>✓</span>
          </div>
        }
      </div>
    </ng-container>
  `,
})
class ComboboxPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpCommand, KpCommandInput, KpCommandList, KpCommandItem],
  template: `
    <div kpCommand (itemSelected)="told.push($event.value)">
      <input kpCommandInput aria-label="Fruit" />
      <div kpCommandList>
        @for (each of values(); track $index) {
          <div kpCommandItem [value]="each" [attr.data-row]="$index">{{ named(each) }}</div>
        }
      </div>
    </div>
  `,
})
class CommandPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [
    KpMenu,
    KpMenuTrigger,
    KpMenuPortal,
    KpMenuPositioner,
    KpMenuPopup,
    KpMenuRadioGroup,
    KpMenuRadioItem,
    KpMenuRadioItemIndicator,
  ],
  template: `
    <ng-container kpMenu>
      <button kpMenuTrigger data-testid="trigger">View</button>
      <ng-template kpMenuPortal>
        <div kpMenuPositioner>
          <div kpMenuPopup>
            <div kpMenuRadioGroup (valueChanged)="told.push($event.value)">
              @for (each of values(); track $index) {
                <div kpMenuRadioItem [value]="each" [closeOnClick]="false" [attr.data-row]="$index">
                  {{ named(each) }}<span *kpMenuRadioItemIndicator>•</span>
                </div>
              }
            </div>
          </div>
        </div>
      </ng-template>
    </ng-container>
  `,
})
class MenuPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpRadioGroup, KpRadioGroupItem, KpRadioGroupIndicator],
  template: `
    <div kpRadioGroup [name]="'fruit'" (valueChanged)="told.push($event.value)">
      @for (each of values(); track $index) {
        <span kpRadioGroupItem [value]="each" [attr.data-row]="$index">
          {{ named(each) }}<span *kpRadioGroupIndicator>•</span>
        </span>
      }
    </div>
  `,
})
class RadioGroupPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpSegmentedControl, KpSegmentedControlItem],
  template: `
    <div kpSegmentedControl [name]="'fruit'" (valueChanged)="told.push($event.value)">
      @for (each of values(); track $index) {
        <span kpSegmentedControlItem [value]="each" [attr.data-row]="$index">
          {{ named(each) }}
        </span>
      }
    </div>
  `,
})
class SegmentedControlPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpTabs, KpTabsList, KpTabsTab, KpTabsPanel],
  template: `
    <div kpTabs (valueChanged)="told.push($event.value)">
      <div kpTabsList>
        @for (each of values(); track $index) {
          <button kpTabsTab [value]="each" [attr.data-row]="$index">{{ named(each) }}</button>
        }
      </div>
      @for (each of values(); track $index) {
        <div *kpTabsPanel="each" [attr.data-panel]="$index">{{ named(each) }}</div>
      }
    </div>
  `,
})
class TabsPage extends Rows {}

@Component({
  selector: "kp-page",
  imports: [KpAccordion, KpAccordionItem, KpAccordionHeader, KpAccordionTrigger, KpAccordionPanel],
  template: `
    <div kpAccordion (valueChanged)="told.push($event.value)">
      @for (each of values(); track $index) {
        <div kpAccordionItem [value]="each">
          <h3 kpAccordionHeader>
            <button kpAccordionTrigger [attr.data-row]="$index">{{ named(each) }}</button>
          </h3>
          <div *kpAccordionPanel>{{ named(each) }}</div>
        </div>
      }
    </div>
  `,
})
class AccordionPage extends Rows {}

const ITEMS = Array.from({ length: 200 }, (_, index) => `Item ${index + 1}`)

@Component({
  selector: "kp-page",
  imports: [KpCombobox, KpComboboxInput, KpComboboxPopup, KpComboboxItem],
  template: `
    <ng-container
      kpCombobox
      [inline]="true"
      [filter]="null"
      [virtualized]="collection()"
      (inputValueChanged)="query.set($event.value)"
      (valueChanged)="told.push($event.value)"
    >
      <input kpComboboxInput aria-label="Item" />
      <div kpComboboxPopup>
        @for (each of seen(); track $index) {
          <div kpComboboxItem [value]="each" [index]="$index">{{ each }}</div>
        }
      </div>
    </ng-container>
  `,
})
class VirtualizedPage extends Rows {
  readonly query = signal("")
  readonly shown = computed(() => ITEMS.filter((each) => each.includes(this.query())))
  readonly seen = computed(() => this.shown().slice(0, 20))
  readonly collection = computed(() => {
    const shown = this.shown()
    return {
      count: shown.length,
      label: (index: number) => shown[index]!,
      indexOf: (value: unknown) => shown.indexOf(value as string),
      scrollToIndex: () => {},
    }
  })
}

describe("an item whose page gives it another value", () => {
  it("in a listbox, is chosen and highlighted as the value it has now", async () => {
    const { page, settle, row, change } = await draw(ListboxPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toEqual(["cherry"])
    expect(row(0).getAttribute("aria-selected")).toBe("true")
    expect(row(0).textContent?.trim()).toBe("Cherry✓")
    await userEvent.keyboard("{ArrowDown}")
    expect(row(1).hasAttribute("data-highlighted")).toBe(true)
    await userEvent.keyboard("{Enter}")
    expect(page.told.at(-1)).toEqual(["date"])
  })

  it("in a select, is chosen as the value it has now, and its text is the trigger's", async () => {
    const { page, settle, row, change } = await draw(SelectPage)
    const trigger = document.querySelector<HTMLElement>('[data-testid="trigger"]')!
    await userEvent.click(trigger)
    await settle()
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
    expect(trigger.textContent).toBe("Cherry")
    await userEvent.click(trigger)
    await settle()
    expect(row(0).getAttribute("aria-selected")).toBe("true")
    expect(row(0).textContent?.trim()).toBe("Cherry✓")
    await userEvent.keyboard("{Escape}")
  })

  it("in a combobox, is chosen as the value it has now", async () => {
    const { page, settle, row, change } = await draw(ComboboxPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
    expect(row(0).getAttribute("aria-selected")).toBe("true")
    expect(row(0).textContent?.trim()).toBe("Cherry✓")
  })

  it("in a command, is run as the value it has now", async () => {
    const { page, settle, row, change } = await draw(CommandPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
  })

  it("in a menu's radio group, is checked as the value it has now", async () => {
    const { page, settle, row, change } = await draw(MenuPage)
    await userEvent.click(document.querySelector<HTMLElement>('[data-testid="trigger"]')!)
    await settle()
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
    expect(row(0).getAttribute("aria-checked")).toBe("true")
    expect(row(0).textContent?.trim()).toBe("Cherry•")
    await userEvent.keyboard("{Escape}")
  })

  it("in a radio group, is checked as the value it has now, and its input sends it", async () => {
    const { page, settle, row, change } = await draw(RadioGroupPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
    expect(row(0).getAttribute("aria-checked")).toBe("true")
    expect(row(0).querySelector("input")!.value).toBe("cherry")
    expect(row(0).textContent?.trim()).toBe("Cherry•")
  })

  it("in a segmented control, is chosen as the value it has now, and its input sends it", async () => {
    const { page, settle, row, change } = await draw(SegmentedControlPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toBe("cherry")
    expect(row(0).querySelector("input")!.value).toBe("cherry")
    expect(row(0).querySelector("input")!.checked).toBe(true)
  })
})

describe("a part made from its item's value, whose page gives it another", () => {
  it("in tabs, a tab is chosen, and its panel shown, as the value they have now", async () => {
    const { page, settle, row, change } = await draw(TabsPage)
    await change()
    await userEvent.click(row(1))
    await settle()
    expect(page.told.at(-1)).toBe("date")
    expect(row(1).getAttribute("aria-selected")).toBe("true")
    const shown = [...document.querySelectorAll<HTMLElement>("[data-panel]")].filter(
      (panel) => !panel.hidden
    )
    expect(shown.map((panel) => panel.textContent)).toEqual(["Date"])
  })

  it("in an accordion, an item opens as the value it has now", async () => {
    const { page, settle, row, change } = await draw(AccordionPage)
    await change()
    await userEvent.click(row(0))
    await settle()
    expect(page.told.at(-1)).toEqual(["cherry"])
    expect(row(0).getAttribute("aria-expanded")).toBe("true")
  })
})

describe("a virtualized combobox whose rows are kept by their place", () => {
  it("follows its caller's filter: the arrows highlight, and Enter chooses, the value each row has now", async () => {
    const { page, settle } = await draw(VirtualizedPage)
    const input = document.querySelector("input")!
    await userEvent.click(input)
    await userEvent.fill(input, "Item 1")
    await settle()
    for (let step = 0; step < 3; step++) {
      await userEvent.keyboard("{ArrowDown}")
      await settle()
    }
    const lit = document.querySelector<HTMLElement>("[data-highlighted]")
    expect(lit?.textContent?.trim()).toBe("Item 11")
    expect(lit?.getAttribute("aria-posinset")).toBe("3")
    await userEvent.keyboard("{Enter}")
    await settle()
    expect(page.told.at(-1)).toBe("Item 11")
  })
})
