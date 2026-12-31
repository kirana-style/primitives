import { computed, untracked } from "../reactivity.ts"
import type { ListCollection, ListRow } from "./list.ts"
import type { Step } from "./roving.ts"
import type { Typeahead } from "./typeahead.ts"

/** What moving by place needs of the list it is given to. */
export interface ListHost {
  /** Puts the highlight on a row, or on none; with `focus`, focus goes with it. */
  highlight(row: ListRow | undefined, focus?: boolean): void
  highlighted(): ListRow | undefined
  /** The list's own element, while it is in the page. */
  element(): HTMLElement | undefined
  /** Whether focus stays where it is and only the highlight moves. */
  readonly virtual: boolean
  loop(): boolean
}

/**
 * Moving through a list by place, for one of which only some rows are in the page. Given to a
 * list (`createList({ places })`) by the components that can be virtualized; a list that never
 * is (a menu) does not carry it.
 */
export interface ListPlaces {
  collection(): ListCollection | undefined
  /** Called once by the list it is given to. */
  host(list: ListHost): void
  /** Takes a step; says whether there was a collection to take it in. */
  move(step: Step): boolean
  /**
   * Finds a row by a typed key, pressed at `at`; says whether there was a collection to look in.
   */
  type(key: string, typeahead: Typeahead, at?: number): boolean
  goto(index: number): void
  /**
   * Goes to the first row that can be highlighted, and keeps to the first: until a key, the
   * pointer or `reset` moves it, the highlight is on the row at the first place, whichever row
   * the caller's filter puts there, not on the row that was first. Says whether there was a
   * collection.
   */
  first(): boolean
  /**
   * The collection was given again. Kept to the first, the highlight goes to this one's first
   * place if that is another (the one before had no rows, or its first rows are disabled now);
   * otherwise nothing is asked of the virtualizer.
   */
  given(): void
  holding(): boolean
  /**
   * What the row at `index` says of its place among them all, for a part's props: said again
   * when another collection is given, though the row stays where it is.
   */
  place(index: number | undefined): Record<string, string | undefined>
  /**
   * A row with a place is in the page. A row in the page that moves is told `detached` from
   * the place it had, with `had` false, then `attached` at its new one.
   */
  attached(row: ListRow, index: number | undefined): void
  /** A row has left the page or its place; `had` says it left the page with the highlight. */
  detached(row: ListRow, index: number | undefined, had: boolean): void
  /**
   * The highlight went to a row some other way: by the pointer, by a press. `held`: shown for a
   * caller who holds the highlight, who answers later; a list keeping to its first place goes on
   * doing so, and one on its way to a row that is not drawn yet goes on to it when the row shown
   * is the one it left: the caller has not answered.
   */
  highlighted(row: ListRow, held?: boolean): void
  reset(): void
}

/** Each box around an element, out to the page's own, and how far it is scrolled. */
function scrollsAround(element: HTMLElement | undefined): (readonly [Element, number])[] {
  const found: (readonly [Element, number])[] = []
  for (let box = element?.parentElement; box; box = box.parentElement) {
    found.push([box, box.scrollTop])
  }
  return found
}

/**
 * Moves a list by place instead of by element, for one of which only some rows are in the page:
 * given to `createList` as `places`. `collection` gives the whole collection, read where it is
 * tracked (`() => props.get().virtualized`), so a row's place is said again when another is
 * given; everything else reads it as it is when asked, and tracks nothing.
 */
export function byPlace(collection: () => ListCollection | undefined): ListPlaces {
  // Moving, typing and the rows that come and go read the collection as it is now: an effect
  // that asks the list for a step does not run again because another collection was given.
  const read = () => untracked(collection)
  // Which collection it is: a row's place follows it, and not each change of the props it is
  // read from.
  const followed = computed(collection)
  let list!: ListHost
  // The place the highlight is on or going to, and the rows in the page.
  let wanted = -1
  const drawn = new Map<number, ListRow>()
  // Whether the keys or the opening asked for that place and the list is still settling on it.
  // Once the row is in the page a virtualizer can still draw another window by itself (around
  // a list that shrank, or the window it kept from a list before): the row is then asked for
  // once more. Settled once it has been, once anything around the row has scrolled (a person's
  // scroll is never pulled back), or once the highlight has gone elsewhere.
  let asked = false
  // How far each box around the row was scrolled as it arrived, while it is settling.
  let scrolls: (readonly [Element, number])[] | undefined
  // Whether the highlight keeps to the first place (a combobox's `autoHighlight` as one types, a
  // command's first item): the caller gives its rows for what was typed after the text, and the
  // row that was first may stay, at another place.
  let leads = false
  // The row the highlight was on when the keys asked for one that is not drawn, until that one is.
  let left: ListRow | undefined

  /** Forgets the place, and that the list was settling on it. */
  function forget() {
    wanted = -1
    asked = false
    scrolls = undefined
    left = undefined
  }

  /** The row the list is going to is in the page: it takes the highlight and focus. */
  function arrive(row: ListRow) {
    left = undefined
    list.highlight(row, true)
    scrolls = asked ? scrollsAround(row.element()) : undefined
  }

  /** The place a step lands on among all the rows, past the disabled; -1 when there is none. */
  function after(all: ListCollection, step: Step): number {
    const { count } = all
    const forward = step === 1 || step === "first"
    let index =
      step === "first"
        ? 0
        : step === "last"
          ? count - 1
          : wanted < 0
            ? forward
              ? 0
              : count - 1
            : wanted + step
    for (let tried = 0; tried < count; tried++) {
      if (index < 0 || index >= count) {
        if (!list.loop() || step === "first" || step === "last") return -1
        index = (index + count) % count
      }
      if (!all.disabled?.(index)) return index
      index += forward ? 1 : -1
    }
    return -1
  }

  /** Goes to the first place there is; with none, the next collection's first is looked for. */
  function toFirst(all: ListCollection) {
    leads = true
    const to = after(all, "first")
    if (to < 0) forget()
    else go(to)
  }

  function go(index: number) {
    const all = read()
    if (!all || index < 0 || index >= all.count) return
    wanted = index
    asked = true
    scrolls = undefined
    const row = drawn.get(index)
    if (row) return arrive(row)
    // Not in the page: the list itself holds focus while the row is brought in, so the next
    // key is still heard; the row takes the highlight and focus as it is drawn.
    left = list.highlighted()
    list.highlight(undefined)
    if (!list.virtual) list.element()?.focus({ preventScroll: true })
    all.scrollToIndex(index)
  }

  /** A move by place, a key's or the opening's: the highlight no longer keeps to the first. */
  function goto(index: number) {
    leads = false
    go(index)
  }

  return {
    collection: read,
    host: (given) => void (list = given),
    goto,
    first() {
      const all = read()
      if (!all) return false
      toFirst(all)
      return true
    },
    given() {
      const all = read()
      // Its first place is the one the highlight is on or going to: nothing is asked of the
      // virtualizer, and a list a person scrolled away from it stays where it was put.
      if (leads && all && after(all, "first") !== wanted) toFirst(all)
    },
    holding: () => read() !== undefined && wanted >= 0 && !drawn.has(wanted),
    place(index) {
      // Read in a part's props, which run again when another collection is given, and only then.
      followed.get()
      const all = read()
      if (!all || index === undefined) return {}
      return { "aria-setsize": String(all.count), "aria-posinset": String(index + 1) }
    },
    move(step) {
      const all = read()
      if (!all) return false
      const to = after(all, step)
      // Past an end that does not go round: stays where it is.
      if (to >= 0) goto(to)
      return true
    },
    type(key, typeahead, at) {
      const all = read()
      if (!all) return false
      if (!all.label) return true
      const places: { label: string; index: number }[] = []
      let current = -1
      for (let index = 0; index < all.count; index++) {
        if (all.disabled?.(index)) continue
        if (index === wanted) current = places.length
        places.push({ label: all.label(index), index })
      }
      const found = typeahead.match(key, places, current, at)
      if (found) goto(found.index)
      return true
    },
    attached(row, index) {
      if (index === undefined || !read()) return
      drawn.set(index, row)
      const lit = list.highlighted()
      if (leads) {
        // Kept to the first place: the row there has the highlight, whichever row the filter
        // put there, and one the filter moves away gives it up to the row there, if any yet.
        if (index === wanted ? lit !== row : lit === row) {
          const there = drawn.get(wanted)
          if (there) arrive(there)
          else list.highlight(undefined)
        }
        return
      }
      // The highlight is on the row: moved by its caller's filter, it takes the place along.
      if (lit === row) wanted = index
      // The row the keys asked for, now in the page. Not while another row has the highlight:
      // that one is still at this place, about to move away or to leave. The row the keys left is
      // not that: its caller, who holds the highlight, has not answered yet.
      else if (index === wanted && (!lit || lit === left)) arrive(row)
    },
    detached(row, index, had) {
      if (index === undefined) return
      if (drawn.get(index) === row) drawn.delete(index)
      if (!had) return
      // Another row came to its place before it left (a filter that took it away, or rows kept
      // by place and given another value): that row takes the highlight, as one arriving does.
      // Kept to the first place, the row there takes it from any row that leaves with it (one
      // shown for a caller who holds the highlight).
      const there = index === wanted || leads ? drawn.get(wanted) : undefined
      if (there) return arrive(there)
      // Scrolled out of the page, it had focus: the list takes it, so the keys go on from
      // the same place.
      const element = list.element()
      if (!list.virtual && element?.isConnected) element.focus({ preventScroll: true })
      const kept = scrolls
      if (index !== wanted || !kept) return
      // The row the list is settling on has left the page. Looked at once the page has drawn:
      // still the row it is going to, still not in the page, and nothing around it scrolled,
      // the virtualizer drew another window by itself, and is asked for the row again.
      queueMicrotask(() => {
        if (scrolls !== kept || wanted !== index || drawn.has(index)) return
        asked = false
        scrolls = undefined
        if (!list.element()?.isConnected) return
        if (kept.some(([box, top]) => box.scrollTop !== top)) return
        read()?.scrollToIndex(index)
      })
    },
    highlighted(row, held) {
      if (!read() || (held && (leads || (row === left && !drawn.has(wanted))))) return
      for (const [index, each] of drawn) {
        if (each !== row || index === wanted) continue
        // Elsewhere than the list was going: by the pointer, by a press.
        forget()
        wanted = index
        leads = false
      }
    },
    reset() {
      forget()
      leads = false
    },
  }
}
