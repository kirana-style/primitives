import { bindable } from "./bindable.ts"
import { directionOf } from "./direction.ts"
import type { DirectionAround } from "./direction.ts"
import { defaultAttribute, details, flag, handleOf, sameProps } from "./part.ts"
import type { ChangeDetails, Handle, Part } from "./part.ts"
import type { CarouselIndexChangeReason, CarouselPlayingChangeReason } from "./reasons.ts"
import { computed, effect, signal, untracked } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { clearGeometry, setGeometry } from "./services/geometry.ts"
import type { Orientation } from "./services/roving.ts"

/** How a carousel plays by itself, when more than a delay is said. */
export interface CarouselAutoplay {
  /** How long each slide stays before the next, in milliseconds. Default `4000`. */
  delay?: number | undefined
  /**
   * Whether a move of the person's own (a drag, a scroll, a key, Previous, Next or a slide's
   * button) stops it: `playing` then becomes `false`. Default `false`: it goes on from the slide
   * moved to.
   */
  stopOnInteraction?: boolean | undefined
}

export interface CarouselProps {
  id: string
  /**
   * Which slide the view is at, from 0: the one resting where the design snaps it, by its
   * `scroll-snap-align` (the slide's start at the view's, its centre at the view's, or its end
   * at the view's).
   */
  index?: number | undefined
  /** The slide it starts at, when the caller does not hold `index`. Read once. */
  defaultIndex?: number | undefined
  /**
   * Heard as the view is about to be at another slide: `details.cancel()` keeps the index as it
   * was.
   */
  onIndexChange?:
    | ((index: number, details: ChangeDetails<CarouselIndexChangeReason>) => void)
    | undefined
  /**
   * How many slides there are, for a page a server draws, which cannot count them: until the
   * slides are counted in the page (a moment after it is there), the state's `count` says it,
   * and `atEnd` and whether `Next` is disabled follow from it. From then on the page's count is
   * what it says: every slide is in the page, since the view scrolls to it, so the page wins
   * where the two disagree. Left out, `count` is 0 until then.
   */
  count?: number | undefined
  /** Whether the slides go across (the default) or down. */
  orientation?: Orientation | undefined
  /** Whether going on from the last slide comes round to the first. */
  loop?: boolean | undefined
  /**
   * Whether it goes on to the next slide by itself: `true` (every 4 seconds), a delay in
   * milliseconds, or `{ delay, stopOnInteraction }`. Off by default. It waits while the pointer
   * is over the carousel, while focus is inside it, while the page is hidden, and always under
   * `prefers-reduced-motion: reduce`; it takes up the time it had left when that ends. Each
   * slide reached, however, has the whole delay. Without `loop` it stops at the last slide
   * (`playing` becomes `false`); with it, it comes round to the first.
   */
  autoplay?: boolean | number | CarouselAutoplay | undefined
  /** Whether it plays, with `autoplay`: the caller stops and restarts it by changing it. */
  playing?: boolean | undefined
  /** Whether it plays to begin with, when the caller does not hold `playing`. Default `true`. Read once. */
  defaultPlaying?: boolean | undefined
  /**
   * Heard as it stops or starts playing: at its last slide (`details.reason` `"end"`), or at a
   * move of the person's own with `stopOnInteraction`. `details.cancel()` keeps it as it was.
   */
  onPlayingChange?:
    | ((playing: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) => void)
    | undefined
  /**
   * Where the carousel puts its actions for a caller outside its parts (`CarouselActions`):
   * `current` holds them while the carousel is in the page, and is `null` once it is gone.
   * React's `useRef`, or a plain `{ current: null }` on every other framework.
   */
  actionsRef?: { current: CarouselActions | null } | undefined
  /**
   * Whether a mouse drags the slides: pressed on the view and moved, the view follows the
   * pointer, and let go it comes to rest on the slide nearest (one on when it was thrown). A
   * click at the end of a drag is no press, and no text is selected. Default `true`. A finger,
   * a pen, a wheel and the keys scroll it as the browser does, whatever this says.
   */
  allowMouseDrag?: boolean | undefined
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `roleDescription`, what a screen reader calls the root's kind
   * (`"carousel"`), and `itemRoleDescription`, what it calls every slide's (`"slide"`). An
   * `aria-roledescription` given to the root or a slide itself wins over them. It names
   * nothing: give the root and a slide an `aria-label`, and each button its text or one.
   */
  labels?:
    | { roleDescription?: string | undefined; itemRoleDescription?: string | undefined }
    | undefined
}

/**
 * What a caller does to a carousel from outside its parts. The caller's `actionsRef` object
 * holds them in its `current` while the carousel is in the page, and `null` after; the same
 * actions are on the controller, where an adapter hands it out. Each change is told with
 * `details.reason` `"imperative-action"`. `state()` is what the carousel is at now
 * (`CarouselState`, as its root's state says it), and `subscribe(listener)` follows it.
 */
export interface CarouselActions extends Handle<CarouselState> {
  /** Goes to a slide, from 0, as a slide's button does. */
  goTo(index: number): void
  /** Goes on a slide, as `Next` does: from the end of the run, round to the first with `loop`. */
  goToNext(): void
  /** Goes back a slide, as `Previous` does. */
  goToPrevious(): void
  /**
   * Starts it playing, with `autoplay`: for a caller who does not hold `playing` (one who does
   * changes it), as `onPlayingChange` hears.
   */
  play(): void
  /** Stops it playing, as `play` starts it. */
  stop(): void
  /** Whether `goToPrevious` has somewhere to go: always with `loop`, else while not at the start. */
  canPrevious(): boolean
  /** Whether `goToNext` has somewhere to go: always with `loop`, else while it is not at the end. */
  canNext(): boolean
}

/** What a carousel tells its caller of itself, beside its part's attributes. */
export interface CarouselState {
  /** The slide the view is at, from 0: the one resting where its `scroll-snap-align` puts it. */
  index: number
  /**
   * How many slides are in the page, counted a moment after it is there. Until then (and on a
   * server) the root's `count`, or 0 when it has none.
   */
  count: number
  /**
   * Whether the view is at the start of its run, with nothing before it. Until the view is
   * measured (and on a server), whether `index` is 0.
   */
  atStart: boolean
  /**
   * Whether the view is at the end of its run, with nothing after it. Until the view is measured
   * (and on a server), whether `index` is the last of `count`; never with no count.
   */
  atEnd: boolean
  /** Whether it plays by itself: `autoplay` is on and `playing`. A pause does not end it. */
  playing: boolean
  /**
   * Whether Previous has somewhere to go: always with `loop`, which goes round from the first
   * slide to the last; else while it is not `atStart`. Previous is disabled while it does not.
   */
  canPrevious: boolean
  /**
   * Whether Next has somewhere to go: always with `loop`, which goes round from the end to the
   * first slide; else while it is not `atEnd`. Next is disabled while it does not.
   */
  canNext: boolean
}

export interface Carousel {
  readonly index: ReadonlySignal<number>
  /** How many slides are in the page. */
  readonly count: ReadonlySignal<number>
  /** Whether the view is at the start of its run. */
  readonly atStart: ReadonlySignal<boolean>
  /** Whether the view is at the end of its run. */
  readonly atEnd: ReadonlySignal<boolean>
  /** Whether Previous has somewhere to go: always with `loop`, else while not at the start. */
  readonly canPrevious: ReadonlySignal<boolean>
  /** Whether Next has somewhere to go: always with `loop`, else while not at the end. */
  readonly canNext: ReadonlySignal<boolean>
  /** Whether it plays by itself: `autoplay` is on and `playing`. */
  readonly playing: ReadonlySignal<boolean>
  /** Whether a mouse is dragging the slides. */
  readonly dragging: ReadonlySignal<boolean>
  /** Everything above, as one value for a caller to draw from. */
  readonly state: ReadonlySignal<CarouselState>
  /** Goes to a slide, as a slide's button does. */
  goTo(index: number, details?: ChangeDetails): void
  /** Goes on a slide, as `next` does: from the end of the run, round to the first with `loop`. */
  goToNext(details?: ChangeDetails): void
  /** Goes back a slide, as `previous` does. */
  goToPrevious(details?: ChangeDetails): void
  /** Starts it playing, with `autoplay`. */
  play(details?: ChangeDetails): void
  /** Stops it playing. */
  stop(details?: ChangeDetails): void
  mount(): () => void
  readonly root: Part
  /**
   * What scrolls: the slides are its children, snapped by the design's CSS. It is a tab stop
   * (`tabindex="0"`), so the keyboard reaches it: the arrows, Home and End go a slide (taken
   * with `preventDefault`), and the browser's other keys scroll it. Previous, Next and each
   * indicator name it with `aria-controls`. The design gives it a `:focus-visible` style.
   */
  readonly viewport: Part
  /**
   * One slide, by its place from 0. Left out, its place among the slides in the page, read
   * from the page once it is there: until then (and on a server) it is no place, and the
   * slide is not marked current. A page a server draws gives it.
   */
  item(index?: number): Part
  readonly previous: Part
  readonly next: Part
  /** A button for one slide. */
  indicator(index: number): Part
}

/** How long a scroll is still before where it stopped is read. */
export const CAROUSEL_SETTLE = 100
/** How long each slide stays with `autoplay: true`, in milliseconds. */
export const CAROUSEL_DELAY = 4000
/** How far a mouse moves, pressed, before it drags the slides, in pixels. */
export const CAROUSEL_SLOP = 4
/** How far a drag let go while moving is carried on: its speed times this, in milliseconds. */
export const CAROUSEL_THROW = 150
/** How long a pointer is still before letting go is no throw, in milliseconds. */
export const CAROUSEL_REST = 80

const NOTHING = () => {}
const before = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
// Text is typed and selected in a field, not dragged.
const CONTROLS = "input, textarea, select, [contenteditable]"
const SNAP = "scroll-snap-type"
// A move of the person's own: what `stopOnInteraction` stops at.
const OWN = new Set(["next", "previous", "indicator", "keyboard", "scroll", "drag"])
const isOwn = (
  reason: string
): reason is "next" | "previous" | "indicator" | "keyboard" | "scroll" | "drag" => OWN.has(reason)

/**
 * Slides in a box that scrolls. The scrolling is the browser's: a finger, a wheel, a trackpad
 * and the keyboard move it as they move any scrolling box, CSS snaps it, and CSS says whether
 * a step glides (`scroll-behavior`). A mouse drags it: the view follows the pointer with the
 * snapping held off (`scroll-snap-type: none` on its `style`, taken off once it is at rest).
 * The component names the slide the view is at and moves to another by scrolling there;
 * nothing is transformed, so nothing is lost to a reader that looks at what is in view.
 */
export function createCarousel(
  props: ReadonlySignal<CarouselProps>,
  around: DirectionAround = {}
): Carousel {
  const id = props.peek().id
  const orientation = computed(() => props.get().orientation ?? "horizontal")
  const index = bindable<number, CarouselIndexChangeReason>({
    value: () => props.get().index,
    defaultValue: props.peek().defaultIndex ?? 0,
    onChange: (value, by) => props.peek().onIndexChange?.(value, by),
  })
  const items = new Set<{ element: HTMLElement | undefined }>()
  const changed = signal(0)
  // Where the scroll is, of its whole run, once it is measured: nothing before it, nothing
  // after it.
  const measured = signal(false)
  const measuredStart = signal(true)
  const measuredEnd = signal(false)
  // The slides in the page have been counted: the count given is no longer what is said.
  const counted = signal(false)
  const dragging = signal(false)
  // What holds the time back while it plays.
  const hovered = signal(false)
  const focused = signal(false)
  const hidden = signal(false)
  const still = signal(false)
  let view: HTMLElement | undefined
  let region: HTMLElement | undefined

  const autoplay = computed(
    () => {
      const given = props.get().autoplay
      if (given === undefined || given === false) return undefined
      if (given === true) return { delay: CAROUSEL_DELAY, stop: false }
      if (typeof given === "number") return { delay: given, stop: false }
      return { delay: given.delay ?? CAROUSEL_DELAY, stop: Boolean(given.stopOnInteraction) }
    },
    (a, b) => a?.delay === b?.delay && a?.stop === b?.stop
  )
  const wanted = bindable<boolean, CarouselPlayingChangeReason>({
    value: () => props.get().playing,
    defaultValue: props.peek().defaultPlaying ?? true,
    onChange: (value, by) => props.peek().onPlayingChange?.(value, by),
  })
  const playing = computed(() => autoplay.get() !== undefined && wanted.get())

  const ordered = () =>
    [...items]
      .map((each) => each.element)
      .filter((each): each is HTMLElement => each !== undefined)
      .sort(before)
  const count = computed(() => {
    const given = props.get().count
    if (given !== undefined && !counted.get()) return Math.max(0, Math.round(given))
    changed.get()
    return ordered().length
  })
  // Until the view is measured (and on a server), its ends are told by its index and count, so
  // a page a server draws says what the browser then measures.
  const atStart = computed(() => (measured.get() ? measuredStart.get() : index.get() <= 0))
  const atEnd = computed(() =>
    measured.get() ? measuredEnd.get() : count.get() > 0 && index.get() >= count.get() - 1
  )
  // Whether Previous and Next go anywhere: with `loop` they go round from either end.
  const canPrevious = computed(() => Boolean(props.get().loop) || !atStart.get())
  const canNext = computed(() => Boolean(props.get().loop) || !atEnd.get())
  const horizontal = () => orientation.peek() === "horizontal"

  /** How far a slide's start is from the view's, along the way the slides go. */
  function offset(slide: HTMLElement): number {
    if (!view) return 0
    const box = view.getBoundingClientRect()
    const at = slide.getBoundingClientRect()
    if (!horizontal()) return at.top - box.top - view.clientTop
    return directionOf(view, around.direction) === "rtl"
      ? at.right - box.right + view.clientLeft
      : at.left - box.left - view.clientLeft
  }

  /**
   * How far the view scrolls to bring a slide to where the browser's snap rests it: its
   * `scroll-snap-align` (start, centre or end; none is read as start), its `scroll-margin`
   * and the view's `scroll-padding`, within its run. The same place when the carousel goes to
   * a slide and when it says which slide the view is at, so the two never disagree.
   */
  function aligned(slide: HTMLElement): number {
    if (!view) return 0
    const across = horizontal()
    const rtl = across && directionOf(view, around.direction) === "rtl"
    const own = getComputedStyle(slide)
    const values = own.scrollSnapAlign.split(" ")
    // Block first, then inline: across is the inline axis.
    const align = (across ? values[1] : undefined) ?? values[0]
    const room = across ? view.clientWidth : view.clientHeight
    const size = across ? slide.getBoundingClientRect().width : slide.getBoundingClientRect().height
    // Its two sides along the way the slides go, the reading start first.
    const sides = across ? (rtl ? ["right", "left"] : ["left", "right"]) : ["top", "bottom"]
    const length = (style: CSSStyleDeclaration, name: string) => {
      const value = style.getPropertyValue(name)
      return value.endsWith("%") ? (parseFloat(value) * room) / 100 : parseFloat(value) || 0
    }
    const box = getComputedStyle(view)
    const [padStart, padEnd] = sides.map((side) => length(box, `scroll-padding-${side}`))
    const [marginStart, marginEnd] = sides.map((side) => length(own, `scroll-margin-${side}`))
    // Along the way the slides read: the slide's snap area against the view's snapport.
    const start = (rtl ? -offset(slide) : offset(slide)) - marginStart! - padStart!
    const area = size + marginStart! + marginEnd!
    const port = room - padStart! - padEnd!
    const by =
      align === "center" ? start + (area - port) / 2 : align === "end" ? start + area - port : start
    // Never past either end of the run.
    const at = across ? view.scrollLeft : view.scrollTop
    const run = across ? view.scrollWidth - view.clientWidth : view.scrollHeight - view.clientHeight
    const from = Math.abs(at)
    const to = Math.max(0, Math.min(run, from + by))
    return rtl ? -(to - from) : to - from
  }

  function ends() {
    if (!view) return
    const across = horizontal()
    const at = Math.abs(across ? view.scrollLeft : view.scrollTop)
    const run = across ? view.scrollWidth - view.clientWidth : view.scrollHeight - view.clientHeight
    measuredStart.set(at <= 1)
    measuredEnd.set(at >= run - 1)
    measured.set(true)
  }

  function scrollTo(slide: number, behavior?: ScrollBehavior) {
    const target = ordered()[slide]
    if (!view || !target) return
    // To a place, not by a distance: asked again before a glide ends (the index's effect and
    // the move that set it both ask, and where it begins is read a task later), a distance
    // would be added to what is left of the glide.
    const across = horizontal()
    const to = (across ? view.scrollLeft : view.scrollTop) + aligned(target)
    // How it gets there is the design's (`scroll-behavior`), and the person's (reduced motion).
    view.scrollTo({ [across ? "left" : "top"]: to, ...(behavior ? { behavior } : {}) })
  }

  /** A move of the person's own: with `stopOnInteraction`, it stops playing. */
  function interacted(by: ChangeDetails<CarouselIndexChangeReason>) {
    const { reason } = by
    if (!isOwn(reason) || !playing.peek() || !autoplay.peek()?.stop) return
    wanted.set(false, details(reason, by.event))
  }

  function goTo(
    to: number,
    by: ChangeDetails<CarouselIndexChangeReason> = details("imperative-action")
  ) {
    const all = count.peek()
    if (all === 0) return
    interacted(by)
    const loop = Boolean(props.peek().loop)
    const next = loop ? ((to % all) + all) % all : Math.max(0, Math.min(all - 1, to))
    if (next === index.peek()) return scrollTo(next)
    index.set(next, by)
    if (!by.canceled) scrollTo(next)
  }

  // A drag let go: the slide it comes to rest on, and the event that let it go.
  let released: { slide: number; event: Event } | undefined
  let rest: ReturnType<typeof setTimeout> | undefined

  /**
   * The slide nearest where the browser's snap rests it, once a scroll has come to rest. Where
   * several are there (the first slides centred, the last at the start, where the run ends), the
   * one the view is at stays.
   */
  function settled(event?: Event) {
    ends()
    // The pointer still holds it: nothing has come to rest.
    if (dragging.peek()) return
    const all = ordered()
    if (all.length === 0) return
    if (released) {
      const { slide, event: by } = released
      released = undefined
      // At rest where the drag sent it: the design snaps it again from here.
      if (view) clearGeometry(view, SNAP)
      if (slide === index.peek()) return
      const change = details("drag", by)
      index.set(slide, change)
      if (change.canceled) scrollTo(index.peek())
      return
    }
    const far = all.map((each) => Math.abs(aligned(each)))
    const least = Math.min(...far)
    const current = index.peek()
    if (far[current] !== undefined && far[current] <= least + 0.5) return
    const nearest = far.indexOf(least)
    const by = details("scroll", event)
    index.set(nearest, by)
    if (!by.canceled) interacted(by)
  }

  const step = (delta: 1 | -1, by: ChangeDetails<CarouselIndexChangeReason>) => {
    const all = count.peek()
    const loop = Boolean(props.peek().loop)
    // From the end of the run, on is round to the first, whatever slide the view is named for.
    if (loop && delta === 1 && atEnd.peek()) return goTo(0, by)
    if (loop && delta === -1 && atStart.peek()) return goTo(all - 1, by)
    goTo(index.peek() + delta, by)
  }

  // A mouse pressed on the view: where, and where the view was.
  let press:
    | { x: number; y: number; from: number; at: number; speed: number; by: number; held: boolean }
    | undefined
  // A drag has just ended: the click the browser makes of it is not a press.
  let dragged = false

  function move(event: PointerEvent) {
    if (!press || !view) return
    const across = horizontal()
    const moved = across ? event.clientX - press.x : event.clientY - press.y
    if (!press.held) {
      if (Math.abs(moved) < CAROUSEL_SLOP) return
      press.held = true
      dragging.set(true)
      try {
        view.setPointerCapture(event.pointerId)
      } catch {
        // A pointer the browser no longer has: the drag goes on while its moves reach.
      }
      // Snapped, the view would spring back at each move.
      setGeometry(view, SNAP, "none")
      view.ownerDocument.getSelection()?.removeAllRanges()
      interacted(details("drag", event))
    }
    // The slides follow the pointer: the scroll goes the other way.
    const by = -(moved - (moved > 0 ? CAROUSEL_SLOP : -CAROUSEL_SLOP))
    const now = performance.now()
    if (now > press.at) press.speed = (by - press.by) / (now - press.at)
    press.at = now
    press.by = by
    view.scrollTo({ [across ? "left" : "top"]: press.from + by, behavior: "instant" })
  }

  function release(event: PointerEvent) {
    const ended = press
    end()
    if (!ended?.held || !view) return
    // The click the browser makes of it comes before any task: one that does not come (let go
    // off the view) leaves no press to swallow.
    dragged = true
    setTimeout(() => (dragged = false))
    dragging.set(false)
    // Where it was let go, carried on by how fast it was going; the slide nearest that.
    const moving = performance.now() - ended.at <= CAROUSEL_REST
    const thrown = moving ? ended.speed * CAROUSEL_THROW : 0
    const all = ordered()
    let slide = index.peek()
    let least = Infinity
    all.forEach((each, at) => {
      const far = Math.abs(aligned(each) - thrown)
      if (far < least - 0.5) {
        least = far
        slide = at
      }
    })
    released = { slide, event }
    const target = all[slide]
    const by = target ? aligned(target) : 0
    if (Math.abs(by) >= 1) view.scrollBy(horizontal() ? { left: by } : { top: by })
    // At rest once its scroll is: or now, when it is already where it goes.
    clearTimeout(rest)
    rest = setTimeout(settled, CAROUSEL_SETTLE)
  }

  const refuse = (event: Event) => event.preventDefault()
  function listen(page: Document, on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener"
    page[change]("pointermove", move as EventListener)
    page[change]("pointerup", release as EventListener)
    page[change]("pointercancel", canceled)
    // A press that drags selects nothing.
    page[change]("selectstart", refuse)
  }

  function end() {
    if (press && view) listen(view.ownerDocument, false)
    press = undefined
  }

  function canceled() {
    const was = press?.held
    end()
    if (!was || !view) return
    dragging.set(false)
    released = { slide: index.peek(), event: new Event("pointercancel") }
    scrollTo(index.peek())
    clearTimeout(rest)
    rest = setTimeout(settled, CAROUSEL_SETTLE)
  }

  const button = (delta: 1 | -1): Part => ({
    props: computed(() => {
      count.get()
      const off = !(delta === 1 ? canNext.get() : canPrevious.get())
      return {
        type: "button",
        "aria-controls": `${id}-viewport`,
        disabled: off ? "" : undefined,
        "data-disabled": flag(off),
        onClick: (event: Event) => step(delta, details(delta === 1 ? "next" : "previous", event)),
      }
    }),
    attach: () => NOTHING,
  })

  /** Plays on: the next slide, or at the last without `loop`, the end of playing. */
  function advance() {
    const all = count.peek()
    if (all < 2) return
    if (!props.peek().loop && (atEnd.peek() || index.peek() >= all - 1)) {
      wanted.set(false, details("end"))
      return
    }
    step(1, details("autoplay"))
  }

  const state = computed<CarouselState>(
    () => ({
      index: index.get(),
      count: count.get(),
      atStart: atStart.get(),
      atEnd: atEnd.get(),
      playing: playing.get(),
      canPrevious: canPrevious.get(),
      canNext: canNext.get(),
    }),
    sameProps as unknown as (a: CarouselState, b: CarouselState) => boolean
  )

  const goToNext = (by = details("imperative-action")) => step(1, by)
  const goToPrevious = (by = details("imperative-action")) => step(-1, by)
  const play = (by = details("imperative-action")) => wanted.set(true, by)
  const stop = (by = details("imperative-action")) => wanted.set(false, by)
  // What `actionsRef` holds: the same moves, each a change of its own.
  const actions: CarouselActions = {
    goTo: (to) => goTo(to),
    goToNext: () => goToNext(),
    goToPrevious: () => goToPrevious(),
    play: () => play(),
    stop: () => stop(),
    canPrevious: () => canPrevious.peek(),
    canNext: () => canNext.peek(),
    ...handleOf(state),
  }

  return {
    index,
    count,
    atStart,
    atEnd,
    canPrevious,
    canNext,
    playing,
    dragging,
    state,
    goTo,
    goToNext,
    goToPrevious,
    play,
    stop,
    mount() {
      // A caller's hold on its actions, while it is in the page: one given later (a custom
      // element's property, set once the element has begun) is held from then on.
      const hold = effect(() => {
        const ref = props.get().actionsRef
        if (!ref) return
        ref.current = actions
        return () => {
          if (ref.current === actions) ref.current = null
        }
      })
      let first = true
      // A caller who holds the index moves the view by changing it.
      const follow = effect(() => {
        const to = index.get()
        if (first) {
          first = false
          return
        }
        scrollTo(to)
      })

      // Its time: it runs while it plays and nothing holds it, and waits otherwise, keeping
      // what was left. A slide reached has the whole of it.
      let timer:
        | { left: number; since: number; slide: number; delay: number; handle?: number | undefined }
        | undefined
      const halt = () => {
        if (timer?.handle !== undefined) clearTimeout(timer.handle)
        timer = undefined
      }
      const run = () => {
        const plays = autoplay.get()
        const on = plays !== undefined && wanted.get()
        const held = hovered.get() || focused.get() || hidden.get() || still.get() || dragging.get()
        const slide = index.get()
        if (!on) return halt()
        const now = performance.now()
        if (!timer || timer.slide !== slide || timer.delay !== plays.delay) {
          halt()
          timer = { left: plays.delay, since: now, slide, delay: plays.delay }
        }
        if (held) {
          if (timer.handle === undefined) return
          clearTimeout(timer.handle)
          timer.left -= now - timer.since
          timer.handle = undefined
        } else if (timer.handle === undefined) {
          timer.since = now
          timer.handle = setTimeout(
            () => {
              // Its whole time again, whether it moves on or its caller keeps it where it is.
              timer = undefined
              advance()
              untracked(run)
            },
            Math.max(0, timer.left)
          ) as unknown as number
        }
      }
      const time = effect(run)

      const page = typeof document === "undefined" ? undefined : document
      const seen = () => hidden.set(page?.visibilityState === "hidden")
      seen()
      // Whether the pointer is over it is asked of each move, not of a leave (as the toasts'):
      // a framework that makes its own leave from what was under the pointer may never make one.
      const moved = (event: PointerEvent) => {
        const on = Boolean(region && event.target instanceof Node && region.contains(event.target))
        hovered.set(on && event.pointerType !== "touch")
      }
      // Out of the window, no move says so.
      const out = (event: PointerEvent) => {
        if (!event.relatedTarget) hovered.set(false)
      }
      // And of focus the same: nothing says focus left when what had it is taken out.
      const within = () =>
        focused.set(Boolean(region && page && region.contains(page.activeElement)))
      const left = () => queueMicrotask(within)
      const motion =
        typeof matchMedia === "undefined"
          ? undefined
          : matchMedia("(prefers-reduced-motion: reduce)")
      const calm = () => still.set(Boolean(motion?.matches))
      calm()
      page?.addEventListener("visibilitychange", seen)
      page?.addEventListener("pointermove", moved, true)
      page?.addEventListener("pointerout", out, true)
      page?.addEventListener("focusin", within, true)
      page?.addEventListener("focusout", left, true)
      motion?.addEventListener("change", calm)
      return () => {
        follow()
        time()
        halt()
        hold()
        page?.removeEventListener("visibilitychange", seen)
        page?.removeEventListener("pointermove", moved, true)
        page?.removeEventListener("pointerout", out, true)
        page?.removeEventListener("focusin", within, true)
        page?.removeEventListener("focusout", left, true)
        motion?.removeEventListener("change", calm)
      }
    },
    root: {
      props: computed(() => ({
        id,
        role: "region",
        ...defaultAttribute(
          "aria-roledescription",
          props.get().labels?.roleDescription ?? "carousel"
        ),
        "data-orientation": orientation.get(),
        "data-playing": flag(playing.get()),
      })),
      attach(element) {
        region = element
        return () => {
          if (region === element) region = undefined
        }
      },
    },
    viewport: {
      props: computed(() => {
        const plays = autoplay.get() !== undefined
        return {
          id: `${id}-viewport`,
          // A box that scrolls is reached by the keyboard, which then scrolls it.
          tabindex: "0",
          // What turns by itself is not read out as it turns; what the person turns is.
          "aria-live": plays ? (playing.get() ? "off" : "polite") : undefined,
          "data-orientation": orientation.get(),
          "data-dragging": flag(dragging.get()),
          onKeyDown(event: KeyboardEvent) {
            if (event.target !== event.currentTarget || !view) return
            const rtl = directionOf(view, around.direction) === "rtl"
            const across = horizontal()
            const forward = across ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown"
            const back = across ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp"
            if (event.key === forward) step(1, details("keyboard", event))
            else if (event.key === back) step(-1, details("keyboard", event))
            else if (event.key === "Home") goTo(0, details("keyboard", event))
            else if (event.key === "End") goTo(count.peek() - 1, details("keyboard", event))
            else return
            event.preventDefault()
          },
          onPointerDown(event: PointerEvent) {
            dragged = false
            if (props.peek().allowMouseDrag === false || !view) return
            if (event.pointerType !== "mouse" || event.button !== 0 || press) return
            const target = event.target as Element | null
            if (target?.closest(CONTROLS)) return
            const across = horizontal()
            press = {
              x: event.clientX,
              y: event.clientY,
              from: across ? view.scrollLeft : view.scrollTop,
              at: performance.now(),
              speed: 0,
              by: 0,
              held: false,
            }
            listen(view.ownerDocument, true)
          },
        }
      }),
      attach(element) {
        view = element
        const scrolled = (event: Event) => {
          ends()
          clearTimeout(rest)
          rest = setTimeout(() => settled(event), CAROUSEL_SETTLE)
        }
        element.addEventListener("scroll", scrolled, { passive: true })
        // Before anything inside hears it, a framework's own listeners included.
        const pressed = (event: Event) => {
          if (!dragged) return
          dragged = false
          event.stopPropagation()
          event.preventDefault()
        }
        element.addEventListener("click", pressed, true)
        // A picture or a link pressed is dragged with the slides, not out of the page.
        const lifted = (event: Event) => {
          if (press) event.preventDefault()
        }
        element.addEventListener("dragstart", lifted)
        // Its slides are in the page a moment after it: where it begins is read then, and it
        // begins at its index with no glide.
        const begin = setTimeout(() => {
          counted.set(true)
          if (index.peek() > 0) scrollTo(index.peek(), "instant")
          ends()
        })
        // Wider or narrower, its run is another: a task later than the report.
        let later: ReturnType<typeof setTimeout> | undefined
        const observer = new ResizeObserver(() => {
          clearTimeout(later)
          later = setTimeout(ends)
        })
        observer.observe(element)
        return () => {
          element.removeEventListener("scroll", scrolled)
          element.removeEventListener("click", pressed, true)
          element.removeEventListener("dragstart", lifted)
          observer.disconnect()
          clearTimeout(rest)
          clearTimeout(begin)
          clearTimeout(later)
          if (view === element) {
            end()
            if (dragging.peek()) dragging.set(false)
            clearGeometry(element, SNAP)
            released = undefined
            view = undefined
          }
        }
      },
    },
    item(slide) {
      const own: { element: HTMLElement | undefined } = { element: undefined }
      // The place given, or its place in the page: never the order the slides were made in,
      // which a framework that draws twice, or a list that changes, would get wrong.
      const place = computed(() => {
        if (slide !== undefined) return slide
        changed.get()
        return own.element ? ordered().indexOf(own.element) : -1
      })
      return {
        props: computed(() => ({
          role: "group",
          ...defaultAttribute(
            "aria-roledescription",
            props.get().labels?.itemRoleDescription ?? "slide"
          ),
          "data-orientation": orientation.get(),
          // By the place it is given, so a server says it as a browser does.
          "data-current": flag(index.get() === place.get()),
        })),
        attach(element) {
          own.element = element
          items.add(own)
          changed.set(changed.peek() + 1)
          return () => {
            own.element = undefined
            items.delete(own)
            changed.set(changed.peek() + 1)
          }
        },
      }
    },
    previous: button(-1),
    next: button(1),
    indicator(slide) {
      return {
        props: computed(() => {
          const current = index.get() === slide
          return {
            type: "button",
            "aria-controls": `${id}-viewport`,
            "aria-current": current ? "true" : undefined,
            "data-current": flag(current),
            onClick: (event: Event) => goTo(slide, details("indicator", event)),
          }
        }),
        attach: () => NOTHING,
      }
    },
  }
}
