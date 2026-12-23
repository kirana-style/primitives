// `*kpPopupContent`: what a design system's content component is given is made once, where it
// is written; what is inside the directive is made each time the popup opens, in the popup,
// and destroyed once it has closed. Each popup is drawn as a design system draws it, a
// component whose template holds the portal, the positioner and the popup around
// `<ng-content />`.
// Angular's own packages come partly compiled, and are finished in the browser by its compiler;
// the adapter and these pages are compiled ahead of time.
import "@angular/compiler"
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core"
import type { OnInit, Type, WritableSignal } from "@angular/core"
import { createApplication } from "@angular/platform-browser"
import { beforeEach, describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import {
  KpCombobox,
  KpComboboxInput,
  KpComboboxItem,
  KpComboboxPopup,
  KpComboboxPortal,
  KpComboboxPositioner,
  KpComboboxTrigger,
} from "../src/combobox.ts"
import { KpDatePicker } from "../src/date-picker.ts"
import {
  KpAlertDialog,
  KpDialog,
  KpDialogPopup,
  KpDialogPortal,
  KpDialogTrigger,
} from "../src/dialog.ts"
import {
  KpHoverCard,
  KpHoverCardPopup,
  KpHoverCardPortal,
  KpHoverCardPositioner,
  KpHoverCardTrigger,
} from "../src/hover-card.ts"
import {
  KpContextMenuTrigger,
  KpMenu,
  KpMenuItem,
  KpMenuPopup,
  KpMenuPortal,
  KpMenuPositioner,
  KpMenuSubmenuRoot,
  KpMenuSubmenuTrigger,
  KpMenuTrigger,
} from "../src/menu.ts"
import {
  KpNavigationMenu,
  KpNavigationMenuContent,
  KpNavigationMenuItem,
  KpNavigationMenuList,
  KpNavigationMenuPopup,
  KpNavigationMenuPortal,
  KpNavigationMenuPositioner,
  KpNavigationMenuTrigger,
  KpNavigationMenuViewport,
} from "../src/navigation-menu.ts"
import {
  KpPopover,
  KpPopoverPopup,
  KpPopoverPortal,
  KpPopoverPositioner,
  KpPopoverTrigger,
} from "../src/popover.ts"
import { KpPopupContent } from "../src/popup-content.ts"
import {
  KpSelect,
  KpSelectItem,
  KpSelectItemText,
  KpSelectPopup,
  KpSelectPortal,
  KpSelectPositioner,
  KpSelectTrigger,
} from "../src/select.ts"
import {
  KpTooltip,
  KpTooltipPopup,
  KpTooltipPortal,
  KpTooltipPositioner,
  KpTooltipTrigger,
} from "../src/tooltip.ts"
import { KpTour, KpTourPopup, KpTourPortal, KpTourPositioner } from "../src/tour.ts"
import {
  KpTriggerMenu,
  KpTriggerMenuPopup,
  KpTriggerMenuPortal,
  KpTriggerMenuPositioner,
  KpTriggerMenuTextarea,
} from "../src/trigger-menu.ts"

/**
 * Draws a component in the page for one test, in an application of its own, and takes it out
 * when the test ends. Answers the component.
 */
async function draw<T>(component: Type<T>): Promise<T> {
  const host = document.createElement("div")
  document.body.append(host)
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const { instance } = app.bootstrap(component, host)
  await app.whenStable()
  onTestFinished(() => {
    app.destroy()
    host.remove()
    // What a popup left at the end of `<body>`.
    for (const each of document.querySelectorAll("[data-kirana-portal]")) each.remove()
  })
  return instance
}

/** The element a test id names, anywhere in the page (a popup is drawn at the end of `<body>`). */
function find(testid: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${testid}"]`)
}

/**
 * Takes the real pointer to the far corner of the page. It stays wherever the test before left
 * it: a trigger that then appears under it is hovered, and a popup opens for a pointer no test
 * moved.
 */
async function park(): Promise<void> {
  const corner = document.createElement("div")
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:2px;height:2px"
  document.body.append(corner)
  await userEvent.hover(corner)
  corner.remove()
}

/** What the page has made and destroyed, since the test began. */
const log = { made: 0, gone: 0, once: 0, inPopup: [] as boolean[] }

beforeEach(async () => {
  // A navigation menu, a tooltip and a hover card open for the pointer resting on their trigger.
  await park()
  log.made = 0
  log.gone = 0
  log.once = 0
  log.inPopup = []
})

/** A component that counts itself: each one made says its number, and whether it was in the popup. */
@Component({ selector: "test-made", template: "made {{ id }}", host: { "data-testid": "made" } })
class Made implements OnInit {
  protected readonly id = ++log.made
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

  constructor() {
    inject(DestroyRef).onDestroy(() => log.gone++)
  }

  ngOnInit(): void {
    log.inPopup.push(this.element.closest('[data-testid="popup"]') !== null)
  }
}

/** Given to the content component outside the directive: made once, where it is written. */
@Component({ selector: "test-once", template: "once", host: { "data-testid": "once" } })
class Once {
  constructor() {
    log.once++
  }
}

const closed = () => expect.poll(() => find("popup")).toBeNull()
const shows = (text: string) => expect.poll(() => find("made")?.textContent).toBe(text)

// ─────────────────────────────── select ───────────────────────────────

@Component({
  selector: "test-select-content",
  imports: [KpSelectPortal, KpSelectPositioner, KpSelectPopup],
  template: `
    <ng-template kpSelectPortal>
      <div kpSelectPositioner>
        <div kpSelectPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class SelectContent {}

@Component({
  selector: "test-page",
  imports: [
    KpSelect,
    KpSelectTrigger,
    KpSelectItem,
    KpSelectItemText,
    KpPopupContent,
    SelectContent,
    Made,
    Once,
  ],
  template: `
    <ng-container kpSelect [(value)]="value">
      <button kpSelectTrigger data-testid="trigger">Pick</button>
      <test-select-content>
        <test-once />
        <div *kpPopupContent>
          <test-made />
          @for (each of ["apple", "pear"]; track each) {
            <div kpSelectItem [value]="each" [attr.data-testid]="each">
              <span kpSelectItemText>{{ each }}</span>
            </div>
          }
        </div>
      </test-select-content>
    </ng-container>
    <output data-testid="value">{{ value() ?? "none" }}</output>
  `,
})
class SelectPage {
  readonly value = signal<string | null>(null)
}

describe("a select", () => {
  it("makes what it holds each time it opens, and destroys it once closed", async () => {
    await draw(SelectPage)
    expect(log).toMatchObject({ made: 0, once: 1 })
    await userEvent.click(find("trigger")!)
    await shows("made 1")
    await userEvent.keyboard("{Escape}")
    await closed()
    expect(find("made")).toBeNull()
    expect(log.gone).toBe(1)
    await userEvent.click(find("trigger")!)
    await shows("made 2")
    expect(log).toMatchObject({ made: 2, gone: 1, once: 1, inPopup: [true, true] })
  })

  it("chooses an item drawn inside it, and opens on it again", async () => {
    await draw(SelectPage)
    await userEvent.click(find("trigger")!)
    await userEvent.click(find("pear")!)
    await expect.poll(() => find("value")?.textContent).toBe("pear")
    await closed()
    await userEvent.click(find("trigger")!)
    await shows("made 2")
    await expect.poll(() => find("pear")?.hasAttribute("data-selected")).toBe(true)
    await expect.poll(() => find("pear")?.hasAttribute("data-highlighted")).toBe(true)
  })
})

// ─────────────────────────────── combobox ───────────────────────────────

@Component({
  selector: "test-combobox-content",
  imports: [KpComboboxPortal, KpComboboxPositioner, KpComboboxPopup],
  template: `
    <ng-template kpComboboxPortal>
      <div kpComboboxPositioner>
        <div kpComboboxPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class ComboboxContent {}

@Component({
  selector: "test-page",
  imports: [
    KpCombobox,
    KpComboboxInput,
    KpComboboxTrigger,
    KpComboboxItem,
    KpPopupContent,
    ComboboxContent,
    Made,
    Once,
  ],
  template: `
    <ng-container kpCombobox [(value)]="value">
      <input kpComboboxInput aria-label="Fruit" data-testid="input" />
      <button kpComboboxTrigger aria-label="Show fruits" data-testid="trigger">▾</button>
      <test-combobox-content>
        <test-once />
        <div *kpPopupContent>
          <test-made />
          @for (each of ["apple", "pear"]; track each) {
            <div kpComboboxItem [value]="each" [attr.data-testid]="each">{{ each }}</div>
          }
        </div>
      </test-combobox-content>
    </ng-container>
    <output data-testid="value">{{ value() ?? "none" }}</output>
  `,
})
class ComboboxPage {
  readonly value = signal<string | null>(null)
}

describe("a combobox", () => {
  it("makes what it holds each time it opens, and destroys it once closed", async () => {
    await draw(ComboboxPage)
    expect(log).toMatchObject({ made: 0, once: 1 })
    await userEvent.click(find("trigger")!)
    await shows("made 1")
    await userEvent.keyboard("{Escape}")
    await closed()
    expect(log.gone).toBe(1)
    await userEvent.click(find("trigger")!)
    await shows("made 2")
    expect(log).toMatchObject({ made: 2, gone: 1, once: 1, inPopup: [true, true] })
  })

  it("filters, moves through and chooses the items drawn inside it", async () => {
    await draw(ComboboxPage)
    await userEvent.click(find("input")!)
    await userEvent.keyboard("pe")
    await shows("made 1")
    await expect.poll(() => find("apple")?.hidden).toBe(true)
    await userEvent.keyboard("{ArrowDown}")
    await expect.poll(() => find("pear")?.hasAttribute("data-highlighted")).toBe(true)
    await userEvent.keyboard("{Enter}")
    await expect.poll(() => find("value")?.textContent).toBe("pear")
    await closed()
    expect(log.gone).toBe(1)
  })
})

// ─────────────────────────────── menu ───────────────────────────────

@Component({
  selector: "test-menu-content",
  imports: [KpMenuPortal, KpMenuPositioner, KpMenuPopup],
  template: `
    <ng-template kpMenuPortal>
      <div kpMenuPositioner>
        <div kpMenuPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class MenuContent {}

@Component({
  selector: "test-page",
  imports: [KpMenu, KpMenuTrigger, KpMenuItem, KpPopupContent, MenuContent, Made, Once],
  template: `
    <ng-container kpMenu>
      <button kpMenuTrigger data-testid="trigger">File</button>
      <test-menu-content>
        <test-once />
        <ng-container *kpPopupContent>
          <test-made />
          <div kpMenuItem data-testid="print" (click)="done.set('print')">Print</div>
        </ng-container>
      </test-menu-content>
    </ng-container>
    <output data-testid="done">{{ done() }}</output>
  `,
})
class MenuPage {
  readonly done = signal("nothing")
}

describe("a menu", () => {
  it("makes what it holds each time it opens, and destroys it once closed", async () => {
    await draw(MenuPage)
    expect(log).toMatchObject({ made: 0, once: 1 })
    await userEvent.click(find("trigger")!)
    await shows("made 1")
    await userEvent.click(find("print")!)
    await expect.poll(() => find("done")?.textContent).toBe("print")
    await closed()
    expect(log.gone).toBe(1)
    await userEvent.click(find("trigger")!)
    await shows("made 2")
    expect(log).toMatchObject({ made: 2, gone: 1, once: 1, inPopup: [true, true] })
  })
})

// ─────────────────────────── written in the portal ───────────────────────────

@Component({
  selector: "test-page",
  imports: [
    KpPopover,
    KpPopoverTrigger,
    KpPopoverPortal,
    KpPopoverPositioner,
    KpPopoverPopup,
    KpPopupContent,
    Made,
  ],
  template: `
    <ng-container kpPopover>
      <button kpPopoverTrigger data-testid="trigger">Open</button>
      <ng-template kpPopoverPortal>
        <div kpPopoverPositioner>
          <div kpPopoverPopup data-testid="popup"><test-made *kpPopupContent /></div>
        </div>
      </ng-template>
    </ng-container>
  `,
})
class InPortalPage {}

it("is drawn as the popup opens where it is written inside the portal's own template", async () => {
  await draw(InPortalPage)
  await userEvent.click(find("trigger")!)
  await shows("made 1")
  await userEvent.keyboard("{Escape}")
  await closed()
  await userEvent.click(find("trigger")!)
  await shows("made 2")
  expect(log).toMatchObject({ made: 2, gone: 1, inPopup: [true, true] })
})

// ─────────────────────────────── every popup ───────────────────────────────

/** A page whose popup its caller opens and closes. */
interface Controlled {
  readonly open: WritableSignal<boolean>
}

@Component({
  selector: "test-popover-content",
  imports: [KpPopoverPortal, KpPopoverPositioner, KpPopoverPopup],
  template: `
    <ng-template kpPopoverPortal>
      <div kpPopoverPositioner>
        <div kpPopoverPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class PopoverContent {}

@Component({
  selector: "test-page",
  imports: [KpPopover, KpPopoverTrigger, KpPopupContent, PopoverContent, Made, Once],
  template: `
    <ng-container kpPopover [(open)]="open">
      <button kpPopoverTrigger>Open</button>
      <test-popover-content><test-once /><test-made *kpPopupContent /></test-popover-content>
    </ng-container>
  `,
})
class PopoverPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-date-picker-page",
  imports: [KpDatePicker, KpPopoverTrigger, KpPopupContent, PopoverContent, Made, Once],
  template: `
    <ng-container kpDatePicker [(open)]="open">
      <button kpPopoverTrigger>Pick</button>
      <test-popover-content><test-once /><test-made *kpPopupContent /></test-popover-content>
    </ng-container>
  `,
})
class DatePickerPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-dialog-content",
  imports: [KpDialogPortal, KpDialogPopup],
  template: `
    <ng-template kpDialogPortal>
      <div kpDialogPopup data-testid="popup"><ng-content /></div>
    </ng-template>
  `,
})
class DialogContent {}

@Component({
  selector: "test-page",
  imports: [KpDialog, KpDialogTrigger, KpPopupContent, DialogContent, Made, Once],
  template: `
    <ng-container kpDialog [(open)]="open">
      <button kpDialogTrigger>Open</button>
      <test-dialog-content><test-once /><test-made *kpPopupContent /></test-dialog-content>
    </ng-container>
  `,
})
class DialogPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-page",
  imports: [KpAlertDialog, KpDialogTrigger, KpPopupContent, DialogContent, Made, Once],
  template: `
    <ng-container kpAlertDialog [(open)]="open">
      <button kpDialogTrigger>Delete</button>
      <test-dialog-content><test-once /><test-made *kpPopupContent /></test-dialog-content>
    </ng-container>
  `,
})
class AlertDialogPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-page",
  imports: [KpDialog, KpDialogTrigger, KpPopupContent, DialogContent, Made, Once],
  template: `
    <ng-container kpDrawer [(open)]="open">
      <button kpDialogTrigger>Open</button>
      <test-dialog-content><test-once /><test-made *kpPopupContent /></test-dialog-content>
    </ng-container>
  `,
})
class DrawerPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-tooltip-content",
  imports: [KpTooltipPortal, KpTooltipPositioner, KpTooltipPopup],
  template: `
    <ng-template kpTooltipPortal>
      <div kpTooltipPositioner>
        <div kpTooltipPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class TooltipContent {}

@Component({
  selector: "test-page",
  imports: [KpTooltip, KpTooltipTrigger, KpPopupContent, TooltipContent, Made, Once],
  template: `
    <ng-container kpTooltip [(open)]="open">
      <button kpTooltipTrigger>Save</button>
      <test-tooltip-content><test-once /><test-made *kpPopupContent /></test-tooltip-content>
    </ng-container>
  `,
})
class TooltipPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-hover-card-content",
  imports: [KpHoverCardPortal, KpHoverCardPositioner, KpHoverCardPopup],
  template: `
    <ng-template kpHoverCardPortal>
      <div kpHoverCardPositioner>
        <div kpHoverCardPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class HoverCardContent {}

@Component({
  selector: "test-page",
  imports: [KpHoverCard, KpHoverCardTrigger, KpPopupContent, HoverCardContent, Made, Once],
  template: `
    <ng-container kpHoverCard [(open)]="open">
      <a kpHoverCardTrigger href="#profile">Profile</a>
      <test-hover-card-content>
        <test-once /><test-made *kpPopupContent />
      </test-hover-card-content>
    </ng-container>
  `,
})
class HoverCardPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-tour-content",
  imports: [KpTourPortal, KpTourPositioner, KpTourPopup],
  template: `
    <ng-container *kpTourPortal>
      <div kpTourPositioner>
        <div *kpTourPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-container>
  `,
})
class TourContent {}

@Component({
  selector: "test-page",
  imports: [KpTour, KpPopupContent, TourContent, Made, Once],
  template: `
    <ng-container kpTour [steps]="steps" [(open)]="open">
      <test-tour-content><test-once /><test-made *kpPopupContent /></test-tour-content>
    </ng-container>
  `,
})
class TourPage implements Controlled {
  readonly open = signal(false)
  protected readonly steps = [{ id: "welcome" }]
}

@Component({
  selector: "test-trigger-menu-content",
  imports: [KpTriggerMenuPortal, KpTriggerMenuPositioner, KpTriggerMenuPopup],
  template: `
    <ng-container *kpTriggerMenuPortal>
      <div kpTriggerMenuPositioner>
        <div kpTriggerMenuPopup aria-label="People" data-testid="popup"><ng-content /></div>
      </div>
    </ng-container>
  `,
})
class TriggerMenuContent {}

/** Opened by what is typed: its caller's `open` only closes it. */
@Component({
  selector: "test-page",
  imports: [KpTriggerMenu, KpTriggerMenuTextarea, KpPopupContent, TriggerMenuContent, Made, Once],
  template: `
    <ng-container kpTriggerMenu [(open)]="open">
      <textarea kpTriggerMenuTextarea aria-label="Note" data-testid="note"></textarea>
      <test-trigger-menu-content>
        <test-once /><test-made *kpPopupContent />
      </test-trigger-menu-content>
    </ng-container>
  `,
})
class TriggerMenuPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-page",
  imports: [KpCombobox, KpComboboxInput, KpPopupContent, ComboboxContent, Made, Once],
  template: `
    <ng-container kpAutocomplete [(open)]="open">
      <input kpComboboxInput aria-label="Search" />
      <test-combobox-content><test-once /><test-made *kpPopupContent /></test-combobox-content>
    </ng-container>
  `,
})
class AutocompletePage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-page",
  imports: [KpMenu, KpContextMenuTrigger, KpPopupContent, MenuContent, Made, Once],
  template: `
    <ng-container kpContextMenu [(open)]="open">
      <div kpContextMenuTrigger>Area</div>
      <test-menu-content><test-once /><test-made *kpPopupContent /></test-menu-content>
    </ng-container>
  `,
})
class ContextMenuPage implements Controlled {
  readonly open = signal(false)
}

/** A submenu's own: the popup the directive follows is the submenu's, not its parent's. */
@Component({
  selector: "test-submenu-content",
  imports: [KpMenuPortal, KpMenuPositioner, KpMenuPopup],
  template: `
    <ng-template kpMenuPortal>
      <div kpMenuPositioner>
        <div kpMenuPopup data-testid="popup"><ng-content /></div>
      </div>
    </ng-template>
  `,
})
class SubmenuContent {}

@Component({
  selector: "test-page",
  imports: [
    KpMenu,
    KpMenuTrigger,
    KpMenuSubmenuRoot,
    KpMenuSubmenuTrigger,
    KpPopupContent,
    MenuContent,
    SubmenuContent,
    Made,
    Once,
  ],
  template: `
    <ng-container kpMenu [defaultOpen]="true">
      <button kpMenuTrigger>File</button>
      <test-menu-content>
        <ng-container kpMenuSubmenuRoot [(open)]="open">
          <div kpMenuSubmenuTrigger>Share</div>
          <test-submenu-content>
            <test-once />
            <test-made *kpPopupContent />
          </test-submenu-content>
        </ng-container>
      </test-menu-content>
    </ng-container>
  `,
})
class SubmenuPage implements Controlled {
  readonly open = signal(false)
}

@Component({
  selector: "test-navigation-content",
  imports: [KpNavigationMenuContent],
  template: `<ng-template kpNavigationMenuContent><ng-content /></ng-template>`,
})
class NavigationContent {}

@Component({
  selector: "test-page",
  imports: [
    KpNavigationMenu,
    KpNavigationMenuList,
    KpNavigationMenuItem,
    KpNavigationMenuTrigger,
    KpNavigationMenuPortal,
    KpNavigationMenuPositioner,
    KpNavigationMenuPopup,
    KpNavigationMenuViewport,
    KpPopupContent,
    NavigationContent,
    Made,
    Once,
  ],
  template: `
    <nav kpNavigationMenu [value]="open() ? 'products' : null" aria-label="Site">
      <ul kpNavigationMenuList>
        <li kpNavigationMenuItem [value]="'products'">
          <button kpNavigationMenuTrigger>Products</button>
          <test-navigation-content>
            <test-once /><test-made *kpPopupContent />
          </test-navigation-content>
        </li>
      </ul>
      <ng-template kpNavigationMenuPortal>
        <div kpNavigationMenuPositioner>
          <div kpNavigationMenuPopup data-testid="popup"><div kpNavigationMenuViewport></div></div>
        </div>
      </ng-template>
    </nav>
  `,
})
class NavigationPage implements Controlled {
  readonly open = signal(false)
}

/** Each popup, and how it is opened when its caller's `open` does not open it. */
const EVERY: { name: string; page: new () => Controlled; open?: () => Promise<void> }[] = [
  { name: "a popover", page: PopoverPage },
  { name: "a date picker", page: DatePickerPage },
  { name: "a dialog", page: DialogPage },
  { name: "an alert dialog", page: AlertDialogPage },
  { name: "a drawer", page: DrawerPage },
  { name: "a tooltip", page: TooltipPage },
  { name: "a hover card", page: HoverCardPage },
  { name: "a tour", page: TourPage },
  {
    name: "a trigger menu",
    page: TriggerMenuPage,
    open: async () => {
      await userEvent.click(find("note")!)
      await userEvent.keyboard(" @")
    },
  },
  { name: "an autocomplete", page: AutocompletePage },
  { name: "a context menu", page: ContextMenuPage },
  { name: "a submenu", page: SubmenuPage },
  { name: "a navigation menu's item", page: NavigationPage },
]

describe.each(EVERY)("$name", ({ page, open }) => {
  it("makes what it holds each time it opens, and destroys it once closed", async () => {
    const drawn = await draw(page)
    const opens = open ?? (async () => drawn.open.set(true))
    expect(log).toMatchObject({ made: 0, once: 1 })
    await opens()
    await shows("made 1")
    drawn.open.set(false)
    await expect.poll(() => find("made")).toBeNull()
    expect(log.gone).toBe(1)
    await opens()
    await shows("made 2")
    expect(log).toMatchObject({ made: 2, gone: 1, once: 1, inPopup: [true, true] })
  })
})
