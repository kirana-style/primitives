import { directionOf } from "./direction.ts"
import type { DirectionAround } from "./direction.ts"
import { defaultLabel, details, flag } from "./part.ts"
import type { ChangeDetails, ChangeSource, Part } from "./part.ts"
import { computed, signal } from "./reactivity.ts"
import type { SortableListMoveReason } from "./reasons.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { clearGeometry, setGeometry } from "./services/geometry.ts"
import type { Orientation } from "./services/roving.ts"

/** How far a press moves before it is a drag, in pixels: a press that moves less is a press. */
export const SORTABLE_LIST_SLOP = 4

/** An item moved: what it is, where it was and where it goes, each a place from 0. */
export interface SortableListMove {
  /** The item's `value`, as it was given; `undefined` for an item that was given none. */
  readonly value: unknown
  /** Its place before the move, from 0, among the list's items in the page's order. */
  readonly from: number
  /** Its place after it, from 0: where the caller puts it in the order it holds. */
  readonly to: number
}

/** What happened, for the words the live region says. */
export interface SortableListMessage {
  /**
   * `pick-up` when an item is picked up (by a key, or a pointer that has gone past the slop),
   * `move` each time the place it would go to changes, `drop` when it is let go there, `cancel`
   * when it goes back where it was (Escape, a caller who refused the move, focus that left it).
   */
  readonly type: "pick-up" | "move" | "drop" | "cancel"
  /** The item's `value`. */
  readonly value: unknown
  /** What the item is called: its `label`, else its `aria-label`, else its text. */
  readonly label: string
  /** Where it was picked up, from 0. */
  readonly from: number
  /** Where it is now, from 0: where a drop puts it, or where a cancel left it. */
  readonly to: number
  /** How many items the list has. */
  readonly total: number
  /** What moved it: the keyboard, a mouse, a finger, a pen, or an agent. */
  readonly source: ChangeSource
}

export interface SortableListProps {
  /** Whether the items lie one under the other (the default) or side by side. The arrows follow. */
  orientation?: Orientation | undefined
  /** No item can be picked up. */
  disabled?: boolean | undefined
  /**
   * Whether an item is dragged by its `Handle` alone, which then takes the keys. Without it the
   * whole item is dragged, and the item is a stop for Tab that Space and Enter pick up.
   */
  handle?: boolean | undefined
  /**
   * Told when an item is let go at another place than it began: `move.value` is the item's
   * `value`, `move.from` and `move.to` its places from 0. The caller holds the order and moves
   * the item in it; nothing is moved in the page meanwhile. `details.cancel()` refuses it: the
   * item goes back. A drop where it began is not told.
   */
  onMove?:
    | ((move: SortableListMove, details: ChangeDetails<SortableListMoveReason>) => void)
    | undefined
  /**
   * The words said for each step, in the page's language: given what happened, the text the
   * live region (`Status`) says. Returning nothing keeps the English default for that step.
   */
  message?: ((message: SortableListMessage) => string | undefined) | undefined
  /**
   * What a screen reader is told of the keys before an item is picked up, in the page's
   * language: the description of what takes them, the item or its `Handle`. Default: "Press
   * Space or Enter to pick it up, then the arrow keys to move it." `""` for none, where the
   * page describes it itself.
   */
  instructions?: string | undefined
  /**
   * The name it writes for assistive technology, English by default, to be given in the page's
   * language: `handle`, an item's `Handle`, told what the item is called (`"Move <item>"`): its
   * `label`, else its `aria-label`, else its text, which is `""` on a server that was given no
   * `label`. An `aria-label` given to the handle itself wins. The words said as an item moves
   * are `message`'s, and what is told of the keys is `instructions`.
   */
  labels?: { handle?: ((item: string) => string) | undefined } | undefined
}

export interface SortableListItemOptions {
  /** What the item is: handed back in `onMove` and the messages. */
  value?: unknown
  /** It cannot be picked up, by a pointer or a key. The others still move past it. */
  disabled?: boolean | undefined
  /**
   * What the messages and its `Handle`'s name call it, in place of its `aria-label` or its text,
   * which only the page has: given, a server names the handle in full.
   */
  label?: string | undefined
}

/** One item: its own part, and its handle's. */
export interface SortableListItem extends Part {
  /** The button that drags the item, where the root says `handle`. */
  readonly handle: Part
}

export interface SortableList {
  /** Whether an item is picked up, by a pointer or a key. */
  readonly dragging: ReadonlySignal<boolean>
  /** What the live region says now: the last step's words. */
  readonly message: ReadonlySignal<string>
  /** The element that holds the items. */
  readonly list: Part
  /** The live region the steps are said in. Its text is `message`. */
  readonly status: Part
  item(options: () => SortableListItemOptions): SortableListItem
  /** Nothing to start; what it returns lets go of a drag under way as the list leaves. */
  mount(): () => void
}

interface Entry {
  readonly options: () => SortableListItemOptions
  element: HTMLElement | undefined
  handle: HTMLElement | undefined
}

/** Where an item lies, in the list's own box: what its scroll has brought into view included. */
interface Box {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

interface Drag {
  readonly entry: Entry
  /** The items as they stood when it was picked up, in the page's order. */
  readonly order: readonly Entry[]
  readonly boxes: readonly Box[]
  readonly from: number
  readonly to: number
  /** A pointer's drag, or the keys'. */
  readonly pointer: boolean
  readonly source: ChangeSource
  /** What the keys pick it up from, or the pointer pressed: focus leaving it puts it back. */
  readonly element: HTMLElement
  /** Whether the items run right to left, read once as it is picked up. */
  readonly rtl: boolean
}

const NOTHING = () => {}
// What a press inside a whole item is meant for, not a drag: the item's own controls.
const CONTROLS =
  'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"]), label'
// Said twice, a text is not said again by some screen readers: the same words the second time
// carry a mark that draws nothing.
const JOINER = "⁠"

/** How an item is picked up, for who cannot see that it can be: what `instructions` replaces. */
const KEYS = "Press Space or Enter to pick it up, then the arrow keys to move it."

/** The English words for a step: what `message` replaces. */
function english(message: SortableListMessage): string {
  const { type, label, to, total, source } = message
  const at = `position ${to + 1} of ${total}`
  if (type === "pick-up") {
    return source === "keyboard"
      ? `Picked up ${label}, ${at}. Use the arrow keys to move it, Space or Enter to drop it, Escape to put it back.`
      : `Picked up ${label}, ${at}.`
  }
  if (type === "move") return `${label}, ${at}.`
  if (type === "drop") {
    return message.from === to
      ? `Dropped ${label} where it was, ${at}.`
      : `Dropped ${label} at ${at}.`
  }
  return `${label} put back at ${at}.`
}

/** An element's text, less what a handle in it says. */
function textWithout(element: Element, skip: Element | undefined): string {
  let text = ""
  for (const node of element.childNodes) {
    if (node.nodeType === 3) text += node.nodeValue ?? ""
    else if (
      node instanceof Element &&
      node !== skip &&
      !node.hasAttribute("hidden") &&
      node.getAttribute("aria-hidden") !== "true"
    )
      text += textWithout(node, skip)
  }
  return text.replace(/\s+/g, " ").trim()
}

const before = (a: Entry, b: Entry) =>
  a.element!.compareDocumentPosition(b.element!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

/**
 * A list whose items are put in another order by dragging them, with a pointer or the keys.
 * The caller holds the order: nothing in the page is moved while an item is dragged. Each item
 * says how far it is to be drawn from where it lies (`--sortable-list-item-offset-x/y`), the
 * dragged one following the pointer and the others making room, and a drop is told through
 * `onMove`, whose caller puts the item at its new place. Every step is said in a live region.
 */
export function createSortableList(
  props: ReadonlySignal<SortableListProps>,
  around: DirectionAround = {}
): SortableList {
  const entries = new Set<Entry>()
  const drag = signal<Drag | undefined>(undefined)
  const message = signal("")
  const dragging = computed(() => drag.get() !== undefined)
  const orientation = computed(() => props.get().orientation ?? "vertical")
  const disabled = computed(() => Boolean(props.get().disabled))
  // What the items say, read from the page: counted up as their text changes.
  const written = signal(0)
  const reread = () => written.set(written.peek() + 1)
  let list: HTMLElement | undefined

  /** The items in the page now, in its order. */
  function inOrder(): Entry[] {
    return [...entries]
      .filter((each) => each.element?.isConnected && (!list || list.contains(each.element)))
      .sort(before)
  }

  const movable = (entry: Entry) => !disabled.peek() && !entry.options().disabled

  function labelOf(entry: Entry): string {
    const given = entry.options().label
    if (given) return given
    const element = entry.element
    if (!element) return ""
    return element.getAttribute("aria-label") || textWithout(element, entry.handle)
  }

  function say(type: SortableListMessage["type"], current: Drag, to: number) {
    const told: SortableListMessage = {
      type,
      value: current.entry.options().value,
      label: labelOf(current.entry),
      from: current.from,
      to,
      total: current.order.length,
      source: current.source,
    }
    const words = props.peek().message?.(told) || english(told)
    // The same words again carry a mark that draws nothing, so they are said again.
    message.set(message.peek() === words ? `${words}${JOINER}` : words)
  }

  // ---------------------------------------------------------------- where things lie

  const vertical = () => orientation.peek() === "vertical"
  /** Whether the items run right to left: side by side, in a page read that way. */
  const rightToLeft = () =>
    !vertical() && list !== undefined && directionOf(list, around.direction) === "rtl"

  /** A box along the way the items run, in reading order: its start and its length. */
  function along(box: Box, rtl: boolean): { start: number; size: number } {
    if (vertical()) return { start: box.top, size: box.height }
    // Right to left, the start is the right edge: read as a distance that grows leftwards.
    return rtl
      ? { start: -(box.left + box.width), size: box.width }
      : { start: box.left, size: box.width }
  }

  /** A distance along the way, in reading order, as `x` and `y`. */
  function physical(by: number, rtl: boolean): { x: number; y: number } {
    if (vertical()) return { x: 0, y: by }
    return { x: rtl ? -by : by, y: 0 }
  }

  /** Where the list's own box begins in the viewport, its scroll taken back. */
  function origin(): { x: number; y: number } {
    if (!list) return { x: 0, y: 0 }
    const box = list.getBoundingClientRect()
    return { x: box.left - list.scrollLeft, y: box.top - list.scrollTop }
  }

  function measure(order: readonly Entry[]): Box[] {
    const from = origin()
    return order.map((each) => {
      const box = each.element!.getBoundingClientRect()
      return {
        left: box.left - from.x,
        top: box.top - from.y,
        width: box.width,
        height: box.height,
      }
    })
  }

  /** How far the item at `index` makes room for the dragged one, along the way. */
  function room(current: Drag, index: number): number {
    const { from, to, boxes, rtl } = current
    const moving = from < to ? index > from && index <= to : index < from && index >= to
    if (!moving) return 0
    const dragged = along(boxes[from]!, rtl).size
    const here = along(boxes[index]!, rtl)
    const end = (at: number) => {
      const box = along(boxes[at]!, rtl)
      return box.start + box.size
    }
    // The gap beside it, read as dnd-kit reads it: towards the dragged item where there is one.
    const previous = boxes[index - 1] ? end(index - 1) : undefined
    const next = boxes[index + 1] ? along(boxes[index + 1]!, rtl).start : undefined
    const gap =
      from < index
        ? previous !== undefined
          ? here.start - previous
          : next !== undefined
            ? next - (here.start + here.size)
            : 0
        : next !== undefined
          ? next - (here.start + here.size)
          : previous !== undefined
            ? here.start - previous
            : 0
    return from < index ? -(dragged + gap) : dragged + gap
  }

  /** How far the dragged item is from where it lies at its new place, along the way. */
  function reach(current: Drag): number {
    const { from, to, boxes, rtl } = current
    if (from === to) return 0
    const start = along(boxes[from]!, rtl)
    const there = along(boxes[to]!, rtl)
    return from < to
      ? there.start + there.size - (start.start + start.size)
      : there.start - start.start
  }

  const OFFSET_X = "--sortable-list-item-offset-x"
  const OFFSET_Y = "--sortable-list-item-offset-y"

  function place(element: HTMLElement | undefined, x: number, y: number) {
    if (!element) return
    if (x === 0 && y === 0) {
      clearGeometry(element, OFFSET_X)
      clearGeometry(element, OFFSET_Y)
      return
    }
    // A whole pixel's thousandth: what a browser measures has noise past it.
    setGeometry(element, OFFSET_X, `${Math.round(x * 1000) / 1000}px`)
    setGeometry(element, OFFSET_Y, `${Math.round(y * 1000) / 1000}px`)
  }

  /** Writes how far each item is from where it lies; `moved` is how far a pointer took it. */
  function write(current: Drag, moved?: { x: number; y: number }) {
    current.order.forEach((each, index) => {
      if (index === current.from) {
        const offset = moved ?? physical(reach(current), current.rtl)
        place(each.element, offset.x, offset.y)
      } else {
        const offset = physical(room(current, index), current.rtl)
        place(each.element, offset.x, offset.y)
      }
    })
  }

  function clear(order: readonly Entry[]) {
    for (const each of order) place(each.element, 0, 0)
  }

  // ---------------------------------------------------------------- after a drop

  // A drop the caller was told of: what is drawn stays until the page holds the new order.
  let settling: (() => void) | undefined

  /**
   * Keeps each item where it is drawn until the caller has put the page in the new order, and
   * no longer than a task (a caller answers in its framework's time, never later than that); then
   * puts focus back on what had it, where moving its element took focus away.
   */
  function settle(current: Drag, focused: HTMLElement | undefined) {
    settling?.()
    const was = current.order.map((each) => each.element)
    const page = current.element.ownerDocument
    let drawn = false
    const draw = () => {
      if (drawn) return
      drawn = true
      clear(current.order)
    }
    const changed = () => {
      const now = inOrder().map((each) => each.element)
      return now.length !== was.length || now.some((each, at) => each !== was[at])
    }
    const refocus = () => {
      const active = page.activeElement
      if (focused?.isConnected && active !== focused && (!active || active === page.body)) {
        focused.focus({ preventScroll: true })
      }
    }
    // A caller who moved the elements as it was told: they are in their new place already.
    if (changed()) {
      draw()
      return refocus()
    }
    const observer = new MutationObserver(() => {
      if (!changed()) return
      draw()
      refocus()
      stop()
    })
    // Drawn where they lie by then: a caller that has not answered has refused, or answers late,
    // and focus is still put back when it does.
    const timer = setTimeout(() => {
      draw()
      if (!focused) stop()
    })
    // Focus a person moves elsewhere meanwhile is theirs.
    const moved = (event: Event) => {
      if (event.target !== focused) stop()
    }
    function stop() {
      observer.disconnect()
      clearTimeout(timer)
      page.removeEventListener("focusin", moved)
      draw()
      if (settling === stop) settling = undefined
    }
    settling = stop
    observer.observe(list ?? page.body, { childList: true, subtree: true })
    if (focused) page.addEventListener("focusin", moved)
  }

  // ---------------------------------------------------------------- picking up and dropping

  function pickUp(
    entry: Entry,
    element: HTMLElement,
    source: ChangeSource,
    pointer: boolean
  ): Drag | undefined {
    if (drag.peek() || !movable(entry)) return undefined
    settling?.()
    const order = inOrder()
    const from = order.indexOf(entry)
    if (from < 0) return undefined
    const current: Drag = {
      entry,
      order,
      boxes: measure(order),
      from,
      to: from,
      pointer,
      source,
      element,
      rtl: rightToLeft(),
    }
    drag.set(current)
    say("pick-up", current, from)
    return current
  }

  function moveTo(to: number, moved?: { x: number; y: number }) {
    const current = drag.peek()
    if (!current) return
    const next = Math.min(current.order.length - 1, Math.max(0, to))
    if (next === current.to) {
      if (moved) write(current, moved)
      return
    }
    const now = { ...current, to: next }
    drag.set(now)
    write(now, moved)
    say("move", now, next)
  }

  function drop(event: Event | undefined, reason: SortableListMoveReason) {
    const current = drag.peek()
    if (!current) return
    stopPointer()
    const { entry, from, to } = current
    const page = current.element.ownerDocument
    const active = page.activeElement
    // What had focus in the item: a framework that moves the element takes it away.
    const focused =
      active instanceof HTMLElement && entry.element?.contains(active) ? active : undefined
    let refused = false
    if (from !== to) {
      const by = details(reason, event)
      props.peek().onMove?.({ value: entry.options().value, from, to }, by)
      refused = by.canceled
    }
    drag.set(undefined)
    if (refused) {
      clear(current.order)
      say("cancel", current, from)
      return
    }
    say("drop", current, to)
    if (from === to) clear(current.order)
    else settle(current, focused)
  }

  function cancel() {
    const current = drag.peek()
    if (!current) return
    stopPointer()
    drag.set(undefined)
    clear(current.order)
    say("cancel", current, current.from)
  }

  // ---------------------------------------------------------------- the keys

  function keyDown(entry: Entry, event: KeyboardEvent) {
    const current = drag.peek()
    if (current && (current.entry !== entry || current.pointer)) return
    const element = event.currentTarget as HTMLElement
    const modified = event.altKey || event.ctrlKey || event.metaKey
    const pressing = event.key === " " || event.key === "Enter"
    if (!current) {
      // A key held down repeats: it picks up once.
      if (!pressing || modified || event.repeat || event.defaultPrevented) return
      if (!pickUp(entry, element, details("keyboard", event).source, false)) return
      event.preventDefault()
      return
    }
    if (event.key === "Tab") return cancel()
    if (event.key === "Escape") {
      // Not a dialog's around it to close: the drag's own.
      event.preventDefault()
      return cancel()
    }
    if (pressing) {
      event.preventDefault()
      if (!event.repeat) drop(event, "keyboard")
      return
    }
    const step = stepOf(event, current.rtl)
    if (step === undefined) {
      // The page under it does not scroll by the keys an item is moved with.
      if (/^(Arrow|Page|Home$|End$)/.test(event.key)) event.preventDefault()
      return
    }
    event.preventDefault()
    if (modified) return
    const last = current.order.length - 1
    moveTo(step === "first" ? 0 : step === "last" ? last : current.to + step)
  }

  function stepOf(event: KeyboardEvent, rtl: boolean): 1 | -1 | "first" | "last" | undefined {
    if (event.key === "Home") return "first"
    if (event.key === "End") return "last"
    if (vertical()) {
      if (event.key === "ArrowDown") return 1
      if (event.key === "ArrowUp") return -1
      return undefined
    }
    const back = rtl ? 1 : -1
    if (event.key === "ArrowRight") return -back as 1 | -1
    if (event.key === "ArrowLeft") return back as 1 | -1
    return undefined
  }

  /** Focus left what the keys picked the item up from: it goes back. */
  function blurred(entry: Entry, event: FocusEvent) {
    const current = drag.peek()
    if (!current || current.pointer || current.entry !== entry) return
    if (event.target !== current.element) return
    cancel()
  }

  // ---------------------------------------------------------------- the pointer

  let press:
    | {
        entry: Entry
        element: HTMLElement
        id: number
        x: number
        y: number
        /** Where the press was in the list's own box. */
        from: { x: number; y: number }
        last: { x: number; y: number }
        held: boolean
        page: Document
      }
    | undefined
  // A drag has just ended: the click the browser makes of it is not a press.
  let dragged = false

  function pressed(entry: Entry, element: HTMLElement, event: PointerEvent) {
    dragged = false
    if (event.button !== 0 || press || drag.peek() || !movable(entry)) return
    const where = origin()
    press = {
      entry,
      element,
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: { x: event.clientX - where.x, y: event.clientY - where.y },
      last: { x: event.clientX, y: event.clientY },
      held: false,
      page: element.ownerDocument,
    }
    listen(press.page, true)
  }

  /** How far the pointer has taken the item, in the list's own box: a scroll under it counts. */
  function followed(): { x: number; y: number } {
    const where = origin()
    return {
      x: press!.last.x - where.x - press!.from.x,
      y: press!.last.y - where.y - press!.from.y,
    }
  }

  /** The place the dragged item's middle is over, among the others. */
  function over(current: Drag, moved: { x: number; y: number }): number {
    const box = current.boxes[current.from]!
    const shifted = along({ ...box, left: box.left + moved.x, top: box.top + moved.y }, current.rtl)
    const middle = shifted.start + shifted.size / 2
    let index = 0
    current.boxes.forEach((each, at) => {
      if (at === current.from) return
      const other = along(each, current.rtl)
      if (other.start + other.size / 2 < middle) index++
    })
    return index
  }

  function follow() {
    const current = drag.peek()
    if (!press?.held || !current) return
    const moved = followed()
    moveTo(over(current, moved), moved)
  }

  function onMove(event: PointerEvent) {
    if (!press || event.pointerId !== press.id) return
    press.last = { x: event.clientX, y: event.clientY }
    if (!press.held) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < SORTABLE_LIST_SLOP) return
      const current = pickUp(press.entry, press.element, details("drag", event).source, true)
      if (!current) return stopPointer()
      press.held = true
      press.page.getSelection()?.removeAllRanges()
      try {
        press.element.setPointerCapture(event.pointerId)
      } catch {
        // A pointer the browser no longer has: the drag goes on while its moves reach.
      }
    }
    follow()
  }

  function onUp(event: PointerEvent) {
    if (!press || event.pointerId !== press.id) return
    if (!press.held) return stopPointer()
    swallowNextClick()
    drop(event, "drag")
  }

  function onCancel() {
    if (press?.held) {
      swallowNextClick()
      cancel()
    }
    stopPointer()
  }

  /**
   * The click the browser makes of a drag comes before any task: one that does not come (let go
   * off the item) leaves no press to swallow.
   */
  function swallowNextClick() {
    dragged = true
    setTimeout(() => (dragged = false))
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== "Escape" || !press?.held) return
    // Before a dialog around it hears Escape: the drag's own.
    event.preventDefault()
    event.stopPropagation()
    onCancel()
  }

  const refuse = (event: Event) => event.preventDefault()
  const hidden = () => {
    if (press?.page.visibilityState === "hidden") onCancel()
  }

  // Heard on the page from the press on: a pointer pressed near an item's edge is off the item
  // before the drag has taken hold.
  function listen(page: Document, on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener"
    page[change]("pointermove", onMove as EventListener)
    page[change]("pointerup", onUp as EventListener)
    page[change]("pointercancel", onCancel)
    page[change]("keydown", onKey as EventListener, true)
    // A press that drags selects nothing, and a picture or a link in the item is dragged with
    // it, not out of the page the browser's way.
    page[change]("selectstart", refuse)
    page[change]("dragstart", refuse)
    // What scrolls under the pointer takes the item with it: where it is over is read again.
    page[change]("scroll", follow, true)
    page[change]("visibilitychange", hidden)
  }

  function stopPointer() {
    if (!press) return
    const { page } = press
    press = undefined
    listen(page, false)
  }

  // ---------------------------------------------------------------- parts

  const handleOnly = () => Boolean(props.peek().handle)

  /** Lets go of a drag under way, and of a drop the page has not drawn yet. */
  function leave() {
    if (press) onCancel()
    cancel()
    settling?.()
  }

  return {
    dragging,
    message,
    mount: () => leave,
    list: {
      props: computed(() => ({
        role: "list",
        "data-orientation": orientation.get(),
        "data-dragging": flag(drag.get()),
        "data-disabled": flag(disabled.get()),
      })),
      attach(element) {
        list = element
        // An item renamed in the page renames its handle.
        const renamed = new MutationObserver(reread)
        if (handleOnly())
          renamed.observe(element, { subtree: true, childList: true, characterData: true })
        return () => {
          renamed.disconnect()
          if (list !== element) return
          leave()
          list = undefined
        }
      },
    },
    status: {
      props: computed(() => ({ role: "status", "aria-live": "polite", "aria-atomic": "true" })),
      attach: () => NOTHING,
    },
    item(options) {
      const entry: Entry = { options, element: undefined, handle: undefined }
      const named = computed(() => {
        written.get()
        const item = labelOf(entry)
        return (props.get().labels?.handle?.(item) ?? `Move ${item}`).trim()
      })
      /** What says the keys: the item's element, or its handle's, whichever takes them. */
      const described = (takes: boolean, off: boolean) =>
        takes && !off ? (props.get().instructions ?? KEYS) || undefined : undefined
      const state = computed(() => {
        const current = drag.get()
        const off = disabled.get() || Boolean(options().disabled)
        const held = current?.entry === entry
        const target =
          current !== undefined &&
          current.to !== current.from &&
          current.order[current.to] === entry
        return {
          "data-orientation": orientation.get(),
          "data-dragging": flag(held),
          "data-drop-target": flag(target),
          "data-disabled": flag(off),
          off,
        }
      })
      const handle: Part = {
        props: computed(() => {
          const { off, ...shown } = state.get()
          const { "data-drop-target": _target, ...own } = shown
          return {
            type: "button",
            disabled: flag(off),
            ...defaultLabel(named.get()),
            "aria-description": described(Boolean(props.get().handle), off),
            ...own,
            onKeyDown(event: KeyboardEvent) {
              keyDown(entry, event)
            },
            onBlur(event: FocusEvent) {
              blurred(entry, event)
            },
            onPointerDown(event: PointerEvent) {
              if (handleOnly()) pressed(entry, event.currentTarget as HTMLElement, event)
            },
          }
        }),
        attach(element) {
          entry.handle = element
          reread()
          return () => {
            if (entry.handle === element) entry.handle = undefined
          }
        },
      }
      return {
        handle,
        props: computed(() => {
          const { off, ...shown } = state.get()
          const whole = !props.get().handle
          return {
            role: "listitem",
            // The whole item is what is dragged: it is a stop for Tab, which Space picks up.
            tabindex: whole && !off ? "0" : undefined,
            "aria-description": described(whole, off),
            ...shown,
            onKeyDown(event: KeyboardEvent) {
              // Its own keys only; a handle's are its handle's. A key sent to an item whose
              // handle drags it still picks it up: nothing a person does reaches it there.
              if (event.target === event.currentTarget) keyDown(entry, event)
            },
            onBlur(event: FocusEvent) {
              blurred(entry, event)
            },
            onPointerDown(event: PointerEvent) {
              if (handleOnly()) return
              const element = event.currentTarget as HTMLElement
              // A press on one of the item's own controls is that control's; its handle drags.
              const control = (event.target as Element | null)?.closest(CONTROLS)
              if (
                control &&
                control !== element &&
                element.contains(control) &&
                control !== entry.handle
              )
                return
              pressed(entry, element, event)
            },
          }
        }),
        attach(element) {
          entry.element = element
          entries.add(entry)
          if (entry.handle) reread()
          // Before anything inside hears it, a framework's own listeners included.
          const swallow = (event: Event) => {
            if (!dragged) return
            dragged = false
            event.stopPropagation()
            event.preventDefault()
          }
          element.addEventListener("click", swallow, true)
          return () => {
            element.removeEventListener("click", swallow, true)
            if (entry.element !== element) return
            // An item that leaves the page while one is dragged leaves what was measured wrong.
            if (drag.peek()?.order.includes(entry)) {
              if (press) onCancel()
              else cancel()
            }
            entries.delete(entry)
            entry.element = undefined
          }
        },
      }
    },
  }
}
