import { defaultAttribute, defaultLabel, details, flag, handleOf } from "./part.ts"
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
   * Where the item is put, as `scrollIntoView`'s `block`, inside the content's own padding: its
   * top below the top of the view by `scrollMargin` and the padding the content begins with
   * (`start`, the default), its bottom above the bottom by `scrollMargin` and the padding it
   * ends with (`end`), its middle in the middle of what the two paddings leave of the view
   * (`center`), or the least move that puts it between the places of `start` and `end`
   * (`nearest`, which does not move when it is there already, and puts an item too tall for
   * that at its `start`).
   */
  block?: MessageScrollerBlock | undefined
  /**
   * The space kept between the item and the edge it is put against, in pixels, past the content's
   * own padding there: above it for `start`, below it for `end`, either for `nearest`; `center`
   * keeps none. Left out, the root's `scrollMargin`.
   */
  scrollMargin?: number | undefined
}

/**
 * Where the reader is, by item, beside the root's attributes. Read from the line an anchored
 * turn's top rests at: `peek` below the top of the view, past `scrollMargin` and the content's
 * own padding at its start.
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
   * there is no anchor or when everything from the last one on fits in view. Read once, as the
   * scroller is made.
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
   * `scrollToItem`), in pixels, past the content's own padding at its start, as CSS's
   * `scroll-margin-top`. Default: 0.
   */
  scrollMargin?: number | undefined
  /**
   * How far below the top of the view an anchored turn's top rests, in pixels, past
   * `scrollMargin` and the content's own padding at its start. What came before stays in view
   * above it, so the new turn is read with it: `peek` and that padding of it, less any gap
   * between the two. Default: 64.
   */
  peek?: number | undefined
  /**
   * Whether the reader's place is kept when items are put above what they read (the history
   * loaded): the item they were reading stays where it was on the screen. Default: true. It
   * reads the items (`Item` parts), so a conversation with none is left as the browser has it.
   */
  keepPlace?: boolean | undefined
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `viewport`, the region that scrolls (`"Messages"`). An `aria-label` given
   * to the viewport itself wins.
   */
  labels?: { viewport?: string | undefined } | undefined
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
   * top has reached the line a turn rests at (`peek` below the top of the view, past
   * `scrollMargin` and the content's own padding), or `null` above the first.
   */
  onCurrentItemChange?:
    | ((
        value: string | null,
        details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
      ) => void)
    | undefined
  /**
   * Heard when the items in view change: their `value`s, top to bottom, of those that reach
   * below the line a turn rests at (`peek` below the top of the view, past `scrollMargin` and the
   * content's own padding).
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
   * Brings the item of this `value` into view and stops following. Its top rests below the top
   * of the view by `scrollMargin` and the content's own padding at its start, unless `options`
   * say otherwise. While the conversation holds no items yet (a saved one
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
 * What an item of a message scroller is. A change (a message whose id arrives after it is
 * drawn) is followed when what the getter handed to `item()` reads is a signal of the core's,
 * which is what each adapter gives it. From other state, hold the options in a core signal and
 * set it as they change.
 */
export interface MessageScrollerItemOptions {
  /** What names this item for `scrollToItem`: its id, which may come after the item is drawn. */
  value?: string | undefined
  /**
   * Whether this item begins a turn (the reader's message, a "joined" marker): added at the end,
   * it is brought to the top of the view, its own top `peek` below it (past `scrollMargin` and
   * the content's own padding), and held there while what follows it is written below.
   */
  anchor?: boolean | undefined
}

/**
 * What a button of a message scroller does. A change is followed when what the getter handed to
 * `buttonPart()` reads is a signal of the core's, which is what each adapter gives it. From other
 * state, hold the options in a core signal and set it as they change.
 */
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
  /**
   * What scrolls: a region the keyboard reaches, named "Messages" until the root's `labels`
   * word it. A `role` or an `aria-label` the caller writes on this part wins, and its
   * `aria-labelledby` names it.
   */
  readonly viewport: Part
  /**
   * The messages: what grows. It is the log, whose additions are read as they come. A `role` or
   * an `aria-relevant` the caller writes on this part wins.
   */
  readonly content: Part
  /**
   * A message, or any row of the conversation, as a direct child of the content. Its `value`
   * names it for `scrollToItem`; an item that is an anchor begins a turn. It says whether it
   * is in view (`data-in-view`) and whether it is the turn the reader is in (`data-current`).
   * `options` is followed through the core's signals it reads: from other state, hold them in
   * one (`signal`) and set it as they change.
   */
  item(options?: () => MessageScrollerItemOptions): Part
  /** A button that goes to the newest message; it is inert while that is in view. */
  readonly button: Part
  /**
   * A button that goes one way, to the first message or the newest, as its `direction` says;
   * inert while that end is in view. `options` is followed through the core's signals it reads:
   * from other state, hold them in one (`signal`) and set it as they change.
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

/** An element's place down the page. */
interface Span {
  top: number
  bottom: number
}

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
  // Where the box was last scrolled for that turn to rest.
  let rest = 0
  let view: HTMLElement | undefined
  let box: HTMLElement | undefined
  let last = 0
  // How tall the content is made for a turn to rest at the top, while room is written for one.
  let room: number | undefined
  // Watches the content's size, and the frame that asks it for the sizes of what was written.
  let sizes: ResizeObserver | undefined
  let frame = 0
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
  const viewTop = () => view!.getBoundingClientRect().top + view!.clientTop
  const topOf = (element: Element) => element.getBoundingClientRect().top - viewTop()

  /**
   * Reads where what the content holds is laid out, which is where it comes to rest: an item
   * whose entrance moves or scales it is drawn somewhere else until the entrance ends. An item
   * placed absolutely is read as it is drawn, since a transform is how a virtualizer places one.
   */
  function layout(): (element: Element) => Span {
    const from = box?.getBoundingClientRect().top ?? 0
    return (element) => {
      const drawn = element.getBoundingClientRect()
      const { offsetParent: parent, offsetTop, offsetHeight } = element as HTMLElement
      if (!box || !parent || (parent !== box && parent !== box.offsetParent)) return drawn
      const top = from + offsetTop + (parent === box ? box.clientTop : -box.offsetTop)
      // The page lays out in fractions of a pixel, which only the drawn box tells.
      const there = Math.abs(top - drawn.top) <= 1 && Math.abs(offsetHeight - drawn.height) <= 1
      if (there || getComputedStyle(element).position === "absolute") return drawn
      return { top, bottom: top + offsetHeight }
    }
  }

  const offsetOf = (element: Element) => layout()(element).top - viewTop() + view!.scrollTop

  /** The content's height from its children, as it is without the room. */
  function natural(element: HTMLElement): number {
    const style = getComputedStyle(element)
    const read = layout()
    const top = element.getBoundingClientRect().top
    let bottom = top + px(style.paddingTop) + px(style.borderTopWidth)
    for (const child of element.children) bottom = Math.max(bottom, read(child).bottom)
    return bottom - top + px(style.paddingBottom) + px(style.borderBottomWidth)
  }

  /** How far the box scrolls to show the newest message, the room left out. */
  function end(): number {
    if (!view) return 0
    if (room === undefined || !box) return view.scrollHeight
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

  /** How tall the content is when the box can scroll to `top` and no further. */
  const tallFor = (top: number) =>
    top +
    view!.clientHeight -
    offsetOf(box!) -
    px(getComputedStyle(view!).paddingBottom) -
    px(getComputedStyle(box!).marginBottom)

  /**
   * Writes the room under the messages for the box to scroll to `top`. It is written as the
   * height the content has at least, which stays the same while a reply fills it.
   */
  function makeRoom(top: number) {
    if (!view || !box) return
    room = tallFor(top)
    const style = getComputedStyle(box)
    const around =
      style.boxSizing === "border-box"
        ? 0
        : px(style.paddingTop) +
          px(style.paddingBottom) +
          px(style.borderTopWidth) +
          px(style.borderBottomWidth)
    setGeometry(box, "min-height", `${Math.max(0, room - around)}px`)
  }

  function dropRoom() {
    if (room !== undefined && box) clearGeometry(box, "min-height")
    room = undefined
  }

  /** Scrolls at once, and notes it: a scroll this makes is not the reader's. */
  function go(top: number) {
    if (!view) return
    view.scrollTo({ top, behavior: "instant" })
    last = view.scrollTop
  }

  /** The padding the content begins and ends with, in the direction it scrolls. */
  function padding(): { start: number; end: number } {
    if (!box) return { start: 0, end: 0 }
    const style = getComputedStyle(box)
    return { start: px(style.paddingBlockStart), end: px(style.paddingBlockEnd) }
  }

  /**
   * How far below the top of the view a turn's top rests. The padding the content begins with is
   * kept as a design keeps it above the first message; the gap between messages plays no part.
   */
  function line(): number {
    const { scrollMargin = 0, peek = 64 } = props.peek()
    return scrollMargin + peek + padding().start
  }

  /** Where the box scrolls for a turn to rest. */
  const restOf = (element: HTMLElement) => Math.max(0, offsetOf(element) - line())

  /** Keeps the turn at rest, with room for it to be. */
  function hold() {
    if (mode !== "anchored" || !view || !anchored?.isConnected) return
    const top = restOf(anchored)
    rest = top
    makeRoom(top)
    if (Math.abs(view.scrollTop - top) > 0.5) go(top)
  }

  function anchor(element: HTMLElement) {
    anchored = element
    mode = "anchored"
    hold()
    later()
  }

  /**
   * On the next frame, writes the room as it is due and asks for the sizes the page then has. An
   * item just written can stand at a size that is not its own until the browser has laid it out
   * (`content-visibility: auto`), so whether a reply has filled its room is read then, not as it
   * is written. And a size observer that resizes what it watches would go round in a circle.
   */
  function later() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!view || !box) return
      hold()
      if (mode !== "anchored" && room !== undefined) makeRoom(view.scrollTop)
      sizes?.unobserve(box)
      sizes?.observe(box)
    })
  }

  /** Whether the reply under a turn has filled the view: a turn that fills it alone is held. */
  function filled(turn: HTMLElement): boolean {
    if (!box || !turn.nextElementSibling) return false
    const top = restOf(turn)
    if (offsetOf(turn) + turn.offsetHeight - top >= view!.clientHeight) return false
    return natural(box) >= tallFor(top) - 0.5
  }

  /**
   * What it holds or its box has a new size: the end is followed, a turn held, or nothing moves,
   * and with it, perhaps, other items are in view. `now` when the room can be written at once.
   */
  function sized(now: boolean) {
    if (!view) return
    if (mode === "anchored" && (!anchored?.isConnected || filled(anchored))) {
      // The reply has filled the view: from here this is the end, followed if it may be.
      mode = anchored?.isConnected && follows() ? "following" : "free"
      anchored = undefined
    }
    if (now) hold()
    if (room !== undefined && box) {
      // Room left from a turn the reader has left: only what keeps their view where it is.
      const tall = tallFor(mode === "anchored" ? restOf(anchored!) : view.scrollTop)
      if (mode !== "anchored" && natural(box) >= tall - 0.5) dropRoom()
      else if (Math.abs(tall - room) > 0.5) {
        if (now) makeRoom(view.scrollTop)
        else later()
      }
    }
    // With room written, the end is where the box is already.
    if (mode === "following" && room === undefined) go(view.scrollHeight)
    measure(details("content-change"))
    look(details("content-change"))
  }

  /** Something was written in it. */
  function written() {
    if (mode !== "anchored" && room === undefined) return sized(true)
    hold()
    later()
  }

  /** The first item the reader sees, and where, so items put above can leave it there. */
  function remember() {
    place = undefined
    if (!view || !box || !rows.size || !keeps()) return
    const children = box.children
    const from = viewTop()
    // The rows are in the order they are drawn: the first one whose bottom is in view.
    for (let at = halve(children, (child) => bottomOf(child) > from); at < children.length; at++) {
      const child = children[at] as HTMLElement
      if (!rows.has(child)) continue
      const top = child.getBoundingClientRect().top - from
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
    const { bottom } = view.getBoundingClientRect()
    const read = layout()
    const past = viewTop() + line() + 0.5
    const inView = new Set<Row>()
    const values: string[] = []
    // Half a pixel either way: an item that ends at the line, or begins at the view's end, is
    // out of view, and a page that puts the view at a fraction of a pixel rounds the two apart.
    for (
      let at = halve(children, (child) => read(child).bottom > past);
      at < children.length;
      at++
    ) {
      const child = children[at]!
      if (read(child).top >= bottom - 0.5) break
      const row = rows.get(child as HTMLElement)
      if (!row) continue
      inView.add(row)
      const value = row.options().value
      if (value !== undefined) values.push(value)
    }
    // The turn: the last anchor at or before the last child whose top has reached the line.
    let turn: Row | undefined
    let at = halve(children, (child) => read(child).top > past)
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
        if (mode === "anchored") {
          hold()
          later()
        }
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
      if (room === undefined) measure(details("content-change"))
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

  /**
   * Where the box scrolls to put an item where `block` says, keeping `margin` at that edge past
   * the content's own padding there, as the first and the last message are kept from it.
   */
  function placeOf(target: HTMLElement, block: MessageScrollerBlock, margin: number): number {
    const top = offsetOf(target)
    const height = target.getBoundingClientRect().height
    const tall = view!.clientHeight
    const kept = padding()
    const toStart = top - kept.start - margin
    const toEnd = top + height - tall + kept.end + margin
    if (block === "center") return top + (height - tall - kept.start + kept.end) / 2
    if (block === "end") return toEnd
    if (block === "nearest") {
      const now = view!.scrollTop
      // In view already, it does not move; one taller than what is left of it shows its top.
      if (toStart >= now && toEnd <= now) return now
      return toStart < now || toEnd > toStart ? toStart : toEnd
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
        // A box that scrolls is reached by the keyboard, and what the keyboard reaches has a
        // name. The log is the content, inside it.
        ...defaultAttribute("role", "region"),
        ...defaultLabel(props.get().labels?.viewport ?? "Messages"),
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
            const due = anchored?.isConnected ? restOf(anchored) : undefined
            // A scroll this made is noted in `last`, and one that leaves the turn at rest moved
            // nothing for the reader.
            if (Math.abs(top - last) > 1 && !(due !== undefined && Math.abs(top - due) <= 1)) {
              // The turn rests somewhere else than where it was held: what is above it took
              // another size, and the browser moved the box for that as it saw fit (it keeps
              // an element of its choosing in place, which need not be the turn). Held again.
              if (due !== undefined && Math.abs(due - rest) > 1) hold()
              else {
                // Moved by the reader: the turn is let go.
                mode = near && follows() ? "following" : "free"
                anchored = undefined
              }
            }
          } else if (near) {
            // Back at the end: following again.
            if (follows()) mode = "following"
          } else if (top < last - 1) mode = "free"
          // Up, away from the end: the reader is reading.
          last = element.scrollTop
          measure(details("scroll", event))
          remember()
        }
        element.addEventListener("scroll", scrolled, { passive: true })
        // Taller or shorter (a keyboard opens under it), the end is somewhere else.
        const observer = new ResizeObserver(() => sized(true))
        observer.observe(element)
        if (initial !== "top") go(element.scrollHeight)
        // What it holds is in the page with it: where it begins is decided now if it can be.
        if (rows.size) begin()
        soon()
        return () => {
          element.removeEventListener("scroll", looked)
          element.removeEventListener("scroll", scrolled)
          observer.disconnect()
          cancelAnimationFrame(frame)
          frame = 0
          waiting = undefined
          unhand()
          if (ref && ref.current === actions) ref.current = null
          if (view === element) view = undefined
        }
      },
    },
    content: {
      // A conversation is a log: what is added is read, and a text that changes in a message
      // already there is not read again at each change.
      props: computed(() => ({
        ...defaultAttribute("role", "log"),
        ...defaultAttribute("aria-relevant", "additions"),
      })),
      attach(element) {
        box = element
        // What is written is followed as it is written, before it is drawn: a message added,
        // a word added to one. A browser reports a new size only when it next draws, which
        // is a frame late, and not at all while it draws nothing.
        const writing = new MutationObserver(written)
        writing.observe(element, { childList: true, subtree: true, characterData: true })
        // And what grows with nothing written: a picture that loads, a font that arrives.
        const observer = new ResizeObserver(() => sized(false))
        sizes = observer
        observer.observe(element)
        return () => {
          writing.disconnect()
          observer.disconnect()
          if (sizes === observer) sizes = undefined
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
