import { details, flag, handleOf } from "./part.ts"
import type { ChangeDetails, ChangeNotice, Handle, Part } from "./part.ts"
import type {
  MessageScrollerAtBottomChangeReason,
  MessageScrollerAtTopChangeReason,
  MessageScrollerCurrentItemChangeReason,
  MessageScrollerItemsInViewChangeReason,
} from "./reasons.ts"
import { computed, effect, signal } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import { clearGeometry, setGeometry } from "./services/geometry.ts"

/** Where a conversation begins. */
export type MessageScrollerInitial = "bottom" | "top" | "last-anchor"

/** The way a message scroller's button goes: to the first message or to the newest. */
export type MessageScrollerDirection = "top" | "bottom"

/**
 * How a jump goes, in the platform's words (`ScrollToOptions`' `behavior`): `auto` leaves it
 * to the design's `scroll-behavior` and the reader's reduced motion.
 */
export type MessageScrollerBehavior = "auto" | "instant" | "smooth"

/** Where a jump puts an item in the view, in the platform's words (`ScrollIntoViewOptions`' `block`). */
export type MessageScrollerBlock = "start" | "center" | "end" | "nearest"

/** How a jump to an end goes. */
export interface MessageScrollerScrollOptions {
  /**
   * How it gets there: at once (`instant`), gliding (`smooth`), or as the design's
   * `scroll-behavior` says (`auto`, the default), which a reader's reduced motion can make
   * instant.
   */
  behavior?: MessageScrollerBehavior | undefined
}

/** How a jump to an item goes, and where the item is put in the view. */
export interface MessageScrollerItemScrollOptions extends MessageScrollerScrollOptions {
  /**
   * Where the item is put: its top at the top of the view (`start`, the default), its middle in
   * the middle (`center`), its bottom at the bottom (`end`), or the least move that shows it
   * whole (`nearest`, which does not move when it is in view already), as `scrollIntoView`'s
   * `block`.
   */
  block?: MessageScrollerBlock | undefined
  /**
   * The space kept between the item and the edge it is put against, in pixels: above it for
   * `start`, below it for `end`, either for `nearest`; `center` keeps none. Left out, the
   * root's `scrollMargin`.
   */
  scrollMargin?: number | undefined
}

/**
 * Where the reader is, by item, beside the root's attributes. Read from the line an anchored
 * turn rests at: `scrollMargin` and `peek` below the top of the view.
 */
export interface MessageScrollerState {
  /**
   * The `value` of the turn the reader is in: the last item marked `anchor` whose top has
   * reached the line, which stays the turn after its top has gone above the view. `null`
   * before the first turn, for a turn with no `value`, and on a server.
   */
  currentItem: string | null
  /**
   * The `value`s of the items in view, top to bottom: those that reach below the line and
   * above the bottom of the view. An item with no `value` is marked (`data-in-view`) but not
   * listed. Empty on a server.
   */
  itemsInView: readonly string[]
}

export interface MessageScrollerProps {
  id: string
  /**
   * Where it begins: at the newest message (the default), at the first, or at the last item
   * marked as an anchor (`last-anchor`) with what follows it below, which is the newest when
   * there is no anchor or when everything from the last one on fits in view.
   */
  initial?: MessageScrollerInitial | undefined
  /** How near an end counts as at it, in pixels. Default: 24. */
  threshold?: number | undefined
  /**
   * Whether what is written is followed while the newest message is in view, so a reply that
   * streams is kept in view as it grows. Default: true. Off, it moves only when it is asked to:
   * its button, `scrollToBottom`, a turn added as an anchor.
   */
  follow?: boolean | undefined
  /**
   * The space kept above an item it brings to the top (a turn added as an anchor,
   * `scrollToItem`), in pixels, as CSS's `scroll-margin-top`. Default: 0.
   */
  scrollMargin?: number | undefined
  /**
   * How much of the item before an anchored turn stays in view above it, in pixels, so the new
   * turn is read with what came before it. Default: 64.
   */
  peek?: number | undefined
  /**
   * Whether the reader's place is kept when items are put above what they read (the history
   * loaded): the item they were reading stays where it was on the screen. Default: true. It
   * reads the items (`Item` parts), so a conversation with none is left as the browser has it.
   */
  keepPlace?: boolean | undefined
  /** Heard when it comes to the end or leaves it. */
  onAtBottomChange?:
    | ((atBottom: boolean, details: ChangeNotice<MessageScrollerAtBottomChangeReason>) => void)
    | undefined
  /** Heard when it comes to the first message or leaves it. */
  onAtTopChange?:
    | ((atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) => void)
    | undefined
  /**
   * Heard when the reader comes into another turn: the `value` of the last anchored item whose
   * top has reached the line `scrollMargin` and `peek` below the top of the view, or `null`
   * above the first.
   */
  onCurrentItemChange?:
    | ((
        value: string | null,
        details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
      ) => void)
    | undefined
  /**
   * Heard when the items in view change: their `value`s, top to bottom, of those that reach
   * below the line `scrollMargin` and `peek` below the top of the view.
   */
  onItemsInViewChange?:
    | ((
        values: readonly string[],
        details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
      ) => void)
    | undefined
  /**
   * An object of the caller's whose `current` is set to the scroller's actions (`scrollToItem`,
   * `scrollToTop`, `scrollToBottom`, with `state()` and `subscribe(listener)`, as every handle
   * has) while its viewport is in the page, and to `null` after.
   */
  actionsRef?: { current: MessageScrollerActions | null } | undefined
}

/**
 * What a caller can do to a conversation from outside. The caller's `actionsRef` object holds
 * them in its `current` while the viewport is in the page, and `null` after; the same actions
 * are on the controller, where an adapter hands it out. Each is told with `details.reason`
 * `"imperative-action"`; called on the controller without `details`, as `"scroll-to-item"`,
 * `"scroll-to-top"` and `"scroll-to-bottom"`. `state()` is where the reader is now
 * (`MessageScrollerState`, as its root's state says it), and `subscribe(listener)` follows it.
 */
export interface MessageScrollerActions extends Handle<MessageScrollerState> {
  /**
   * Brings the item of this `value` into view, at the top less `scrollMargin` unless `options`
   * say otherwise, and stops following. While the conversation holds no items yet (a saved one
   * still loading), the call is kept and made once its items are drawn, unless another jump,
   * the reader's scroll or the viewport leaving the page comes first; it is dropped when none
   * of them has that value. False when items are drawn and none has it.
   */
  scrollToItem(value: string, options?: MessageScrollerItemScrollOptions): boolean
  /** Goes to the first message, and stops following. */
  scrollToTop(options?: MessageScrollerScrollOptions): void
  /** Goes to the newest message, and follows what comes after unless `follow` is off. */
  scrollToBottom(options?: MessageScrollerScrollOptions): void
}

/**
 * What an item of a message scroller is. Read each time it is needed, so an item follows what
 * its caller says now: a message whose id arrives after it is drawn.
 */
export interface MessageScrollerItemOptions {
  /** What names this item for `scrollToItem`: its id, which may come after the item is drawn. */
  value?: string | undefined
  /**
   * Whether this item begins a turn (the reader's message, a "joined" marker): added at the end,
   * it is brought to the top of the view, less `scrollMargin` and `peek`, and held there while
   * what follows it is written below.
   */
  anchor?: boolean | undefined
}

/** What a button of a message scroller does, read as it is drawn: a caller may switch it. */
export interface MessageScrollerButtonOptions {
  /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
  direction?: MessageScrollerDirection | undefined
  /**
   * How it gets there: as the design's `scroll-behavior` says (`auto`, the default), at once
   * (`instant`) or gliding (`smooth`).
   */
  behavior?: MessageScrollerBehavior | undefined
}

export interface MessageScroller {
  /** Whether the newest message is in view. */
  readonly atBottom: ReadonlySignal<boolean>
  /** Whether the first message is in view. */
  readonly atTop: ReadonlySignal<boolean>
  /** Whether there is anything to scroll to: not both ends are in view. */
  readonly scrollable: ReadonlySignal<boolean>
  /** The turn the reader is in and the items in view, as one value for a caller to draw from. */
  readonly state: ReadonlySignal<MessageScrollerState>
  /** Goes to the newest message, and follows what comes after unless `follow` is off. */
  scrollToBottom(
    options?: MessageScrollerScrollOptions | ChangeDetails,
    details?: ChangeDetails
  ): void
  /** Goes to the first message, and stops following. */
  scrollToTop(options?: MessageScrollerScrollOptions | ChangeDetails, details?: ChangeDetails): void
  /**
   * Brings the item of this `value` into view as `options` say, and stops following; kept
   * while the conversation holds no items yet, as `MessageScrollerActions.scrollToItem` is.
   * False when items are drawn and none has that value. (`details` alone in the second place,
   * as before options were taken, is still read as `details`.)
   */
  scrollToItem(
    value: string,
    options?: MessageScrollerItemScrollOptions | ChangeDetails,
    details?: ChangeDetails
  ): boolean
  mount(): () => void
  readonly root: Part
  /** What scrolls. */
  readonly viewport: Part
  /** The messages: what grows. */
  readonly content: Part
  /**
   * A message, or any row of the conversation, as a direct child of the content. Its `value`
   * names it for `scrollToItem`; an item that is an anchor begins a turn. It says whether it
   * is in view (`data-in-view`) and whether it is the turn the reader is in (`data-current`).
   */
  item(options?: () => MessageScrollerItemOptions): Part
  /** A button that goes to the newest message; it is inert while that is in view. */
  readonly button: Part
  /**
   * A button that goes one way, to the first message or the newest, as its `direction` says
   * now; inert while that end is in view.
   */
  buttonPart(options?: () => MessageScrollerButtonOptions): Part
}

const NOTHING = () => {}

interface Row {
  options: () => MessageScrollerItemOptions
  inView: Signal<boolean>
  current: Signal<boolean>
}

const NO_STATE: MessageScrollerState = { currentItem: null, itemsInView: [] }

const sameValues = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, at) => value === b[at])

const sameState = (a: MessageScrollerState, b: MessageScrollerState) =>
  a.currentItem === b.currentItem && sameValues(a.itemsInView, b.itemsInView)

/** Options given in the place `details` once had: the one form that has a `reason` is details. */
const isDetails = (given: object | undefined): given is ChangeDetails =>
  given !== undefined && "reason" in given

const px = (value: string) => parseFloat(value) || 0
const bottomOf = (element: Element) => element.getBoundingClientRect().bottom

/** The first of `children`, in the order they are drawn, that `past` holds for: by halving. */
function halve(children: HTMLCollection, past: (child: Element) => boolean): number {
  let low = 0
  let high = children.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (past(children[middle]!)) high = middle
    else low = middle + 1
  }
  return low
}

/**
 * A conversation that stays at its newest message while one is written, and stops following
 * the moment the reader scrolls up to read. It follows by scrolling its own box when what is
 * in it is written or grows; nothing is observed on a timer. A turn added as an anchor is
 * brought to the top, with room written under the messages (the content's `min-height`) until
 * the reply fills it; history put above keeps the reader's item where it was.
 */
export function createMessageScroller(
  props: ReadonlySignal<MessageScrollerProps>
): MessageScroller {
  const id = props.peek().id
  const initial = props.peek().initial ?? "bottom"
  const follows = () => props.peek().follow ?? true
  // What a server says before anything is measured: the end it begins at. A saved conversation
  // opened at its last turn is said to be at neither, which is where such a turn usually is.
  const atBottom = signal(initial === "bottom")
  const atTop = signal(initial === "top")
  const scrollable = computed(() => !(atTop.get() && atBottom.get()))
  // What a change in what it holds does: the end is followed, a turn is held at the top, or
  // nothing moves (the reader is reading).
  let mode: "following" | "anchored" | "free" =
    initial !== "top" && follows() ? "following" : "free"
  let anchored: HTMLElement | undefined
  let view: HTMLElement | undefined
  let box: HTMLElement | undefined
  let last = 0
  // How many pixels of the content are room written under the messages, not messages.
  let room = 0
  const rows = new Map<HTMLElement, Row>()
  // What was in the page when it began, and every item met since: what is new is the rest.
  const seen = new WeakSet<Element>()
  let begun = false
  let queued = false
  // The first item the reader sees, and where it was in the view, for the place to keep.
  let place: { element: HTMLElement; top: number } | undefined
  // Where the reader is, by item: the items marked in view, and the turn marked current.
  const state = signal<MessageScrollerState>(NO_STATE, sameState)
  let shown = new Set<Row>()
  let currentRow: Row | undefined
  // A jump to an item asked for before any item was drawn, made once they are.
  let waiting:
    | {
        value: string
        options: MessageScrollerItemScrollOptions
        by: ChangeDetails<MessageScrollerCurrentItemChangeReason>
      }
    | undefined

  const threshold = () => props.peek().threshold ?? 24
  const keeps = () => props.peek().keepPlace ?? true
  const topOf = (element: Element) =>
    element.getBoundingClientRect().top - view!.getBoundingClientRect().top
  const offsetOf = (element: Element) => topOf(element) + view!.scrollTop

  /** The content's height from its children, as it is without the room. */
  function natural(element: HTMLElement): number {
    const style = getComputedStyle(element)
    const top = element.getBoundingClientRect().top
    let bottom = top + px(style.paddingTop) + px(style.borderTopWidth)
    for (const child of element.children)
      bottom = Math.max(bottom, child.getBoundingClientRect().bottom)
    return bottom - top + px(style.paddingBottom) + px(style.borderBottomWidth)
  }

  /** How far the box scrolls to show the newest message, the room left out. */
  function end(): number {
    if (!view) return 0
    if (!room || !box) return view.scrollHeight
    return view.scrollHeight - (box.getBoundingClientRect().height - natural(box))
  }

  const far = () => (view ? end() - view.scrollTop - view.clientHeight : 0)

  function measure(by: ChangeDetails<MessageScrollerAtBottomChangeReason>) {
    if (!view) return
    const bottom = far() <= threshold()
    const top = view.scrollTop <= threshold()
    if (atBottom.peek() !== bottom) {
      atBottom.set(bottom)
      props.peek().onAtBottomChange?.(bottom, by)
    }
    if (atTop.peek() !== top) {
      atTop.set(top)
      props.peek().onAtTopChange?.(top, by)
    }
  }

  /** Writes enough room under the messages for the box to scroll to `top`, and no more. */
  function makeRoom(top: number) {
    if (!view || !box) return
    const extra = top + view.clientHeight - end()
    if (extra <= 0.5) return dropRoom()
    const style = getComputedStyle(box)
    const height = natural(box)
    const inner =
      style.boxSizing === "border-box"
        ? height
        : height -
          px(style.paddingTop) -
          px(style.paddingBottom) -
          px(style.borderTopWidth) -
          px(style.borderBottomWidth)
    setGeometry(box, "min-height", `${inner + extra}px`)
    room = extra
  }

  function dropRoom() {
    if (room && box) clearGeometry(box, "min-height")
    room = 0
  }

  /** Scrolls at once, and notes it: a scroll this makes is not the reader's. */
  function go(top: number) {
    if (!view) return
    view.scrollTo({ top, behavior: "instant" })
    last = view.scrollTop
  }

  /** Where an anchored turn rests: its top, less the margin and the peek of the item before. */
  const restOf = (element: HTMLElement) =>
    Math.max(0, offsetOf(element) - (props.peek().scrollMargin ?? 0) - (props.peek().peek ?? 64))

  function anchor(element: HTMLElement) {
    const top = restOf(element)
    makeRoom(top)
    anchored = element
    mode = "anchored"
    go(top)
  }

  /** What it holds changed or its box did: the end is followed, a turn held, or nothing moves. */
  function changed() {
    if (!view) return
    if (mode === "anchored") {
      if (anchored?.isConnected) {
        const top = restOf(anchored)
        const had = room
        makeRoom(top)
        if (had && !room) {
          // The reply has filled the view: from here this is the end, followed if it may be.
          mode = follows() ? "following" : "free"
          anchored = undefined
        } else if (Math.abs(view.scrollTop - top) > 0.5) go(top)
      } else {
        mode = "free"
        anchored = undefined
      }
    }
    // Room left from a turn the reader has left: only what keeps their view where it is.
    if (mode !== "anchored" && room) makeRoom(view.scrollTop)
    if (mode === "following") go(view.scrollHeight)
    measure(details("content-change"))
  }

  /** What it holds or its box changed: and with it, perhaps, which items are in view. */
  function observed() {
    changed()
    look(details("content-change"))
  }

  /** The first item the reader sees, and where, so items put above can leave it there. */
  function remember() {
    place = undefined
    if (!view || !box || !rows.size || !keeps()) return
    const children = box.children
    const viewTop = view.getBoundingClientRect().top
    // The rows are in the order they are drawn: the first one whose bottom is in view.
    for (
      let at = halve(children, (child) => bottomOf(child) > viewTop);
      at < children.length;
      at++
    ) {
      const child = children[at] as HTMLElement
      if (!rows.has(child)) continue
      const top = child.getBoundingClientRect().top - viewTop
      if (top < view.clientHeight) place = { element: child, top }
      return
    }
  }

  /**
   * Which items are in view and which turn the reader is in, read against the line a turn rests
   * at. The rows are in the order they are drawn, so each end is found by halving: what is read
   * of the page is the few items in view and a dozen more, however long the conversation.
   */
  function look(by: ChangeDetails<MessageScrollerCurrentItemChangeReason>) {
    if (!view || !box) return
    const children = box.children
    const { top, bottom } = view.getBoundingClientRect()
    const line = top + (props.peek().scrollMargin ?? 0) + (props.peek().peek ?? 64)
    const inView = new Set<Row>()
    const values: string[] = []
    // Half a pixel either way: an item that ends at the line, or begins at the view's end, is
    // out of view, and a page that puts the view at a fraction of a pixel rounds the two apart.
    for (
      let at = halve(children, (child) => bottomOf(child) > line + 0.5);
      at < children.length;
      at++
    ) {
      const child = children[at]!
      if (child.getBoundingClientRect().top >= bottom - 0.5) break
      const row = rows.get(child as HTMLElement)
      if (!row) continue
      inView.add(row)
      const value = row.options().value
      if (value !== undefined) values.push(value)
    }
    // The turn: the last anchor at or before the last child whose top has reached the line.
    let turn: Row | undefined
    let at = halve(children, (child) => child.getBoundingClientRect().top > line + 0.5)
    while (!turn && at-- > 0) {
      const row = rows.get(children[at] as HTMLElement)
      if (row?.options().anchor) turn = row
    }
    for (const row of shown) if (!inView.has(row)) row.inView.set(false)
    for (const row of inView) row.inView.set(true)
    shown = inView
    currentRow?.current.set(false)
    turn?.current.set(true)
    currentRow = turn
    const was = state.peek()
    const currentItem = turn?.options().value ?? null
    const told = props.peek()
    state.set({ currentItem, itemsInView: values })
    if (currentItem !== was.currentItem) told.onCurrentItemChange?.(currentItem, by)
    if (!sameValues(was.itemsInView, values)) told.onItemsInViewChange?.(values, by)
  }

  function lastAnchor(): HTMLElement | undefined {
    if (!box) return undefined
    for (let child = box.lastElementChild; child; child = child.previousElementSibling)
      if (rows.get(child as HTMLElement)?.options().anchor) return child as HTMLElement
    return undefined
  }

  /** Where it begins, once what it holds is in the page: all of that is old from now on. */
  function begin() {
    if (!view) return
    begun = true
    for (const child of (box ?? view.firstElementChild ?? view).children) seen.add(child)
    for (const element of rows.keys()) seen.add(element)
    // At the top or the newest it is there already, and says so as it is drawn: a scroll the
    // reader makes before then is theirs to tell.
    if (initial !== "last-anchor") return
    const turn = lastAnchor()
    if (turn && end() - offsetOf(turn) > view.clientHeight) {
      mode = "free"
      go(restOf(turn))
    } else go(view.scrollHeight)
    measure(details("initial"))
  }

  /** Items were added: a turn to bring up, or a place to keep. */
  function settle() {
    queued = false
    if (!view) return
    if (!begun) {
      begin()
      remember()
      return
    }
    const fresh = new Set<HTMLElement>()
    for (const element of rows.keys()) {
      if (seen.has(element) || !element.isConnected) continue
      seen.add(element)
      fresh.add(element)
    }
    if (fresh.size) {
      const kept = place
      const above =
        kept?.element.isConnected &&
        [...fresh].some((element) => element.compareDocumentPosition(kept.element) & 4)
      if (kept && above && mode !== "following" && keeps()) {
        // What was put above pushed the reader's item down: it goes back where it was. A
        // browser that anchors its scroll has done it already, and then this moves nothing.
        const moved = topOf(kept.element) - kept.top
        if (Math.abs(moved) > 0.5) go(view.scrollTop + moved)
        if (mode === "anchored") changed()
      } else {
        // A turn added at the end: no item that was there before comes after it.
        for (const element of fresh) {
          if (!rows.get(element)!.options().anchor) continue
          let after = element.nextElementSibling
          while (after && !(rows.has(after as HTMLElement) && !fresh.has(after as HTMLElement)))
            after = after.nextElementSibling
          if (!after) {
            anchor(element)
            break
          }
        }
      }
      measure(details("content-change"))
    }
    remember()
  }

  function soon() {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      settle()
      // A jump asked for before anything was drawn is made once something is.
      if (waiting && rows.size) {
        const { value, options, by } = waiting
        waiting = undefined
        scrollToItem(value, options, by)
      }
      look(details("content-change"))
    })
  }

  /** A jump's options and details, from the controller's two places for them. */
  function given<O extends object>(
    options: O | ChangeDetails | undefined,
    by: ChangeDetails | undefined,
    reason: "scroll-to-bottom" | "scroll-to-top" | "scroll-to-item"
  ): [O, ChangeDetails<MessageScrollerCurrentItemChangeReason>] {
    // Details a caller hands a method of the controller say the reason the caller gave them.
    type Told = ChangeDetails<MessageScrollerCurrentItemChangeReason>
    if (isDetails(options)) return [{} as O, options as Told]
    return [options ?? ({} as O), (by as Told | undefined) ?? details(reason)]
  }

  function scrollToBottom(
    asked?: MessageScrollerScrollOptions | ChangeDetails,
    told?: ChangeDetails
  ) {
    const [options, by] = given(asked, told, "scroll-to-bottom")
    if (!view) return
    waiting = undefined
    dropRoom()
    anchored = undefined
    mode = follows() ? "following" : "free"
    // How it gets there is the design's (`scroll-behavior`) unless the caller says, and the
    // person's (reduced motion).
    view.scrollTo({ top: view.scrollHeight, behavior: options.behavior ?? "auto" })
    if (far() <= threshold()) measure(by)
    look(by)
  }

  function scrollToTop(asked?: MessageScrollerScrollOptions | ChangeDetails, told?: ChangeDetails) {
    const [options, by] = given(asked, told, "scroll-to-top")
    if (!view) return
    waiting = undefined
    dropRoom()
    anchored = undefined
    mode = "free"
    view.scrollTo({ top: 0, behavior: options.behavior ?? "auto" })
    if (view.scrollTop <= threshold()) measure(by)
    look(by)
  }

  /** Where the box scrolls to put an item where `block` says, keeping `margin` at that edge. */
  function placeOf(target: HTMLElement, block: MessageScrollerBlock, margin: number): number {
    const top = offsetOf(target)
    const height = target.getBoundingClientRect().height
    const tall = view!.clientHeight
    const toStart = top - margin
    const toEnd = top + height - tall + margin
    if (block === "center") return top + height / 2 - tall / 2
    if (block === "end") return toEnd
    if (block === "nearest") {
      const now = view!.scrollTop
      // In view already, it does not move; one taller than the view shows its top.
      if (toStart >= now && toEnd <= now) return now
      return toStart < now || height + 2 * margin > tall ? toStart : toEnd
    }
    return toStart
  }

  function scrollToItem(
    value: string,
    asked?: MessageScrollerItemScrollOptions | ChangeDetails,
    told?: ChangeDetails
  ): boolean {
    const [options, by] = given(asked, told, "scroll-to-item")
    if (!view) return false
    let target: HTMLElement | undefined
    for (const [element, row] of rows)
      if (row.options().value === value && element.isConnected) target = element
    if (!target) {
      // Nothing drawn yet (a saved conversation still loading): kept until something is. With
      // items drawn, a value none has is the caller's to ask for again once its item is.
      if (rows.size) return false
      waiting = { value, options, by }
      return true
    }
    waiting = undefined
    dropRoom()
    anchored = undefined
    mode = "free"
    const margin = options.scrollMargin ?? props.peek().scrollMargin ?? 0
    view.scrollTo({
      top: Math.max(0, placeOf(target, options.block ?? "start", margin)),
      behavior: options.behavior ?? "auto",
    })
    measure(by)
    look(by)
    return true
  }

  const actions: MessageScrollerActions = {
    scrollToItem: (value, options) => scrollToItem(value, options, details("imperative-action")),
    scrollToTop: (options) => scrollToTop(options, details("imperative-action")),
    scrollToBottom: (options) => scrollToBottom(options, details("imperative-action")),
    ...handleOf(state),
  }

  function buttonPart(options: () => MessageScrollerButtonOptions = () => ({})): Part {
    return {
      props: computed(() => {
        const { direction = "bottom", behavior } = options()
        const up = direction === "top"
        const there = up ? atTop.get() : atBottom.get()
        return {
          type: "button",
          "aria-controls": `${id}-viewport`,
          // Nothing to press while its end is in view; a design shows it or not.
          inert: there ? "" : undefined,
          "data-direction": direction,
          "data-active": flag(!there),
          "data-at-top": flag(atTop.get()),
          "data-at-bottom": flag(atBottom.get()),
          onClick: (event: Event) =>
            up
              ? scrollToTop({ behavior }, details("button-press", event))
              : scrollToBottom({ behavior }, details("button-press", event)),
        }
      }),
      attach: () => NOTHING,
    }
  }

  const ends = () => ({
    "data-at-top": flag(atTop.get()),
    "data-at-bottom": flag(atBottom.get()),
    "data-has-overflow-y": flag(scrollable.get()),
  })

  return {
    atBottom,
    atTop,
    scrollable,
    state,
    scrollToBottom,
    scrollToTop,
    scrollToItem,
    mount: () => NOTHING,
    root: {
      props: computed(() => ({ id, ...ends() })),
      attach: () => NOTHING,
    },
    viewport: {
      props: computed(() => ({
        id: `${id}-viewport`,
        // A conversation is a log: what is added is read, and a box that scrolls is reached
        // by the keyboard.
        role: "log",
        tabindex: "0",
        ...ends(),
      })),
      attach(element) {
        view = element
        // The caller's object holds the actions while this is in the page, given late or not.
        let ref: MessageScrollerProps["actionsRef"]
        const hand = () => {
          const next = props.peek().actionsRef
          if (next === ref) return
          if (ref && ref.current === actions) ref.current = null
          ref = next
          if (ref) ref.current = actions
        }
        hand()
        const unhand = props.subscribe(hand)
        // Heard before the scroll that follows is told of it, while `last` is still the place
        // this scroller left it at: a move from there is the reader's, and drops a kept jump.
        const looked = (event: Event) => {
          if (waiting && Math.abs(element.scrollTop - last) > 1) waiting = undefined
          look(details("scroll", event))
        }
        element.addEventListener("scroll", looked, { passive: true })
        const scrolled = (event: Event) => {
          const top = element.scrollTop
          const near = far() <= threshold()
          if (mode === "anchored") {
            // Moved by the reader (a scroll this made is noted in `last`): the turn is let go.
            if (Math.abs(top - last) > 1) {
              mode = near && follows() ? "following" : "free"
              anchored = undefined
            }
          } else if (near) {
            // Back at the end: following again.
            if (follows()) mode = "following"
          } else if (top < last - 1) mode = "free"
          // Up, away from the end: the reader is reading.
          last = top
          measure(details("scroll", event))
          remember()
        }
        element.addEventListener("scroll", scrolled, { passive: true })
        // Taller or shorter (a keyboard opens under it), the end is somewhere else.
        const observer = new ResizeObserver(observed)
        observer.observe(element)
        if (initial !== "top") go(element.scrollHeight)
        // What it holds is in the page with it: where it begins is decided now if it can be.
        if (rows.size) begin()
        soon()
        return () => {
          element.removeEventListener("scroll", looked)
          element.removeEventListener("scroll", scrolled)
          observer.disconnect()
          waiting = undefined
          unhand()
          if (ref && ref.current === actions) ref.current = null
          if (view === element) view = undefined
        }
      },
    },
    content: {
      props: computed(() => ({})),
      attach(element) {
        box = element
        // What is written is followed as it is written, before it is drawn: a message added,
        // a word added to one. A browser reports a new size only when it next draws, which
        // is a frame late, and not at all while it draws nothing.
        const written = new MutationObserver(observed)
        written.observe(element, { childList: true, subtree: true, characterData: true })
        // And what grows with nothing written: a picture that loads, a font that arrives.
        const observer = new ResizeObserver(observed)
        observer.observe(element)
        return () => {
          written.disconnect()
          observer.disconnect()
          if (box === element) {
            dropRoom()
            box = undefined
          }
        }
      },
    },
    item(options = () => ({})) {
      const row: Row = { options, inView: signal(false), current: signal(false) }
      return {
        props: computed(() => ({
          "data-in-view": flag(row.inView.get()),
          "data-current": flag(row.current.get()),
        })),
        attach(element) {
          rows.set(element, row)
          // Read again when a value or an anchor is given after the item is drawn.
          const unwatch = effect(() => {
            const read = options()
            void [read.value, read.anchor]
            soon()
          })
          return () => {
            unwatch()
            rows.delete(element)
            row.inView.set(false)
            row.current.set(false)
            soon()
          }
        },
      }
    },
    button: buttonPart(),
    buttonPart,
  }
}
