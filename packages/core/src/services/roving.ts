import { directionOf } from "../direction.ts"
import type { Direction } from "../direction.ts"
import { signal } from "../reactivity.ts"
import type { ReadonlySignal } from "../reactivity.ts"

/** The way a row of things is laid out, and so which arrow keys move along it. */
export type Orientation = "horizontal" | "vertical"

export interface Roving {
  /** Adds an element to the set the arrows move between. Returns the removal. */
  register(element: HTMLElement): () => void
  /** The elements that can take focus, in document order. */
  enabled(): HTMLElement[]
  /**
   * Moves focus for an arrow key, Home or End, and says where it went; `undefined` when the key
   * is not one of them or focus is not on one of the set.
   */
  move(
    event: KeyboardEvent,
    options: {
      orientation: Orientation | "both"
      loop?: boolean | undefined
      /** What a direction provider states; the element's own direction without one. */
      direction?: ReadonlySignal<Direction> | undefined
    }
  ): HTMLElement | undefined
}

export type Step = 1 | -1 | "first" | "last"

/**
 * Where a step lands in a list of `length` rows, from the row at `index` (`-1` for none). Past
 * an end it wraps when `loop` is set and stays on the end otherwise.
 */
export function stepTo(length: number, index: number, step: Step, loop: boolean): number {
  if (step === "first") return 0
  if (step === "last") return length - 1
  if (loop) return (index + step + length) % length
  return Math.min(length - 1, Math.max(0, index + step))
}

/** Sorts elements in the page's order. */
function inPageOrder(a: Element, b: Element): number {
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

/**
 * Whether an element of a set can take focus: it is in the page and not disabled. A disabled
 * toolbar control that keeps focus (`aria-disabled` with `data-focusable`) still can.
 */
function takesFocus(element: HTMLElement): boolean {
  return (
    element.isConnected &&
    !element.hasAttribute("disabled") &&
    (element.getAttribute("aria-disabled") !== "true" || element.hasAttribute("data-focusable"))
  )
}

/**
 * Arrow-key navigation over a set of elements: a tab list, a radio group, an accordion's
 * triggers. The set is the elements that registered, not a selector, so the same component
 * nested inside itself keeps its own; their order is the page's, read when a key needs it.
 * Left and right follow the reading direction: the provider's, or where the element is.
 */
export function createRoving(): Roving {
  const set = new Set<HTMLElement>()

  function enabled() {
    return [...set].filter(takesFocus).sort(inPageOrder)
  }

  return {
    register(element) {
      set.add(element)
      return () => void set.delete(element)
    },
    enabled,
    move(event, { orientation, loop = true, direction }) {
      const current = event.currentTarget as HTMLElement
      const target = set.has(event.target as HTMLElement)
        ? (event.target as HTMLElement)
        : [...set].find((each) => each.contains(event.target as Node))
      // A key from the same component nested inside one of these is not ours.
      if (!target || (current !== target && !current.contains(target))) return undefined
      const vertical = orientation !== "horizontal"
      const horizontal = orientation !== "vertical"
      const rtl = directionOf(target, direction) === "rtl"
      let step: Step | undefined
      if (event.key === "Home") step = "first"
      else if (event.key === "End") step = "last"
      else if (vertical && event.key === "ArrowDown") step = 1
      else if (vertical && event.key === "ArrowUp") step = -1
      else if (horizontal && event.key === "ArrowRight") step = rtl ? -1 : 1
      else if (horizontal && event.key === "ArrowLeft") step = rtl ? 1 : -1
      if (step === undefined) return undefined

      const list = enabled()
      if (list.length === 0) return undefined
      event.preventDefault()
      const element = list[stepTo(list.length, list.indexOf(target), step, loop)]!
      element.focus()
      return element
    },
  }
}

/** An element of a `TabStop`, known from when the part that draws it is made. */
export interface TabStopItem {
  /** Its `tabindex`: `"0"` while Tab stops on it. Followed by the computed that reads it. */
  tabindex(): "0" | "-1"
  /** Adds its element, once it is in the page. Returns the removal. */
  join(element: HTMLElement): () => void
}

/** A set of elements that is one stop for Tab: the arrows move inside it. */
export interface TabStop {
  readonly roving: Roving
  /**
   * An element of the set, made with the part that draws it, before its element is known: until
   * one of the set is in a page (on a server, and as a page hydrates), the stop is the first
   * item made that can take focus, so what a server writes is the page at rest. `disabled` says
   * when it cannot take focus; it is read where a `tabindex` is asked, so what it reads is
   * followed.
   */
  item(disabled?: () => boolean): TabStopItem
  /** Adds an element that was made with no `item`. Returns the removal. */
  join(element: HTMLElement): () => void
  /**
   * An element's `tabindex`: the set is one stop for Tab. The element focus was last on; before
   * there is one, or once it has left the page, the first that can take focus, in the page's
   * order once one of the set is in it, and before that in the order the items were made. An
   * element the set does not have yet (`undefined`) is no stop while the set knows another, and
   * is one while it knows none: a set made with no `item` cannot say on a server which is first.
   */
  tabindex(element: HTMLElement | undefined): "0" | "-1"
  /** For an element of the set as it takes focus: it is the stop from then on. */
  focused(element: HTMLElement): void
}

/** An element of the set as it knows it: an item, or an element that joined with none. */
interface Entry {
  element: HTMLElement | undefined
  /** Whether it can take focus. */
  takes(): boolean
}

/**
 * Keeps a set of elements one stop for Tab: the one focus was last on, or the first that can
 * take focus.
 */
export function createTabStop(): TabStop {
  const roving = createRoving()
  const active = signal<HTMLElement | undefined>(undefined)
  // The items as they were made, until their element leaves the page: the order a server knows.
  // A framework that makes a part twice (React's StrictMode) makes the second just after the one
  // it keeps, and the same, so it is never the first that can take focus before its twin.
  const made: Entry[] = []
  // The elements of the set, each with what it joined as.
  const placed = new Map<HTMLElement, Entry>()
  // Bumped once elements have joined or left: which one comes first is read from the page again.
  const structure = signal(0)
  let queued = false
  const changed = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      structure.set(structure.peek() + 1)
    })
  }
  // The entry that is the stop while focus has not been on one. Asked by each element as it is
  // drawn, not kept: on a server an element is drawn before the items after it are made.
  const first = () => {
    structure.get()
    const inPage = [...placed.keys()]
      .filter((element) => element.isConnected)
      .sort(inPageOrder)
      .map((element) => placed.get(element)!)
    return (inPage.length > 0 ? inPage : made).find((entry) => entry.takes())
  }
  // An element's `tabindex`, and the entry it is in the set as (none while it is not in it).
  const answer = (element: HTMLElement | undefined, entry: Entry | undefined) => {
    const on = active.get()
    if (on !== undefined) return on === element ? "0" : "-1"
    const stop = first()
    if (entry) return stop === entry ? "0" : "-1"
    // Not in the set: a stop only while the set knows none of its elements.
    return placed.size > 0 || made.length > 0 ? "-1" : "0"
  }
  const enter = (element: HTMLElement, entry: Entry) => {
    entry.element = element
    placed.set(element, entry)
    const leave = roving.register(element)
    changed()
    return () => {
      leave()
      placed.delete(element)
      entry.element = undefined
      const at = made.indexOf(entry)
      if (at !== -1) made.splice(at, 1)
      if (active.peek() === element) active.set(undefined)
      changed()
    }
  }
  return {
    roving,
    item(disabled = () => false) {
      const entry: Entry = { element: undefined, takes: () => !disabled() }
      made.push(entry)
      return {
        tabindex: () => answer(entry.element, entry),
        join: (element) => enter(element, entry),
      }
    },
    join: (element) => enter(element, { element, takes: () => takesFocus(element) }),
    tabindex: (element) => answer(element, element && placed.get(element)),
    focused: (element) => active.set(element),
  }
}
