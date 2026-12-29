import { batch, effect, signal, untracked } from "../reactivity.ts"
import type { ReadonlySignal, Signal } from "../reactivity.ts"
import { stepTo } from "./roving.ts"
import type { Step } from "./roving.ts"
import type { ListPlaces } from "./list-places.ts"
import { drawnScale } from "./scale.ts"
import { createTypeahead, printable, textOf } from "./typeahead.ts"

export interface ListRowOptions {
  disabled?: boolean | undefined
  /** What typing matches; the row's text when left out. */
  label?: string | undefined
  /** Not shown (filtered out): the keys pass it over as if it were not there. */
  hidden?: boolean | undefined
  /**
   * Its place among all the rows, when only some are in the page (`collection`). Followed while
   * the row is in the page: a row its caller's filter keeps and moves answers to its new place.
   */
  index?: number | undefined
}

/**
 * Every row of a list of which only some are in the page: a virtualizer draws the ones in view.
 * The keys then move by place, and ask for a row that is not drawn to be brought into the page.
 */
export interface ListCollection {
  /** How many rows there are, drawn or not. */
  count: number
  /** A row's name by its place: what typing matches. Without it, typing finds nothing. */
  label?: ((index: number) => string) | undefined
  disabled?: ((index: number) => boolean) | undefined
  /** The place of a value, or -1: where a list opens on what is chosen. */
  indexOf?: ((value: unknown) => number) | undefined
  /** Brings a row into the page: the virtualizer's own scroll. */
  scrollToIndex(index: number): void
}

/** One row of a list: an option, a menu's item. */
export interface ListRow {
  /** Whether the pointer or the keyboard is on it. */
  readonly active: ReadonlySignal<boolean>
  /** Its element, while it is in the page. */
  element(): HTMLElement | undefined
  disabled(): boolean
  /** Its name, read from the page as it is now. */
  label(): string
  /** For the row's `attach`. */
  attach(element: HTMLElement): () => void
}

export interface List {
  readonly highlighted: ReadonlySignal<ListRow | undefined>
  /**
   * A row, made before its element is known. `name` reads the row's name from its element when
   * no `label` is given (the element's text without it).
   */
  row(options?: () => ListRowOptions, name?: (element: HTMLElement) => string): ListRow
  /** The row an element is, if it is one of this list's. */
  rowOf(element: Element | null | undefined): ListRow | undefined
  /** For the `attach` of the element the rows are inside. */
  attach(element: HTMLElement): () => void
  /** The rows that can be highlighted, in the page's order, read now. */
  rows(): ListRow[]
  /**
   * Puts the highlight on a row, or on none. With `focus`, focus goes with it: to the row, or to
   * the list itself for none.
   */
  highlight(row: ListRow | undefined, focus?: boolean): void
  /**
   * Shows the highlight a caller holds, with focus: as `highlight`, but a list keeping to its
   * first row (`first`) goes on doing so, since the caller was only asked and answers later.
   */
  show(row: ListRow | undefined): void
  /** Moves the highlight and focus a step from where it is. */
  move(step: Step): void
  /**
   * Puts the highlight and focus on the first row, as a list that highlights its first row by
   * itself does. With a collection it keeps to the first place, whichever row the caller puts
   * there, until a key, the pointer or a reset moves it (`ListPlaces.first`).
   */
  first(): void
  /** With a collection: it was given again; a highlight kept to the first goes to its first. */
  given(): void
  /**
   * With a collection: the highlight goes to the row at `index`, which is brought into the
   * page if it is not there, and takes focus once it is.
   */
  goto(index: number): void
  /**
   * Whether a name is being typed: Space is then part of the name ("New file"), not a press
   * of the highlighted row.
   */
  typing(): boolean
  /** With a collection: what a row at `index` says of its place, for assistive technology. */
  place(index: number | undefined): Record<string, string | undefined>
  /** The collection, while there is one. */
  collection(): ListCollection | undefined
  /**
   * With a collection: whether the list is holding focus for a row that is being brought into
   * the page. Focus on the list is then its own doing, not someone arriving.
   */
  holding(): boolean
  /**
   * The keys a list answers: the arrows along it, Home, End, and letters that name a row. Says
   * whether the key was one of them.
   */
  key(event: KeyboardEvent): boolean
}

interface Entry extends ListRow {
  hidden(): boolean
  readonly active: Signal<boolean>
}

// Whether the pointer has moved since a row last answered for it. A browser sends a pointer
// move of its own to whatever comes to lie under a pointer that is at rest (a list that opens
// there, a list that scrolls under it): that is not the person moving. But a pointer that did
// move, to where a row then arrives, is owed that row: so a move is kept until a row hears one.
const tracked = new WeakSet<Document>()
let last: readonly number[] | undefined
let owed = false
let asked: Event | undefined
let answer = false

// On the screen and in the page, both: one engine's driver leaves the screen's at zero for
// every move, and a page that is itself moved keeps the page's the same.
function place(event: PointerEvent): readonly number[] {
  return [event.screenX, event.screenY, event.clientX, event.clientY]
}

function track(page: Document) {
  if (tracked.has(page)) return
  tracked.add(page)
  // Before any row hears it: a row asks whether this move went anywhere.
  page.addEventListener(
    "pointermove",
    (event) => {
      const at = place(event)
      if (!last || at.some((value, index) => value !== last![index])) owed = true
      last = at
    },
    true
  )
  // A press or a key begins again: what opens for it opens under a pointer at rest.
  page.addEventListener(
    "pointerdown",
    (event) => {
      last = place(event)
      owed = false
    },
    true
  )
  page.addEventListener("keydown", () => void (owed = false), true)
}

/**
 * Whether a pointer move over a row is the pointer moving: it has gone somewhere since a row
 * last answered, or since the last press or key. Asked first by a row, before anything that
 * would let the move pass: the asking is what settles it.
 */
export function pointerMoved(event: PointerEvent): boolean {
  if (event !== asked) {
    asked = event
    answer = owed
    owed = false
  }
  return answer
}

/**
 * How far a row's top and its bottom lie past the top and the bottom of what its box shows
 * (inside its border), in the box's own pixels, which its scroll counts in: below 0 above an
 * edge, above 0 below it. A box can be drawn smaller than it is laid out (a popup that comes in
 * scaled from 95%), so what the screen measures is divided by the scale it is drawn at.
 */
function past(box: HTMLElement, row: HTMLElement): [top: number, bottom: number, scale: number] {
  const around = box.getBoundingClientRect()
  const at = row.getBoundingClientRect()
  const { down } = drawnScale(box, around)
  const top = (at.top - around.top) / down - box.clientTop
  return [top, top + at.height / down - box.clientHeight, down]
}

/**
 * Scrolls a box by as little as shows the whole row: a row above comes to the top, one below to
 * the bottom.
 */
function showIn(box: HTMLElement, row: HTMLElement) {
  const [top, bottom, scale] = past(box, row)
  if (top >= 0 && bottom <= 0) return
  const edge = top < 0 ? 0 : 1
  box.scrollTop += edge ? bottom : top
  // The scale is read from a whole-pixel height, so a row far away is reached a few pixels out:
  // measured again where it now is, what is left is put right, unless it is under the half
  // pixel a scroll rounds away.
  if (scale === 1) return
  const rest = past(box, row)[edge]
  if (Math.abs(rest) > 0.5) box.scrollTop += rest
}

/**
 * Moving through a list of rows with the pointer and the keyboard: a select's options, a menu's
 * items. The rows are read from the page, in its order, when a key needs them: nothing is
 * registered in an order a framework chooses, and nothing re-renders for a row to be known.
 * Rows that are disabled are passed over.
 *
 * Focus is real: the highlighted row has it. A screen reader on a phone does not follow
 * `aria-activedescendant`, and one on a desktop stops echoing what is typed once it is set.
 */
export function createList(config: {
  /** What matches a row's element inside the list (`[role="option"]`). */
  selector: string
  /** Whether a step past an end goes round to the other. Read at each step. */
  loop?: (() => boolean) | undefined
  /**
   * Focus stays where it is (a combobox's input) and the highlight alone moves; the element
   * that has focus names the highlighted row with `aria-activedescendant`.
   */
  virtual?: boolean | undefined
  /**
   * Moving by place, for a list of which only some rows are in the page (`byPlace` from
   * `list-places.ts`). Given, not built in: a list that is never virtualized does not carry it.
   */
  places?: ListPlaces | undefined
}): List {
  const entries = new WeakMap<Element, Entry>()
  const highlighted = signal<ListRow | undefined>(undefined)
  const typeahead = createTypeahead()
  let list: HTMLElement | undefined
  // From when a list is made, so where the pointer was before it opened is known.
  if (typeof document !== "undefined") track(document)
  const places = config.places

  function rows(): Entry[] {
    if (!list) return []
    const found: Entry[] = []
    for (const each of list.querySelectorAll(config.selector)) {
      // Only its own: a list inside one of its rows keeps the rows that are its.
      const entry = entries.get(each)
      if (entry && !entry.disabled() && !entry.hidden()) found.push(entry)
    }
    return found
  }

  function highlight(row: ListRow | undefined, focus = false, held = false) {
    const before = highlighted.peek() as Entry | undefined
    const after = row as Entry | undefined
    if (after) places?.highlighted(after, held)
    if (before !== after) {
      batch(() => {
        before?.active.set(false)
        after?.active.set(true)
        highlighted.set(after)
      })
    }
    if (!focus) return
    const element = after ? after.element() : list
    if (!config.virtual) element?.focus({ preventScroll: true })
    // Not while the virtualizer brings in the row the keys asked for: a held row shown meanwhile
    // would scroll the list back.
    if (after && element && !(held && places?.holding())) reveal(element)
  }

  /**
   * Brings a row into view inside the list's own scroll, and only there. The page is never
   * scrolled for it: `scrollIntoView` scrolls every ancestor, and a list that has just opened
   * is not placed yet, so it took the page to wherever the list stood before its place was known.
   */
  function reveal(row: HTMLElement) {
    for (let box = row.parentElement; box; box = box.parentElement) {
      if (box.scrollHeight > box.clientHeight) {
        const overflow = getComputedStyle(box).overflowY
        if (overflow === "auto" || overflow === "scroll") return showIn(box, row)
      }
      // The list, or what places it: nothing further out is the list's to scroll.
      if (box === list?.parentElement) return
    }
  }

  function move(step: Step) {
    if (places?.move(step)) return
    const all = rows()
    if (all.length === 0) return
    const index = all.indexOf(highlighted.peek() as Entry)
    // With no row highlighted, a step back starts from the end.
    const to = index < 0 && step === -1 ? "last" : step
    highlight(all[stepTo(all.length, index, to, config.loop?.() ?? false)], true)
  }

  places?.host({
    highlight,
    highlighted: () => highlighted.peek(),
    element: () => list,
    virtual: Boolean(config.virtual),
    loop: () => config.loop?.() ?? false,
  })

  return {
    highlighted,
    rows,
    highlight,
    move,
    show: (row) => highlight(row, true, true),
    first() {
      if (!places?.first()) highlight(rows()[0], true)
    },
    given: () => places?.given(),
    goto: (index) => places?.goto(index),
    collection: () => places?.collection(),
    holding: () => places?.holding() ?? false,
    typing: () => typeahead.typing(),
    place: (index) => places?.place(index) ?? {},
    rowOf: (element) => (element ? entries.get(element) : undefined),
    attach(element) {
      list = element
      return () => {
        if (list !== element) return
        list = undefined
        highlight(undefined)
        typeahead.reset()
        places?.reset()
      }
    },
    row(options = () => ({}), name = textOf) {
      let own: HTMLElement | undefined
      const entry: Entry = {
        active: signal(false),
        element: () => own,
        disabled: () => Boolean(options().disabled),
        hidden: () => Boolean(options().hidden),
        label: () => options().label ?? (own ? name(own) : ""),
        attach(element) {
          own = element
          entries.set(element, entry)
          let index: number | undefined
          // Its place follows its `index` for as long as it is in the page: a caller who filters
          // keeps a row, as a framework keeps a keyed one, and gives it another place.
          const follow =
            places &&
            effect(() => {
              const next = places.collection() ? options().index : undefined
              if (next === index) return
              untracked(() => {
                places.detached(entry, index, false)
                index = next
                places.attached(entry, next)
              })
            })
          return () => {
            follow?.()
            if (own !== element) return
            own = undefined
            entries.delete(element)
            const had = highlighted.peek() === entry
            // A row that leaves takes its highlight with it.
            if (had) highlight(undefined)
            places?.detached(entry, index, had)
          }
        },
      }
      return entry
    },
    key(event) {
      let step: Step | undefined
      if (event.key === "ArrowDown") step = 1
      else if (event.key === "ArrowUp") step = -1
      else if (event.key === "Home") step = "first"
      else if (event.key === "End") step = "last"
      if (step !== undefined) {
        event.preventDefault()
        move(step)
        return true
      }
      // A space inside a name that is being typed is a letter of it.
      const spaced = event.key === " " && typeahead.typing(event.timeStamp)
      if (!printable(event) && !spaced) return false
      if (spaced) event.preventDefault()
      if (places?.type(event.key, typeahead, event.timeStamp)) return true
      const all = rows()
      const match = typeahead.match(
        event.key,
        all.map((row) => ({ label: row.label(), row })),
        all.indexOf(highlighted.peek() as Entry),
        event.timeStamp
      )
      if (match) highlight(match.row, true)
      return true
    },
  }
}
