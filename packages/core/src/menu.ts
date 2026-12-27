import { bindable } from "./bindable.ts"
import { directionOf } from "./direction.ts"
import type { DirectionAround } from "./direction.ts"
import type { Menubar, MenubarMember } from "./menubar.ts"
import { details, flag, handleOf, holdHandle } from "./part.ts"
import type { ChangeDetails, Handle, Part, PartProps } from "./part.ts"
import type {
  MenuCheckboxItemCheckedChangeReason,
  MenuOpenChangeReason,
  MenuRadioGroupValueChangeReason,
} from "./reasons.ts"
import { computed, effect, keyed, signal, untracked } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import { createList, pointerMoved } from "./services/list.ts"
import type { List, ListRow } from "./services/list.ts"
import { lockPage, popupFocus } from "./services/popup-focus.ts"
import { popupSize } from "./services/popup-size.ts"
import { createPopup, instantOf } from "./services/popup.ts"
import type { Instant } from "./services/popup.ts"
import { createPlacement, pointAnchor } from "./services/position.ts"
import { presentPart } from "./services/presence.ts"
import type { PresentPart } from "./services/presence.ts"
import type { PositionOptions } from "./services/position.ts"
import { createSafeArea } from "./services/safe-area.ts"

export interface MenuProps {
  id: string
  /** Whether it is open, when the caller holds it. */
  open?: boolean | undefined
  /** Whether it starts open, when the caller does not hold `open`. Read once. */
  defaultOpen?: boolean | undefined
  /** Heard as it is about to open or close: `details.cancel()` keeps it as it was. */
  onOpenChange?: ((open: boolean, details: ChangeDetails<MenuOpenChangeReason>) => void) | undefined
  /** The trigger cannot be pressed; a submenu's is passed over. */
  disabled?: boolean | undefined
  /** Whether the arrows go round from the last item to the first. Default: they do. */
  loopFocus?: boolean | undefined
  /**
   * Whether the arrows wrap from the last item to the first.
   * @deprecated Use `loopFocus`, which wins when both are given.
   */
  loop?: boolean | undefined
  /**
   * Holds the page while the menu is open: its scroll is locked, and a press outside closes
   * the menu and reaches nothing. Default: it does not. Not for a submenu.
   */
  modal?: boolean | undefined
  /**
   * Where the menu puts its handle for a caller outside its parts (`MenuActions`): `current`
   * holds it while the menu is in the page, and is `null` once it is gone. React's `useRef`, or
   * a plain `{ current: null }` on every other framework.
   */
  actionsRef?: { current: MenuActions | null } | undefined
}

/** What a menu is now, as its handle's `state()` says it. */
export interface MenuState {
  /** Whether it is open: from the moment it is asked to open until it is asked to close. */
  readonly open: boolean
}

/**
 * What a caller does to a menu from outside its parts, and how it reads and follows it. Each
 * change is told to `onOpenChange` with `details.reason` `"imperative-action"`, and may be
 * refused there.
 */
export interface MenuActions extends Handle<MenuState> {
  /**
   * Opens it, with focus on the menu itself: an arrow goes to its first item or its last. A
   * disabled menu does not open, nor a submenu while the menu around it is closed. `at` is for a
   * context menu: a place in the viewport (`{ x: event.clientX, y: event.clientY }`), where it
   * opens, or moves to if it is open. Without it, it opens at the middle of its area.
   */
  open(at?: { x: number; y: number }): void
  /** Closes it, choosing nothing. A submenu closes by itself: the menu around it stays. */
  close(): void
}

export interface MenuItemOptions {
  /** Disables this item: it cannot be pressed, and the arrows pass over it. */
  disabled?: boolean | undefined
  /** What typing matches; the item's text when left out. */
  label?: string | undefined
  /**
   * Whether choosing the item closes the menu. Default: it does for an item, and does not for a
   * checkbox or a radio item.
   */
  closeOnSelect?: boolean | undefined
  /**
   * Whether choosing the item closes the menu.
   * @deprecated Use `closeOnSelect`, which says the same and wins when both are given.
   */
  closeOnClick?: boolean | undefined
}

export interface MenuCheckboxItemProps extends MenuItemOptions {
  /** Whether the item is checked, when the caller holds it. */
  checked?: boolean | undefined
  /** Whether the item starts checked, when the caller does not hold `checked`. Read once. */
  defaultChecked?: boolean | undefined
  /**
   * Heard as the item is about to be checked or unchecked: `details.cancel()` keeps it as it was.
   */
  onCheckedChange?:
    | ((checked: boolean, details: ChangeDetails<MenuCheckboxItemCheckedChangeReason>) => void)
    | undefined
}

export interface MenuRadioGroupProps<Value = unknown> {
  /** The chosen value; `null` is "none". */
  value?: Value | null | undefined
  /** The value it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: Value | null | undefined
  /** Told an item's own value, never `null`: a press chooses, and nothing takes the choice back. */
  onValueChange?:
    | ((value: Value, details: ChangeDetails<MenuRadioGroupValueChangeReason>) => void)
    | undefined
  /** Disables every item of the group. */
  disabled?: boolean | undefined
}

/** A group of items, and the label that names it. */
export interface MenuGroup {
  readonly root: Part
  readonly label: Part
}

export interface MenuCheckboxItem {
  readonly checked: ReadonlySignal<boolean>
  readonly part: Part
  /** The mark the item shows while it is checked: in the page then, and through its exit. */
  readonly indicator: PresentPart
  mount(): () => void
}

export interface MenuRadioGroup<Value = unknown> {
  readonly value: ReadonlySignal<Value | null>
  readonly root: Part
  item(value: Value, options?: () => MenuItemOptions): Part
  /** Whether `value` is the chosen one, for an item's indicator. */
  checked(value: Value): ReadonlySignal<boolean>
  /**
   * The mark an item shows while it is the chosen one: in the page then, and through its exit.
   * Asked for again, a new one: an adapter keeps the one it made.
   */
  indicator(value: Value): PresentPart
  mount(): () => void
}

/** What a submenu needs of the menu it is in. Not for a caller. */
export interface MenuLink {
  readonly list: List
  readonly open: ReadonlySignal<boolean>
  /** Closes this menu and every one it was opened from. */
  closeAll(details: ChangeDetails): void
  /** Set by an open submenu: whether a pointer move over this menu's rows is on its way to it. */
  onTheWay: ((event: PointerEvent) => boolean) | undefined
  /** An arrow across the menus: in a bar, to the menu before or after. */
  sideways(by: 1 | -1, event: Event): void
}

export interface Menu {
  readonly open: ReadonlySignal<boolean>
  readonly mounted: ReadonlySignal<boolean>
  setOpen(open: boolean, details: ChangeDetails): void
  readonly positioning: Signal<Partial<PositionOptions>>
  mount(): () => void
  /** The button that opens the menu; in a submenu, the item of the menu around it that does. */
  readonly trigger: Part
  /**
   * A context menu's trigger: the area a secondary press, or a long press on a touch screen,
   * opens the menu in, at the pointer.
   */
  readonly area: Part
  readonly positioner: Part
  readonly popup: Part
  readonly arrow: Part
  /** An item's part. One per item element, with no controller of its own. */
  item(options?: () => MenuItemOptions): Part
  /** A group; `id` is its element's, and what its label's is made from. */
  group(id: string): MenuGroup
  /** A label that is in no group: it names nothing, and is valid there. */
  readonly label: Part
  readonly separator: Part
  checkboxItem(props: ReadonlySignal<MenuCheckboxItemProps>): MenuCheckboxItem
  radioGroup<Value = unknown>(
    props: ReadonlySignal<MenuRadioGroupProps<Value>>
  ): MenuRadioGroup<Value>
  readonly link: MenuLink
}

/** Where focus goes as the menu opens: a row, the menu itself, or nowhere (opened by hovering). */
type Entry = "first" | "last" | "popup" | "stay"

const NOTHING = () => {}
const ROWS = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'
/** How long the pointer rests on a submenu's trigger before it opens, in milliseconds. */
export const SUBMENU_DELAY = 100
/** How long a finger rests on a context menu's area before the menu opens, in milliseconds. */
export const LONG_PRESS = 500
/** How far the pointer travels, and for how long, before letting go chooses what it is on. */
const PRESS_SLOP = 4
/**
 * How long a press that opened a menu lasts, in milliseconds, before letting go on an item chooses
 * it.
 */
export const PRESS_HOLD = 200
/** How far a finger may move and still be resting, in pixels. */
const LONG_PRESS_SLOP = 10

const LABEL: Part = { props: computed(() => ({ role: "presentation" })), attach: () => NOTHING }
const SEPARATOR: Part = {
  props: computed(() => ({ role: "separator", "aria-orientation": "horizontal" })),
  attach: () => NOTHING,
}

const checkedState = (on: boolean) => ({
  "data-checked": flag(on),
  "data-unchecked": flag(!on),
})

/** The reasons a menu of a bar opens or closes as one of the bar's, with no motion of its own. */
const GROUP = new Set([
  "trigger-focus",
  "focus-out",
  "trigger-hover",
  "list-navigation",
  "sibling-open",
])

/** A click the keyboard made (Enter, Space, the menu's own press of the highlighted row). */
const byKeyboard = (event: Event) => (event as MouseEvent).detail === 0

export interface MenuAround extends DirectionAround {
  /** The menu it is a submenu of. */
  parent?: Menu | undefined
  /** The bar it is one of the menus of. */
  menubar?: Menubar | undefined
  /** A context menu: opened in an area, at the pointer. */
  context?: boolean | undefined
}

/**
 * A menu: a button that opens a list of actions. Given the menu it is inside (`around.parent`),
 * it is a submenu, and its trigger is an item of that menu. In a bar (`around.menubar`) its
 * trigger is one of the bar's; as a context menu (`around.context`) it has an area for one.
 */
export function createMenu(props: ReadonlySignal<MenuProps>, around: MenuAround = {}): Menu {
  const parent = around.parent?.link
  const bar = parent ? undefined : around.menubar?.link
  const id = props.peek().id
  const popupId = `${id}-popup`
  const triggerId = `${id}-trigger`
  const open = bindable<boolean, MenuOpenChangeReason>({
    value: () => props.get().open,
    defaultValue: props.peek().defaultOpen ?? false,
    onChange: (next, by) => props.peek().onOpenChange?.(next, by),
  })
  const disabled = computed(() => Boolean(props.get().disabled) || Boolean(bar?.disabled.get()))
  // Where a context menu was asked for, in the viewport, and the area it was asked in.
  let point = { x: 0, y: 0 }
  let area: HTMLElement | undefined
  const placement = createPlacement((given) => {
    // A submenu opens beside its trigger, on the side the text runs to (`data-side` says
    // `inline-end`, or `inline-start` once flipped). As does a menu of a bar that is a column.
    if (parent || bar?.vertical.get()) return { side: "inline-end", align: "start" }
    // With no side asked for, a context menu's corner is a little off the pointer, as Base
    // UI's: its first row is under it, and the pointer is inside the popup.
    if (around.context && !given.side && given.align !== "center")
      return { align: "start", sideOffset: -5, alignOffset: 2 }
    return { align: "start" }
  }, around.direction)
  const layer = createPopup({
    open,
    setOpen,
    kind: "menu",
    // The menu moves focus itself, to the row it was opened for; the popup gives it back.
    focus: popupFocus("none"),
    placement,
    size: popupSize(),
    // In a bar, the bar's `modal` says it for each of its menus.
    ...(parent
      ? {}
      : { swallow: () => (bar ? bar.modal() : Boolean(props.peek().modal)), hold: lockPage }),
    ...(around.context
      ? {
          anchor: () => pointAnchor(() => point, area),
          // A secondary press in the area moves the open menu there: it is not closed first,
          // which a caller who holds `open` would answer after the menu had been asked to move.
          outsidePress: (event: PointerEvent) =>
            !(area?.contains(event.target as Node) && (event.button === 2 || event.ctrlKey)),
        }
      : {}),
  })
  const list = createList({
    selector: ROWS,
    loop: () => props.peek().loopFocus ?? props.peek().loop ?? true,
  })
  const way = createSafeArea()

  let trigger: HTMLElement | undefined
  let popup: HTMLElement | undefined
  let entry: Entry = "popup"
  let opening: ReturnType<typeof setTimeout> | undefined
  // Where the pointer last was on a submenu's trigger.
  let rested: [number, number] | undefined

  // Why its motion should be skipped: said by the last change that went through.
  const instant = signal<Instant | "group" | undefined>(undefined)

  function setOpen(next: boolean, by: ChangeDetails<MenuOpenChangeReason>) {
    if (next && disabled.peek()) return
    open.set(next, by)
    if (by.canceled) return
    // Going from one menu of a bar to the next, neither moves: the bar's menus are one.
    instant.set(bar && GROUP.has(by.reason) ? "group" : instantOf(next, by))
  }

  function openFor(where: Entry, by: ChangeDetails<MenuOpenChangeReason>) {
    clearTimeout(opening)
    opening = undefined
    if (open.peek()) {
      // Open already (by hovering): the key still takes focus in.
      if (where !== "stay") enter(where)
      return
    }
    entry = where
    setOpen(true, by)
  }

  function enter(where: Entry) {
    if (where === "stay") return
    if (where !== "popup") {
      list.highlight(undefined)
      list.move(where)
      if (list.highlighted.peek()) return
    }
    list.highlight(undefined, true)
  }

  const link: MenuLink = {
    list,
    open,
    onTheWay: undefined,
    closeAll(by: ChangeDetails<MenuOpenChangeReason>) {
      // The innermost first: each gives focus back to the row it was opened from.
      setOpen(false, by)
      if (!by.canceled) parent?.closeAll(by)
    },
    sideways(by, event) {
      if (parent) parent.sideways(by, event)
      else bar?.step(member, by, event)
    },
  }
  const member: MenubarMember = {
    id,
    disabled,
    open,
    openFor,
    close: (by) => link.closeAll(by),
  }
  bar?.made(member)

  /** Whether a pointer move over one of this menu's rows is a pointer going to its submenu. */
  const passing = (event: PointerEvent) =>
    event.pointerType === "touch" || Boolean(link.onTheWay?.(event))

  /** Whether an event the popup hears is from one of its own rows, not a menu inside it. */
  const own = (event: Event) =>
    popup !== undefined && (event.target as Element).closest?.('[role="menu"]') === popup

  /** What every kind of item shares: a row of the list that takes the highlight and a press. */
  function rowPart(
    role: string,
    options: () => MenuItemOptions,
    closes: boolean,
    extra: () => PartProps,
    press: (event: Event) => void
  ): Part {
    const row = list.row(options)
    return {
      props: computed(() => {
        const off = Boolean(options().disabled)
        return {
          role,
          tabindex: "-1",
          "aria-disabled": off ? "true" : undefined,
          ...extra(),
          "data-highlighted": flag(row.active.get()),
          "data-disabled": flag(off),
          onPointerMove(event: PointerEvent) {
            if (!pointerMoved(event) || off || row.active.peek() || passing(event)) return
            list.highlight(row, true)
          },
          onPointerLeave(event: PointerEvent) {
            // Off every row, the menu itself has focus: the keys still work from there.
            if (row.active.peek() && !passing(event)) list.highlight(undefined, true)
          },
          onClick(event: Event) {
            if (options().disabled) return
            press(event)
            const given = options()
            if (given.closeOnSelect ?? given.closeOnClick ?? closes)
              link.closeAll(details("item-press", event))
          },
        }
      }),
      attach: (element) => row.attach(element),
    }
  }

  // A submenu's trigger is a row of the menu around it.
  const triggerRow: ListRow | undefined = parent?.list.row(() => ({ disabled: disabled.peek() }))

  const rootTrigger = (): PartProps => ({
    type: "button",
    id: triggerId,
    "aria-haspopup": "menu",
    ...layer.expanded(popupId),
    "data-pressed": flag(open.get()),
    disabled: flag(disabled.get()),
    "data-disabled": flag(disabled.get()),
    // In a bar it is one of the bar's items, and the bar is one stop for Tab.
    ...(bar ? { role: "menuitem", tabindex: bar.tabindex(member) } : {}),
    // A mouse opens it as the button goes down, so one press can open it, travel to an item
    // and choose it by letting go. A finger opens it with the click: its press may be a scroll.
    onPointerDown(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey) return
      if (open.peek() || disabled.peek()) return
      press = { x: event.clientX, y: event.clientY, at: performance.now() }
      const by = details("trigger-press", event)
      openFor("popup", by)
      // Refused: there is no press to follow. Asked, not read back: a caller who holds `open`
      // answers later, and the click that ends this press would then close the menu.
      if (by.canceled) return void (press = undefined)
      const document = (event.currentTarget as Element).ownerDocument
      document.addEventListener("pointerup", release, { capture: true, once: true })
    },
    // Focus stays out of the button for that press: the menu takes it as it is drawn, in each
    // framework's own time, and the browser would give it to the button after some of them.
    onMouseDown(event: MouseEvent) {
      if (press) event.preventDefault()
    },
    onClick(event: Event) {
      // The click that ends the press that opened it.
      if (press) return void (press = undefined)
      if (open.peek()) setOpen(false, details("trigger-press", event))
      // From the keyboard, the first item takes focus; from a pointer, the menu itself.
      else openFor(byKeyboard(event) ? "first" : "popup", details("trigger-press", event))
    },
    onKeyDown(event: KeyboardEvent) {
      const column = Boolean(bar?.vertical.peek())
      const opens = column
        ? event.key === forward(event.currentTarget as Element)
        : event.key === "ArrowDown" || event.key === "ArrowUp"
      if (!opens) return void bar?.key(event)
      event.preventDefault()
      openFor(event.key === "ArrowUp" ? "last" : "first", details("trigger-press", event))
    },
    ...(bar
      ? {
          onFocus: (event: FocusEvent) => bar.focused(event.currentTarget as HTMLElement),
          onPointerMove(event: PointerEvent) {
            // While another of the bar's menus is open, the pointer opens this one in its place.
            if (event.pointerType === "touch" || open.peek() || !bar.anyOpen()) return
            openFor("popup", details("trigger-hover", event))
          },
        }
      : {}),
  })

  /** The mouse press that opened the menu, until it ends. */
  let press: { x: number; y: number; at: number } | undefined

  /** The button let go: over an item the pointer travelled to, that item is chosen. */
  function release(event: PointerEvent) {
    const began = press
    // Let go on the trigger, its click follows and ends the press; anywhere else, this does.
    if (!trigger?.contains(event.target as Node)) press = undefined
    if (!began || !open.peek()) return
    const moved = Math.hypot(event.clientX - began.x, event.clientY - began.y) > PRESS_SLOP
    if (!moved || performance.now() - began.at < PRESS_HOLD) return
    const row = (event.target as Element).closest?.<HTMLElement>(ROWS)
    if (row && list.rowOf(row)) row.click()
  }

  function openAt(x: number, y: number, by: ChangeDetails<MenuOpenChangeReason>) {
    if (disabled.peek()) return
    point = { x, y }
    // Open already, it moves to where it is asked for now, and has focus again: the press
    // that asked took it to the page.
    if (open.peek()) {
      placement.position.refresh()
      enter("popup")
    } else openFor("popup", by)
  }

  let resting: ReturnType<typeof setTimeout> | undefined
  let rest = { x: 0, y: 0 }
  const lift = () => {
    clearTimeout(resting)
    resting = undefined
  }

  const state = computed<MenuState>(
    () => ({ open: open.get() }),
    (a, b) => a.open === b.open
  )
  const actions: MenuActions = {
    open(at) {
      const by = details("imperative-action")
      if (around.context && (at || !open.peek())) {
        const box = area?.getBoundingClientRect()
        return openAt(
          at?.x ?? (box ? box.left + box.width / 2 : point.x),
          at?.y ?? (box ? box.top + box.height / 2 : point.y),
          by
        )
      }
      if (open.peek()) return
      if (parent && triggerRow) {
        if (!parent.open.peek() || disabled.peek()) return
        // A submenu stays open only while its trigger has the highlight.
        parent.list.highlight(triggerRow, true)
      }
      openFor("popup", by)
    },
    close() {
      // One the pointer is resting to open does not open after it.
      clearTimeout(opening)
      opening = undefined
      setOpen(false, details("imperative-action"))
    },
    ...handleOf(state),
  }

  const forward = (element: Element) =>
    directionOf(element, around.direction) === "rtl" ? "ArrowLeft" : "ArrowRight"

  const subTrigger = (row: ListRow, within: MenuLink): PartProps => ({
    role: "menuitem",
    tabindex: "-1",
    id: triggerId,
    "aria-haspopup": "menu",
    ...layer.expanded(popupId),
    "aria-disabled": disabled.get() ? "true" : undefined,
    "data-highlighted": flag(row.active.get()),
    "data-disabled": flag(disabled.get()),
    onPointerMove(event: PointerEvent) {
      if (!pointerMoved(event) || disabled.peek() || event.pointerType === "touch") return
      rested = [event.clientX, event.clientY]
      if (!row.active.peek()) {
        if (within.onTheWay?.(event)) return
        within.list.highlight(row, true)
      }
      if (open.peek() || opening) return
      opening = setTimeout(() => {
        opening = undefined
        // Focus stays on the trigger until the pointer or a key goes in.
        openFor("stay", details("trigger-hover", event))
      }, SUBMENU_DELAY)
    },
    onPointerLeave(event: PointerEvent) {
      clearTimeout(opening)
      opening = undefined
      // Open, the trigger keeps the highlight, and the pointer may be on its way to the popup:
      // from where it last was on the trigger, not from where it is by now.
      if (open.peek()) way.leave(...(rested ?? [event.clientX, event.clientY]))
      else if (row.active.peek() && !within.onTheWay?.(event))
        within.list.highlight(undefined, true)
    },
    onClick(event: Event) {
      if (disabled.peek()) return
      openFor(byKeyboard(event) ? "first" : "popup", details("trigger-press", event))
    },
    onKeyDown(event: KeyboardEvent) {
      if (disabled.peek() || event.key !== forward(event.currentTarget as Element)) return
      event.preventDefault()
      openFor("first", details("list-navigation", event))
    },
  })

  function radioGroup<Value>(
    groupProps: ReadonlySignal<MenuRadioGroupProps<Value>>
  ): MenuRadioGroup<Value> {
    // `undefined` means "not controlled", so "none" is `null`.
    const value = bindable<Value | null, MenuRadioGroupValueChangeReason>({
      value: () => groupProps.get().value,
      defaultValue: groupProps.peek().defaultValue ?? null,
      // Only an item's own value is ever set (a press on it): `null` is the "none" the
      // group may begin with, and is never told.
      onChange: (next, by) => groupProps.peek().onValueChange?.(next as Value, by),
    })
    const isChecked = keyed(value as ReadonlySignal<Value | null>)
    // Each item's own options, for its indicator to say whether it is disabled. An item is made
    // before the indicator inside it, so its options are known when the indicator reads them.
    const optionsOf = new Map<Value, () => MenuItemOptions>()
    const off = (item: Value) =>
      Boolean(optionsOf.get(item)?.().disabled) || Boolean(groupProps.get().disabled)
    return {
      value,
      mount: () => () => isChecked.dispose(),
      checked: (item) => isChecked.is(item),
      root: {
        props: computed(() => ({
          role: "group",
          "data-disabled": flag(groupProps.get().disabled),
        })),
        attach: () => NOTHING,
      },
      item(item, options = () => ({})) {
        const on = isChecked.is(item)
        optionsOf.set(item, options)
        return rowPart(
          "menuitemradio",
          () => ({
            ...options(),
            disabled: Boolean(options().disabled) || Boolean(groupProps.get().disabled),
          }),
          false,
          () => ({ "aria-checked": String(on.get()), ...checkedState(on.get()) }),
          (event) => value.set(item, details("item-press", event))
        )
      },
      indicator(item) {
        const on = isChecked.is(item)
        return presentPart(on, () => ({
          "aria-hidden": "true",
          ...checkedState(on.get()),
          "data-disabled": flag(off(item)),
        }))
      },
    }
  }

  return {
    open,
    mounted: layer.mounted,
    setOpen,
    positioning: placement.positioning,
    link,
    area: {
      props: computed(() => ({
        "data-popup-open": flag(open.get()),
        "data-pressed": flag(open.get()),
        onContextMenu(event: MouseEvent) {
          if (disabled.peek()) return
          // The menu in place of the browser's own.
          event.preventDefault()
          lift()
          openAt(event.clientX, event.clientY, details("trigger-press", event))
        },
        // A touch screen has no secondary press, and not every one sends `contextmenu` for a
        // finger that rests: the rest is timed here.
        onPointerDown(event: PointerEvent) {
          if (event.pointerType !== "touch" || disabled.peek()) return
          lift()
          rest = { x: event.clientX, y: event.clientY }
          resting = setTimeout(() => {
            resting = undefined
            openAt(rest.x, rest.y, details("trigger-press", event))
          }, LONG_PRESS)
        },
        onPointerMove(event: PointerEvent) {
          if (!resting) return
          // A finger that moves is scrolling.
          if (Math.hypot(event.clientX - rest.x, event.clientY - rest.y) > LONG_PRESS_SLOP) lift()
        },
        onPointerUp: lift,
        onPointerCancel: lift,
      })),
      attach(element) {
        area = element
        return () => {
          lift()
          if (area === element) area = undefined
        }
      },
    },
    mount() {
      const stops = [layer.start(), holdHandle(() => props.get().actionsRef, actions)]
      if (bar) {
        stops.push(
          bar.made(member),
          // One menu of a bar is open at a time, and one that has left is not.
          effect(() => {
            if (!open.get()) return
            untracked(() => bar.opened(member))
            return () => untracked(() => bar.closed(member))
          })
        )
      }
      if (parent && triggerRow) {
        stops.push(
          // A submenu is open only while its menu is, and while its trigger has the highlight.
          effect(() => {
            const stays = parent.open.get() && parent.list.highlighted.get() === triggerRow
            if (stays) return
            untracked(() => {
              clearTimeout(opening)
              opening = undefined
              if (open.peek()) setOpen(false, details("focus-out"))
            })
          }),
          effect(() => {
            if (!open.get()) return
            // While it is open, the rows between its trigger and its popup let the pointer by.
            const guard = (event: PointerEvent) =>
              popup !== undefined &&
              way.holds(event.clientX, event.clientY, popup.getBoundingClientRect())
            parent.onTheWay = guard
            return () => {
              if (parent.onTheWay === guard) parent.onTheWay = undefined
              way.clear()
            }
          })
        )
      }
      return () => {
        clearTimeout(opening)
        for (const stop of stops.reverse()) stop()
      }
    },
    trigger: {
      props: computed(() =>
        parent && triggerRow ? subTrigger(triggerRow, parent) : rootTrigger()
      ),
      attach(element) {
        trigger = element
        const stops = [layer.attachTrigger(element)]
        if (bar) stops.push(bar.join(element, member))
        if (triggerRow) stops.push(triggerRow.attach(element))
        return () => {
          for (const stop of stops.reverse()) stop()
          if (trigger === element) trigger = undefined
        }
      },
    },
    positioner: layer.positioner,
    arrow: layer.arrow,
    popup: {
      props: computed(() => ({
        id: popupId,
        role: "menu",
        tabindex: "-1",
        // A context menu has no trigger to be named by: its caller names it.
        "aria-labelledby": around.context ? undefined : triggerId,
        ...layer.state(),
        ...layer.placed(),
        "data-instant": instant.get(),
        onPointerEnter: () => way.clear(),
        onKeyDown(event: KeyboardEvent) {
          // React hands a key pressed in a submenu to the menu it was drawn inside as well.
          // A key a row already answered (a submenu's trigger opening it) is not the menu's too.
          if (!own(event) || event.defaultPrevented) return
          switch (event.key) {
            case " ":
              // Part of a name that is being typed, not a press.
              if (list.typing()) break
            // falls through
            case "Enter":
              event.preventDefault()
              // The row's own press: what a caller's handler on it hears too.
              return list.highlighted.peek()?.element()?.click()
            case "Tab":
              // The menu is one stop: Tab leaves it, and the trigger takes focus back.
              event.preventDefault()
              return link.closeAll(details("focus-out", event))
            case "ArrowLeft":
            case "ArrowRight":
              // Back out of a submenu, to its trigger.
              // The same out of a menu that opened beside its trigger, in a bar that is a column.
              if (
                (parent || bar?.vertical.peek()) &&
                event.key !== forward(event.currentTarget as Element)
              ) {
                event.preventDefault()
                return setOpen(false, details("list-navigation", event))
              }
              if (bar?.vertical.peek()) return
              // In a bar, across to the menu before or after.
              return link.sideways(
                event.key === forward(event.currentTarget as Element) ? 1 : -1,
                event
              )
          }
          list.key(event)
        },
      })),
      attach(element) {
        popup = element
        const stops = [
          list.attach(element),
          layer.attach(element),
          effect(() => {
            if (!open.get()) return untracked(() => list.highlight(undefined))
            // The items attach around the menu, in an order each framework chooses: once all
            // have, focus goes where the menu was opened for. Unless it closed in the meantime.
            const where = entry
            entry = "popup"
            queueMicrotask(() => {
              if (popup === element && open.peek()) enter(where)
            })
          }),
        ]
        return () => {
          for (const stop of stops.reverse()) stop()
          if (popup === element) popup = undefined
        }
      },
    },
    item: (options = () => ({})) =>
      rowPart(
        "menuitem",
        options,
        true,
        () => ({}),
        () => {}
      ),
    label: LABEL,
    separator: SEPARATOR,
    group(groupId) {
      const labelled = signal(false)
      const labelId = `${groupId}-label`
      return {
        root: {
          props: computed(() => ({
            id: groupId,
            role: "group",
            "aria-labelledby": labelled.get() ? labelId : undefined,
          })),
          attach: () => NOTHING,
        },
        label: {
          props: computed(() => ({ id: labelId, role: "presentation" })),
          attach() {
            labelled.set(true)
            return () => labelled.set(false)
          },
        },
      }
    },
    checkboxItem(itemProps) {
      const checked = bindable<boolean, MenuCheckboxItemCheckedChangeReason>({
        value: () => itemProps.get().checked,
        defaultValue: itemProps.peek().defaultChecked ?? false,
        onChange: (next, by) => itemProps.peek().onCheckedChange?.(next, by),
      })
      return {
        checked,
        mount: () => NOTHING,
        part: rowPart(
          "menuitemcheckbox",
          () => itemProps.get(),
          false,
          () => ({ "aria-checked": String(checked.get()), ...checkedState(checked.get()) }),
          (event) => checked.set(!checked.peek(), details("item-press", event))
        ),
        indicator: presentPart(checked, () => ({
          "aria-hidden": "true",
          ...checkedState(checked.get()),
          "data-disabled": flag(itemProps.get().disabled),
        })),
      }
    },
    radioGroup,
  }
}
