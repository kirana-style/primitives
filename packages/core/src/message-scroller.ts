import { details, flag } from "./part.ts"
import type { ChangeDetails, Part } from "./part.ts"
import { computed, signal } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { clearGeometry, setGeometry } from "./services/geometry.ts"

/** Where a conversation begins. */
export type MessageScrollerInitial = "bottom" | "top" | "last-anchor"

/** The way a message scroller's button goes: to the first message or to the newest. */
export type MessageScrollerDirection = "top" | "bottom"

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
  onAtBottomChange?: ((atBottom: boolean, details: ChangeDetails) => void) | undefined
  /** Heard when it comes to the first message or leaves it. */
  onAtTopChange?: ((atTop: boolean, details: ChangeDetails) => void) | undefined
  /**
   * An object of the caller's whose `current` is set to the scroller's actions (`scrollToItem`,
   * `scrollToTop`, `scrollToBottom`) while its viewport is in the page, and to `null` after.
   */
  actionsRef?: { current: MessageScrollerActions | null } | undefined
}

/**
 * What a caller can do to a conversation from outside. The caller's `actionsRef` object holds
 * them in its `current` while the viewport is in the page, and `null` after; the same actions
 * are on the controller, where an adapter hands it out. Each is told with `details.reason`
 * `"imperative-action"`; called on the controller without `details`, as `"scroll-to-item"`,
 * `"scroll-to-top"` and `"scroll-to-bottom"`.
 */
export interface MessageScrollerActions {
  /**
   * Brings the item of this `value` to the top of the view, less `scrollMargin`, and stops
   * following. False when no item in the page has that value.
   */
  scrollToItem(value: string): boolean
  /** Goes to the first message, and stops following. */
  scrollToTop(): void
  /** Goes to the newest message, and follows what comes after unless `follow` is off. */
  scrollToBottom(): void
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
}

export interface MessageScroller {
  /** Whether the newest message is in view. */
  readonly atBottom: ReadonlySignal<boolean>
  /** Whether the first message is in view. */
  readonly atTop: ReadonlySignal<boolean>
  /** Whether there is anything to scroll to: not both ends are in view. */
  readonly scrollable: ReadonlySignal<boolean>
  /** Goes to the newest message, and follows what comes after unless `follow` is off. */
  scrollToBottom(details?: ChangeDetails): void
  /** Goes to the first message, and stops following. */
  scrollToTop(details?: ChangeDetails): void
  /**
   * Brings the item of this `value` to the top of the view, less `scrollMargin`, and stops
   * following. False when no item in the page has that value.
   */
  scrollToItem(value: string, details?: ChangeDetails): boolean
  mount(): () => void
  readonly root: Part
  /** What scrolls. */
  readonly viewport: Part
  /** The messages: what grows. */
  readonly content: Part
  /**
   * A message, or any row of the conversation, as a direct child of the content. Its `value`
   * names it for `scrollToItem`; an item that is an anchor begins a turn.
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
}

const px = (value: string) => parseFloat(value) || 0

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

  function measure(by: ChangeDetails) {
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

  /** The first item the reader sees, and where, so items put above can leave it there. */
  function remember() {
    place = undefined
    if (!view || !box || !rows.size || !keeps()) return
    const children = box.children
    const viewTop = view.getBoundingClientRect().top
    // The rows are in the order they are drawn: the first one whose bottom is in view.
    let low = 0
    let high = children.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (children[middle]!.getBoundingClientRect().bottom > viewTop) high = middle
      else low = middle + 1
    }
    for (let at = low; at < children.length; at++) {
      const child = children[at] as HTMLElement
      if (!rows.has(child)) continue
      const top = child.getBoundingClientRect().top - viewTop
      if (top < view.clientHeight) place = { element: child, top }
      return
    }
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
    queueMicrotask(settle)
  }

  function scrollToBottom(by: ChangeDetails = details("scroll-to-bottom")) {
    if (!view) return
    dropRoom()
    anchored = undefined
    mode = follows() ? "following" : "free"
    // How it gets there is the design's (`scroll-behavior`), and the person's (reduced motion).
    view.scrollTo({ top: view.scrollHeight })
    if (far() <= threshold()) measure(by)
  }

  function scrollToTop(by: ChangeDetails = details("scroll-to-top")) {
    if (!view) return
    dropRoom()
    anchored = undefined
    mode = "free"
    view.scrollTo({ top: 0 })
    if (view.scrollTop <= threshold()) measure(by)
  }

  function scrollToItem(value: string, by: ChangeDetails = details("scroll-to-item")): boolean {
    if (!view) return false
    let target: HTMLElement | undefined
    for (const [element, row] of rows)
      if (row.options().value === value && element.isConnected) target = element
    if (!target) return false
    dropRoom()
    anchored = undefined
    mode = "free"
    view.scrollTo({ top: Math.max(0, offsetOf(target) - (props.peek().scrollMargin ?? 0)) })
    measure(by)
    return true
  }

  const actions: MessageScrollerActions = {
    scrollToItem: (value) => scrollToItem(value, details("imperative-action")),
    scrollToTop: () => scrollToTop(details("imperative-action")),
    scrollToBottom: () => scrollToBottom(details("imperative-action")),
  }

  function buttonPart(options: () => MessageScrollerButtonOptions = () => ({})): Part {
    return {
      props: computed(() => {
        const direction = options().direction ?? "bottom"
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
              ? scrollToTop(details("button-press", event))
              : scrollToBottom(details("button-press", event)),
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
        const observer = new ResizeObserver(changed)
        observer.observe(element)
        if (initial !== "top") go(element.scrollHeight)
        // What it holds is in the page with it: where it begins is decided now if it can be.
        if (rows.size) begin()
        soon()
        return () => {
          element.removeEventListener("scroll", scrolled)
          observer.disconnect()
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
        const written = new MutationObserver(changed)
        written.observe(element, { childList: true, subtree: true, characterData: true })
        // And what grows with nothing written: a picture that loads, a font that arrives.
        const observer = new ResizeObserver(changed)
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
      return {
        props: computed(() => ({})),
        attach(element) {
          rows.set(element, { options })
          soon()
          return () => {
            rows.delete(element)
          }
        },
      }
    },
    button: buttonPart(),
    buttonPart,
  }
}
