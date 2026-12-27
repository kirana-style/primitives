import { bindable } from "./bindable.ts"
import type { Bindable } from "./bindable.ts"
import type { DirectionAround } from "./direction.ts"
import { details, flag, handleOf, holdHandle } from "./part.ts"
import type { ChangeDetails, Handle, Part } from "./part.ts"
import type { NavigationMenuValueChangeReason } from "./reasons.ts"
import { computed, effect, signal, untracked } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import { tabbables } from "./services/focus.ts"
import { setGeometry } from "./services/geometry.ts"
import { popupFocus } from "./services/popup-focus.ts"
import { createPopup } from "./services/popup.ts"
import { createPlacement } from "./services/position.ts"
import type { PositionOptions } from "./services/position.ts"
import { createPresence } from "./services/presence.ts"
import { createRoving } from "./services/roving.ts"
import type { Orientation } from "./services/roving.ts"
import { SAFE_AREA_REST, createSafeArea } from "./services/safe-area.ts"

export interface NavigationMenuProps<Value = unknown> {
  id: string
  /** The item whose content is shown; `null` is "none". */
  value?: Value | null | undefined
  /** The item whose content it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: Value | null | undefined
  /**
   * Heard as another item's content is about to show, or none: `details.cancel()` keeps the value
   * as it was.
   */
  onValueChange?:
    | ((value: Value | null, details: ChangeDetails<NavigationMenuValueChangeReason>) => void)
    | undefined
  /** How long the pointer rests on a trigger before its content shows, in milliseconds. */
  delay?: number | undefined
  /**
   * How long after the pointer leaves the content goes, in milliseconds. A pointer on its way
   * from the trigger to the popup has not left.
   */
  closeDelay?: number | undefined
  /**
   * Whether the triggers are laid out across (the default) or down: the arrows that move between
   * them follow.
   */
  orientation?: Orientation | undefined
  /**
   * Where the menu puts its handle for a caller outside its parts (`NavigationMenuActions`):
   * `current` holds it while the menu is in the page, and is `null` once it is gone. React's
   * `useRef`, or a plain `{ current: null }` on every other framework.
   */
  actionsRef?: { current: NavigationMenuActions<Value> | null } | undefined
}

/** What a navigation menu is now, as its handle's `state()` says it. */
export interface NavigationMenuState<Value = unknown> {
  /** Whether an item's content is shown. */
  readonly open: boolean
  /** The item whose content is shown, by its `value`; `null` for none. */
  readonly value: Value | null
}

/**
 * What a caller does to a navigation menu from outside its parts, and how it reads and follows
 * it. Each change is told to `onValueChange` with `details.reason` `"imperative-action"`, and
 * may be refused there.
 */
export interface NavigationMenuActions<Value = unknown> extends Handle<NavigationMenuState<Value>> {
  /**
   * Shows the content of the item of this `value`, in place of the one that is shown. Focus
   * stays where it is. An item given no `value` cannot be named.
   */
  open(value: Value): void
  /** Closes the menu, whichever item's content is shown. */
  close(): void
}

export interface NavigationMenuLinkOptions {
  /** The link is the page the reader is on. */
  active?: boolean | undefined
  /** Whether following it closes the menu. Default: it does. */
  closeOnSelect?: boolean | undefined
  /**
   * Whether following it closes the menu.
   * @deprecated Use `closeOnSelect`, which says the same and wins when both are given.
   */
  closeOnClick?: boolean | undefined
}

/** What an item's trigger takes of its own. */
export interface NavigationMenuTriggerOptions {
  /** The trigger cannot be pressed, and the pointer resting on it shows nothing. */
  disabled?: boolean | undefined
}

/** One item of the menu: a trigger, and the content it shows. */
export interface NavigationMenuItem {
  readonly open: ReadonlySignal<boolean>
  /** Whether the content is in the page: while it is shown, and through its exit. */
  readonly mounted: ReadonlySignal<boolean>
  readonly trigger: Part
  /** The trigger, with options of its own: `trigger` is this with none. */
  triggerPart(options: () => NavigationMenuTriggerOptions): Part
  /** A mark on the trigger that shows whether its content is open. */
  readonly icon: Part
  readonly content: Part
  mount(): () => void
}

export interface NavigationMenu<Value = unknown> {
  readonly value: ReadonlySignal<Value | null>
  readonly open: ReadonlySignal<boolean>
  /** Whether the popup is in the page. */
  readonly mounted: ReadonlySignal<boolean>
  setValue(value: Value | null, details: ChangeDetails): void
  readonly positioning: Signal<Partial<PositionOptions>>
  /** Where every item's content is drawn, once it is in the page. */
  readonly viewportElement: ReadonlySignal<HTMLElement | undefined>
  mount(): () => void
  readonly root: Part
  readonly list: Part
  /**
   * An item, by its value: asked for again, the same. An item that was given no value is asked
   * for by an id its framework made. Nothing is made until one of its parts is read, so an
   * item that is only a link costs nothing.
   */
  item(value: Value): NavigationMenuItem
  /** An item's own element, with a value or without: it says nothing of its own. */
  readonly itemPart: Part
  /** A link, in the list or in an item's content. */
  link(options?: () => NavigationMenuLinkOptions): Part
  readonly positioner: Part
  readonly popup: Part
  readonly viewport: Part
  readonly arrow: Part
  readonly backdrop: Part
}

/**
 * How long the pointer rests on a trigger before its content shows, and how long after it leaves
 * before the content goes, in milliseconds, where `delay` and `closeDelay` do not say.
 */
export const NAVIGATION_DELAY = 50
/** How soon after the pointer opened an item a press on its trigger is still that opening. */
const HOVER_PRESS = 300
const NOTHING = () => {}
const ITEM: Part = { props: computed(() => ({})), attach: () => NOTHING }
/**
 * The viewport, for the moment a content is measured: a column as wide as its widest content,
 * whose contents each take their own width (or the one their style gives) and their own height
 * (a percentage of a height that is not given is none). One that is leaving and still in the
 * flow beside it does not widen it.
 */
const MEASURE =
  ";display:flex!important;flex-direction:column!important;align-items:flex-start!important" +
  ";width:max-content!important;height:max-content!important;min-width:0!important" +
  ";min-height:0!important;max-width:none!important;max-height:none!important"

/**
 * A site's navigation: a row of links and of triggers that show a panel of more links. The
 * panels share one popup, which moves and resizes from one item to the next.
 */
export function createNavigationMenu<Value = unknown>(
  props: ReadonlySignal<NavigationMenuProps<Value>>,
  around: DirectionAround & {
    /** The menu whose content this one is inside: it is nested, and its root says so. */
    parent?: NavigationMenu | undefined
  } = {}
): NavigationMenu<Value> {
  const id = props.peek().id
  // `undefined` means "not controlled", so "none" is `null`.
  const value = bindable<Value | null, NavigationMenuValueChangeReason>({
    value: () => props.get().value,
    defaultValue: props.peek().defaultValue ?? null,
    onChange: (next, by) => props.peek().onValueChange?.(next, by),
  })
  const isOpen = computed(() => value.get() !== null)
  const orientation = computed(() => props.get().orientation ?? "horizontal")
  // Which way the content came from, for a design that slides it: the item before, or after.
  const from = signal<"left" | "right" | "up" | "down" | undefined>(undefined)
  // The positioner skips its motion as it is first drawn, and while the window is resized: it
  // would slide from where it was, or chase the new layout.
  const instant = signal(false)
  const viewportElement = signal<HTMLElement | undefined>(undefined)
  const roving = createRoving()
  const placement = createPlacement({ align: "start" }, around.direction)

  let list: HTMLElement | undefined
  let popup: HTMLElement | undefined
  let positioner: HTMLElement | undefined
  // The trigger the popup is placed against: the open item's, and the last one's as it closes.
  let anchor: HTMLElement | undefined
  let opening: ReturnType<typeof setTimeout> | undefined
  let closing: ReturnType<typeof setTimeout> | undefined
  let hovered = -Infinity
  // An item whose content takes focus as it is drawn: opened with the arrow that goes into it.
  let entering: Value | typeof NOTHING = NOTHING

  const triggers = new Map<Value, HTMLElement>()
  const contents = new Map<Value, HTMLElement>()
  const items = new Map<Value, NavigationMenuItem>()

  // The way from the open item's trigger to the popup: across the gap between them, and across
  // the triggers beside it, which a pointer going down to a link at the popup's far end passes.
  const way = createSafeArea()
  let unfollow: (() => void) | undefined
  const leaveWay = () => {
    unfollow?.()
    unfollow = undefined
    way.clear()
  }

  const clear = () => {
    clearTimeout(opening)
    clearTimeout(closing)
    opening = closing = undefined
    leaveWay()
  }

  function setValue(next: Value | null, by: ChangeDetails<NavigationMenuValueChangeReason>) {
    clear()
    const before = value.peek()
    if (next !== null && before !== null) {
      const a = triggers.get(before)
      const b = triggers.get(next)
      const after = a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
      // Down a column, the item after is below.
      if (orientation.peek() === "vertical") from.set(after ? "down" : "up")
      else from.set(after ? "right" : "left")
    } else from.set(undefined)
    value.set(next, by)
  }

  const open: Bindable<boolean, NavigationMenuValueChangeReason> = {
    get: () => isOpen.get(),
    peek: () => isOpen.peek(),
    subscribe: (listener) => isOpen.subscribe(listener),
    set(next, by) {
      if (!next) setValue(null, by)
    },
  }

  const layer = createPopup({
    open,
    setOpen: (next, by: ChangeDetails<NavigationMenuValueChangeReason>) => open.set(next, by),
    kind: "navigation-menu",
    placement,
    // Focus goes in with Tab or the arrow, never by itself; it comes back to the trigger.
    focus: popupFocus("none"),
    anchor: () => ({
      getBoundingClientRect: () => (anchor ?? list)?.getBoundingClientRect() ?? new DOMRect(),
      ...(anchor ? { contextElement: anchor } : {}),
    }),
    // Another trigger of the list is not outside: pressing it shows its content.
    branches: () => [list],
  })

  /**
   * The open content's size, for a popup that grows and shrinks from one item to the next: the
   * size the content takes by what it holds, not the size it has in the popup. A content that
   * fills the popup (Base UI's viewport, as shadcn/ui styles it: `height: 100%`, `width: auto`)
   * would otherwise measure the popup, still the last item's size. The viewport around it is laid
   * out for the measure as a column at its widest (`max-content`), each content at its own size,
   * and put back before anything is drawn. The popup itself is not touched, so a transition of
   * its size runs on, measured again or not.
   */
  function size() {
    const current = value.peek()
    const element = current === null ? undefined : contents.get(current)
    if (!element) return
    const holder = element.parentElement
    const viewport = holder && holder === viewportElement.peek() ? holder : undefined
    const own = viewport?.getAttribute("style") ?? null
    viewport?.setAttribute("style", (own ?? "") + MEASURE)
    const width = element.offsetWidth
    const height = element.offsetHeight
    if (viewport) {
      if (own === null) viewport.removeAttribute("style")
      else viewport.setAttribute("style", own)
    }
    for (const target of [popup, positioner]) {
      if (!target) continue
      const name = target === popup ? "popup" : "positioner"
      setGeometry(target, `--${name}-width`, `${width}px`)
      setGeometry(target, `--${name}-height`, `${height}px`)
    }
  }
  // Content that changes size while it is shown. Written a task later: the popup is nearer the
  // root than the content, and resizing it while the content's size is reported is a size the
  // browser cannot deliver in that frame.
  let observer: ResizeObserver | undefined
  const watch = (element: HTMLElement) => {
    observer ??=
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => void setTimeout(size))
    observer?.observe(element)
    return () => observer?.unobserve(element)
  }

  const leaveSoon = (event: Event) => {
    clearTimeout(closing)
    closing = setTimeout(() => {
      closing = undefined
      if (value.peek() !== null) setValue(null, details("trigger-hover", event))
    }, props.peek().closeDelay ?? NAVIGATION_DELAY)
  }

  /** The pointer rests on a trigger: its content shows after the delay. */
  const rest = (key: Value, event: Event) => {
    clearTimeout(opening)
    opening = setTimeout(() => {
      opening = undefined
      hovered = performance.now()
      setValue(key, details("trigger-hover", event))
    }, props.peek().delay ?? NAVIGATION_DELAY)
  }

  /** Whether the pointer is on its way to the popup, which then stays as it is for now. */
  const onWay = (event: PointerEvent) => {
    if (!unfollow || !popup) return false
    if (!way.holds(event.clientX, event.clientY, popup.getBoundingClientRect())) return false
    clearTimeout(opening)
    opening = undefined
    // Kept while the pointer moves: one that stops on the way is where it wanted to be.
    clearTimeout(closing)
    closing = setTimeout(() => {
      closing = undefined
      arrive(event)
    }, SAFE_AREA_REST)
    return true
  }

  /** The pointer is off the way, or stopped on it: what it is on by now has it. */
  const arrive = (event: PointerEvent) => {
    leaveWay()
    const target = event.target instanceof Element ? event.target : undefined
    if (target && popup?.contains(target)) return
    for (const [key, trigger] of triggers) {
      if (!target || !trigger.contains(target)) continue
      if (Object.is(value.peek(), key)) clearTimeout(closing)
      else if (!trigger.matches(":disabled, [data-disabled]")) rest(key, event)
      return
    }
    if (value.peek() !== null) leaveSoon(event)
  }

  /** The pointer left the open item's trigger: its moves are followed while they go to the popup. */
  const follow = (event: PointerEvent) => {
    leaveWay()
    const page = (event.currentTarget as Element | null)?.ownerDocument
    if (!page || !popup) return
    way.leave(event.clientX, event.clientY)
    const moved = (move: PointerEvent) => {
      if (move.pointerType === "mouse" && !onWay(move)) arrive(move)
    }
    page.addEventListener("pointermove", moved)
    unfollow = () => page.removeEventListener("pointermove", moved)
  }

  // An item is made when one of its parts is first read: an item that is only a link has no
  // trigger and no content, and makes nothing.
  function item(key: Value): NavigationMenuItem {
    const found = items.get(key)
    if (found) return found
    let made: NavigationMenuItem | undefined
    let running = false
    let stop: (() => void) | undefined
    const get = () => {
      if (!made) {
        made = make(key)
        // A part drawn into an item that is in the page already.
        if (running) stop = made.mount()
      }
      return made
    }
    const lazy: NavigationMenuItem = {
      get open() {
        return get().open
      },
      get mounted() {
        return get().mounted
      },
      get trigger() {
        return get().trigger
      },
      triggerPart(options) {
        return get().triggerPart(options)
      },
      get icon() {
        return get().icon
      },
      get content() {
        return get().content
      },
      mount() {
        running = true
        stop = made?.mount()
        return () => {
          running = false
          stop?.()
          stop = undefined
        }
      },
    }
    items.set(key, lazy)
    return lazy
  }

  let count = 0
  function make(key: Value): NavigationMenuItem {
    const contentId = `${id}-content-${count++}`
    const shown = computed(() => Object.is(value.get(), key))
    const presence = createPresence(shown)

    const triggerPart = (options: () => NavigationMenuTriggerOptions): Part => ({
      props: computed(() => {
        const off = Boolean(options().disabled)
        return {
          type: "button",
          "aria-expanded": String(shown.get()),
          "aria-controls": presence.mounted.get() ? contentId : undefined,
          "data-popup-open": flag(shown.get()),
          "data-pressed": flag(shown.get()),
          disabled: flag(off),
          "data-disabled": flag(off),
          onClick(event: Event) {
            if (off) return
            // The pointer opened it a moment ago: the press that follows is not a second wish.
            if (shown.peek() && performance.now() - hovered < HOVER_PRESS) return
            setValue(shown.peek() ? null : key, details("trigger-press", event))
          },
          onPointerEnter(event: PointerEvent) {
            if (event.pointerType !== "mouse" || off) return
            // Crossed on the way from the open item's trigger to its popup: not rested on.
            if (!shown.peek() && onWay(event)) return
            clear()
            if (!shown.peek()) rest(key, event)
          },
          onPointerLeave(event: PointerEvent) {
            if (event.pointerType !== "mouse") return
            clearTimeout(opening)
            opening = undefined
            if (value.peek() === null) return
            leaveSoon(event)
            if (shown.peek()) follow(event)
          },
          onKeyDown(event: KeyboardEvent) {
            const into = orientation.peek() === "horizontal" ? "ArrowDown" : "ArrowRight"
            if (event.key === into) {
              event.preventDefault()
              entering = key
              if (shown.peek()) enter(key)
              else setValue(key, details("list-navigation", event))
            } else if (event.key === "Tab" && !event.shiftKey && shown.peek()) {
              // The content is drawn elsewhere in the page: Tab goes on into it all the same.
              const first = tabbables(contents.get(key) ?? (event.currentTarget as HTMLElement))[0]
              if (!first || !contents.has(key)) return
              event.preventDefault()
              first.focus()
            }
          },
        }
      }),
      attach(element) {
        triggers.set(key, element)
        const leave = roving.register(element)
        return () => {
          leave()
          if (triggers.get(key) === element) triggers.delete(key)
        }
      },
    })

    const made: NavigationMenuItem = {
      open: shown,
      mounted: presence.mounted,
      mount: () => presence.start(),
      trigger: triggerPart(() => ({})),
      triggerPart,
      icon: {
        props: computed(() => ({ "aria-hidden": "true", "data-popup-open": flag(shown.get()) })),
        attach: () => NOTHING,
      },
      content: {
        props: computed(() => {
          const status = presence.status.get()
          return {
            id: contentId,
            "data-open": flag(shown.get()),
            "data-closed": flag(!shown.get()),
            "data-starting-style": flag(status === "starting"),
            "data-ending-style": flag(status === "ending"),
            "data-activation-direction": from.get(),
          }
        }),
        attach(element) {
          contents.set(key, element)
          const stops = [presence.attach(element), watch(element)]
          if (shown.peek()) {
            size()
            if (entering === key) queueMicrotask(() => enter(key))
          }
          return () => {
            for (const stop of stops.reverse()) stop()
            if (contents.get(key) === element) contents.delete(key)
          }
        },
      },
    }
    return made
  }

  /** Focus into an item's content: its first stop, or the content itself. */
  function enter(key: Value) {
    const element = contents.get(key)
    if (!element || !Object.is(value.peek(), key)) return
    entering = NOTHING
    // The content may not be placed yet (it is, a moment later, under a trigger that is in
    // view): the page must not scroll to where an unplaced popup lies, its top.
    tabbables(element)[0]?.focus({ preventScroll: true })
  }

  // Heard on the popup's element, never through its props: React hands the events of a portal's
  // content to the components around it, and the content is drawn from its item, so the popup's
  // handlers would never hear the pointer come in from the trigger, or Tab on the content's last
  // stop. The page's own events go through every element around the content.
  const listen = (element: HTMLElement) => {
    const came = (event: PointerEvent) => {
      if (event.pointerType === "mouse") clear()
    }
    const went = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && value.peek() !== null) leaveSoon(event)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return
      const current = value.peek()
      const content = current === null ? undefined : contents.get(current)
      const trigger = current === null ? undefined : triggers.get(current)
      if (!content || !trigger) return
      const stops = tabbables(content)
      const active = content.ownerDocument.activeElement
      if (event.shiftKey && active === stops[0]) {
        event.preventDefault()
        trigger.focus()
      } else if (!event.shiftKey && active === stops[stops.length - 1]) {
        // Back to the trigger, and the key goes on from there: to what follows the trigger in
        // the page, as if the content had been written after it.
        trigger.focus()
        setValue(null, details("focus-out", event))
      }
    }
    element.addEventListener("pointerenter", came)
    element.addEventListener("pointerleave", went)
    element.addEventListener("keydown", key)
    return () => {
      element.removeEventListener("pointerenter", came)
      element.removeEventListener("pointerleave", went)
      element.removeEventListener("keydown", key)
    }
  }

  const state = computed<NavigationMenuState<Value>>(
    () => ({ open: isOpen.get(), value: value.get() }),
    (a, b) => Object.is(a.value, b.value)
  )
  const actions: NavigationMenuActions<Value> = {
    open(next) {
      if (!Object.is(value.peek(), next)) setValue(next, details("imperative-action"))
    },
    close: () => setValue(null, details("imperative-action")),
    ...handleOf(state),
  }

  return {
    value,
    open,
    mounted: layer.mounted,
    setValue,
    positioning: placement.positioning,
    viewportElement,
    item,
    mount() {
      const stops = [
        layer.start(),
        // The popup follows the open item's trigger, and gives focus back to it.
        effect(() => {
          const current = value.get()
          untracked(() => {
            const trigger = current === null ? undefined : triggers.get(current)
            if (!trigger) return
            anchor = trigger
            layer.attachTrigger(trigger)
            placement.position.refresh()
            size()
          })
        }),
        holdHandle(() => props.get().actionsRef, actions),
      ]
      return () => {
        clear()
        observer?.disconnect()
        observer = undefined
        for (const stop of stops.reverse()) stop()
      }
    },
    root: {
      props: computed(() => ({
        "data-orientation": orientation.get(),
        "data-open": flag(isOpen.get()),
        "data-nested": flag(Boolean(around.parent)),
      })),
      attach: () => NOTHING,
    },
    itemPart: ITEM,
    list: {
      props: computed(() => ({
        "data-orientation": orientation.get(),
        "data-open": flag(isOpen.get()),
        onKeyDown(event: KeyboardEvent) {
          // Along the triggers and the links of the list itself.
          roving.move(event, {
            orientation: orientation.peek(),
            loop: false,
            direction: around.direction,
          })
        },
      })),
      attach(element) {
        list = element
        return () => {
          if (list === element) list = undefined
        }
      },
    },
    link(options = () => ({})) {
      return {
        props: computed(() => ({
          "aria-current": options().active ? "page" : undefined,
          "data-active": flag(options().active),
          onClick(event: Event) {
            const given = options()
            if ((given.closeOnSelect ?? given.closeOnClick) === false || value.peek() === null) {
              return
            }
            setValue(null, details("link-press", event))
          },
        })),
        attach(element) {
          let leave: (() => void) | undefined
          // A link of the list is a stop of the list's arrows; one in a content is not. Known
          // once the list is in the page, whichever of the two a framework attaches first.
          queueMicrotask(() => {
            if (element.isConnected && list?.contains(element)) leave = roving.register(element)
          })
          return () => leave?.()
        },
      }
    },
    positioner: {
      props: computed(() => ({
        ...layer.positioner.props.get(),
        "data-instant": flag(instant.get()),
      })),
      attach(element) {
        positioner = element
        const detach = layer.positioner.attach(element)
        size()
        const view = element.ownerDocument.defaultView
        let first: ReturnType<typeof setTimeout> | undefined
        let resizing: ReturnType<typeof setTimeout> | undefined
        // Drawn open, it is placed with no motion: it would slide from where it lay unplaced.
        // Base UI lets it move again a task later.
        if (open.peek()) {
          instant.set(true)
          first = setTimeout(() => {
            first = undefined
            if (!resizing) instant.set(false)
          })
        }
        // While the window is resized, and for a moment after, it follows the layout at once.
        const resized = () => {
          if (!open.peek()) return
          instant.set(true)
          clearTimeout(resizing)
          resizing = setTimeout(() => {
            resizing = undefined
            instant.set(false)
          }, 100)
        }
        view?.addEventListener("resize", resized)
        return () => {
          view?.removeEventListener("resize", resized)
          clearTimeout(first)
          clearTimeout(resizing)
          instant.set(false)
          detach()
          if (positioner === element) positioner = undefined
        }
      },
    },
    popup: {
      props: computed(() => ({
        ...layer.state(),
        ...layer.placed(),
        ...layer.hidden(),
      })),
      attach(element) {
        popup = element
        const detach = layer.attach(element)
        const unlisten = listen(element)
        size()
        return () => {
          unlisten()
          detach()
          if (popup === element) popup = undefined
        }
      },
    },
    viewport: {
      props: computed(() => ({})),
      attach(element) {
        viewportElement.set(element)
        return () => {
          if (viewportElement.peek() === element) viewportElement.set(undefined)
        }
      },
    },
    arrow: layer.arrow,
    backdrop: {
      props: computed(() => ({ role: "presentation", ...layer.state() })),
      attach: () => NOTHING,
    },
  }
}
