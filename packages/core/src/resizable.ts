import { directionOf } from "./direction.ts"
import type { DirectionAround } from "./direction.ts"
import { details, flag, handleOf } from "./part.ts"
import type { ChangeDetails, ChangeNotice, Handle, Part } from "./part.ts"
import type {
  ResizableLayoutChangeReason,
  ResizablePanelResizeReason,
  ResizableSizesChangeReason,
} from "./reasons.ts"
import { batch, computed, effect, signal } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import type { Orientation } from "./services/roving.ts"

/**
 * A panel's size. A number is hundredths of the group (`25` is a quarter), as is a string with
 * no unit or with `%` (`"25"`, `"25%"`). A string with `px`, `rem` or `em` is a length
 * (`"200px"`, `"10rem"`), converted against the space the panels share, and again whenever the
 * group is resized; `em` is the group's own font size.
 */
export type ResizableSize =
  | number
  | `${number}`
  | `${number}%`
  | `${number}px`
  | `${number}rem`
  | `${number}em`

/** Each panel's share, in hundredths of the group, by the panel's id. */
export type ResizableLayout = Record<string, number>

/** What a resizable group is now, as its handle's `state()` says it. */
export interface ResizableState {
  /** Each panel's share, in the page's order, summing to 100. */
  readonly sizes: readonly number[]
  /** Each share by its panel's id; a panel with none is left out. */
  readonly layout: ResizableLayout
}

/**
 * What a caller can do to the panels from outside, by a panel's id. The caller's `actionsRef`
 * object holds them in its `current` while the group is in the page, and `null` after; the same
 * actions are on the controller, where an adapter hands it out. Each change is told with
 * `details.reason` `"imperative-action"`. `state()` is each panel's share now
 * (`ResizableState`), and `subscribe(listener)` follows the shares as they change.
 */
export interface ResizableActions extends Handle<ResizableState> {
  /** Folds a collapsible panel to its `collapsedSize`, giving what it had to its neighbours. */
  collapse(id: string): void
  /** Opens a folded panel to the size it had before, or to its `minSize`. */
  expand(id: string): void
  /** Gives a panel a size, within its `minSize` and `maxSize`, taken from its neighbours. */
  resize(id: string, size: ResizableSize): void
  /** Whether a collapsible panel is folded. */
  isCollapsed(id: string): boolean
  /** Each panel's share by its id; a panel with none is left out. */
  getLayout(): ResizableLayout
  /**
   * Gives the panels it names those shares, the others keeping theirs, then scales every share
   * alike so that they sum to 100. Unlike `resize`, it holds no panel to its `minSize`,
   * `maxSize` or `collapsedSize`.
   */
  setLayout(layout: Readonly<Record<string, ResizableSize>>): void
}

export interface ResizableProps {
  id: string
  /** Whether the panels are side by side (the default) or one over the other. */
  orientation?: Orientation | undefined
  /**
   * Heard as the panels are about to be resized: each panel's share, in the page's order, summing
   * to 100. `details.cancel()` keeps them as they were.
   */
  onSizesChange?:
    | ((sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) => void)
    | undefined
  /**
   * Heard next, as the panels are about to be resized: each share by its panel's id, as
   * `defaultLayout` takes it back; a panel with none is left out. `details.cancel()` keeps them
   * as they were.
   */
  onLayoutChange?:
    | ((layout: ResizableLayout, details: ChangeDetails<ResizableLayoutChangeReason>) => void)
    | undefined
  /**
   * The panels' sizes to begin with, by each panel's id (the layout the group reported, kept and
   * given back). It wins over a panel's own `defaultSize`. Read once; a panel added later that it
   * names begins at its size too.
   */
  defaultLayout?: Readonly<Record<string, ResizableSize>> | undefined
  /**
   * An object whose `current` is given the group's actions (`collapse`, `expand`, `resize`,
   * `isCollapsed`, `getLayout`, `setLayout`, with `state()` and `subscribe(listener)`, as every
   * handle has) while the group is in the page, and `null` after.
   */
  actionsRef?: { current: ResizableActions | null } | undefined
  /** How far an arrow key moves a handle, in hundredths of the group. Default: 10. */
  keyboardStep?: number | undefined
  /** Disabled: the handles cannot be dragged or moved with the keyboard. */
  disabled?: boolean | undefined
}

/**
 * A panel is a flex item of the group, and what it holds is laid out by the design: the panel
 * itself is a flex row, where a child keeps its own width. A child that should fill the panel
 * takes `flex: 1` (or the design gives the panel `display: grid`, or `flex-direction: column`
 * with `align-items: stretch`), and one that scrolls takes `overflow: auto` with `min-width: 0`.
 */
export interface ResizablePanelOptions {
  /**
   * What the group's `defaultLayout`, the layout it reports and its actions know it by. Written
   * as the element's `id` too.
   */
  id?: string | undefined
  /**
   * Its size to begin with: a number is hundredths of the group; `"25%"`, `"200px"` and
   * `"10rem"` are taken too. Either every panel gives one or none does (they are then equal). A
   * panel whose default is a length keeps that length when the group is resized, and the others
   * share what changed.
   */
  defaultSize?: ResizableSize | undefined
  /** The least it can be made: a number in hundredths of the group, or a length. Default: 0. */
  minSize?: ResizableSize | undefined
  /** The most it can be made: a number in hundredths of the group, or a length. Default: 100. */
  maxSize?: ResizableSize | undefined
  /**
   * Whether it folds to its `collapsedSize`: dragged more than halfway from its `minSize` to
   * there, by Enter on a handle beside it, or by the group's `collapse()`. Default: false.
   */
  collapsible?: boolean | undefined
  /** Its size while folded: a number in hundredths of the group, or a length. Default: 0. */
  collapsedSize?: ResizableSize | undefined
  /** Heard once its share has changed, in hundredths of the group. */
  onResize?: ((size: number, details: ChangeNotice<ResizablePanelResizeReason>) => void) | undefined
}

export interface Resizable extends ResizableActions {
  /** Each panel's share, in the page's order, once they are in the page. */
  readonly sizes: ReadonlySignal<readonly number[]>
  /** Each share by its panel's id, once they are in the page. */
  readonly layout: ReadonlySignal<ResizableLayout>
  /** Gives every panel its share; they are made to sum to 100. */
  setSizes(sizes: readonly number[], details: ChangeDetails): void
  mount(): () => void
  readonly group: Part
  panel(options?: () => ResizablePanelOptions): Part
  /** The bar between two panels: dragged, moved with the arrows, or folding a panel with Enter. */
  handle(options?: () => { disabled?: boolean | undefined }): Part
}

interface Panel {
  readonly size: Signal<number>
  readonly options: () => ResizablePanelOptions
  element: HTMLElement | undefined
  /** The length its default was given in, until the group is measured. */
  readonly pending: Signal<string | undefined>
  /** Its default was a length, which it keeps when the group is resized. */
  readonly fixed: boolean
  /** Its share before it was folded. */
  restore: number | undefined
}

interface Bounds {
  least: number
  most: number
  folded: number
  collapsible: boolean
}

const NOTHING = () => {}
const EPSILON = 0.001
const before = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
// A number, then its unit: read from trimmed text, each character having one way to match, so a
// long string of digits or spaces costs no more than its length.
const SIZE = /^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*(%|px|rem|em)?$/
const round = (value: number) => Math.round(value * 1000) / 1000
const within = (least: number, most: number, value: number) =>
  Math.min(most, Math.max(least, value))

/** A size as its number and unit; a share is `%`. */
function parse(size: ResizableSize | undefined): { value: number; unit: string } | undefined {
  if (size === undefined || size === null) return undefined
  if (typeof size === "number")
    return Number.isFinite(size) ? { value: size, unit: "%" } : undefined
  const text = String(size).trim()
  // No size is this long: the rest is not read.
  const match = text.length > 32 ? null : SIZE.exec(text)
  return match ? { value: Number(match[1]), unit: match[2] ?? "%" } : undefined
}

const isLength = (size: ResizableSize | undefined) => {
  const parsed = parse(size)
  return parsed !== undefined && parsed.unit !== "%"
}

/**
 * Panels that share a space, with bars between them that give one panel what they take from the
 * next. The group says once which way the panels lie; a bar's own orientation follows from it.
 */
export function createResizable(
  props: ReadonlySignal<ResizableProps>,
  around: DirectionAround = {}
): Resizable {
  const id = props.peek().id
  // Read once, for every panel made from now on.
  const initial = props.peek().defaultLayout
  const orientation = computed(() => props.get().orientation ?? "horizontal")
  const disabled = computed(() => Boolean(props.get().disabled))
  const panels = new Set<Panel>()
  const changed = signal(0)
  /** The pixels the panels share, once the group is measured. */
  const room = signal<number | undefined>(undefined)
  let group: HTMLElement | undefined

  /** The panels that are in the page, in its order. */
  const ordered = () =>
    [...panels]
      .filter((each): each is Panel & { element: HTMLElement } => each.element !== undefined)
      .sort((a, b) => before(a.element, b.element))

  const sizes = computed(() => {
    changed.get()
    return ordered().map((each) => each.size.get())
  })

  const layoutOf = (all: readonly Panel[], shares: readonly number[]): ResizableLayout => {
    const layout: ResizableLayout = {}
    all.forEach((each, at) => {
      const key = each.options().id
      if (key !== undefined) layout[key] = shares[at]!
    })
    return layout
  }

  const layout = computed(() => layoutOf(ordered(), sizes.get()))
  const state = computed<ResizableState>(() => ({ sizes: sizes.get(), layout: layout.get() }))

  /** A length in pixels, from the page's or the group's font size. */
  function pixels(value: number, unit: string): number {
    if (unit === "px") return value
    const of = unit === "rem" ? document.documentElement : group
    const font = of ? Number.parseFloat(getComputedStyle(of).fontSize) : Number.NaN
    return value * (Number.isFinite(font) ? font : 16)
  }

  /** A size as hundredths of the group, or `undefined` for a length while nothing is measured. */
  function share(size: ResizableSize | undefined): number | undefined {
    const parsed = parse(size)
    if (!parsed) return undefined
    if (parsed.unit === "%") return parsed.value
    const whole = room.get()
    if (!whole) return undefined
    return (pixels(parsed.value, parsed.unit) / whole) * 100
  }

  function bounds(panel: Panel): Bounds {
    const options = panel.options()
    const least = share(options.minSize) ?? 0
    return {
      least,
      most: share(options.maxSize) ?? 100,
      folded: Math.min(share(options.collapsedSize) ?? 0, least),
      collapsible: Boolean(options.collapsible),
    }
  }

  const folded = (panel: Panel, size = panel.size.get()) => {
    const own = bounds(panel)
    return own.collapsible && size <= own.folded + EPSILON
  }

  /** What the panels share along the group's way, from the panels themselves. */
  function measure(): number | undefined {
    if (!group) return undefined
    const horizontal = orientation.peek() === "horizontal"
    let sum = 0
    for (const each of ordered()) {
      const box = each.element.getBoundingClientRect()
      sum += horizontal ? box.width : box.height
    }
    return sum > 0 ? sum : undefined
  }

  /** Whether any panel is sized by a length, which a resized group converts again. */
  const lengths = () =>
    ordered().some((each) => {
      const options = each.options()
      return (
        each.fixed ||
        isLength(options.minSize) ||
        isLength(options.maxSize) ||
        isLength(options.collapsedSize)
      )
    })

  /** Shares that sum to 100, from whatever the panels began with. */
  function settle() {
    const all = ordered()
    if (all.length === 0) return
    const waiting = all.some((each) => each.pending.peek() !== undefined)
    if (waiting || lengths()) {
      // A length is converted once the panels are laid out at it.
      const whole = measure()
      if (whole) room.set(whole)
    }
    if (waiting) {
      if (room.peek()) {
        batch(() => {
          for (const each of all) {
            const given = each.pending.peek()
            if (given === undefined) continue
            const own = bounds(each)
            each.size.set(within(own.least, own.most, share(given as ResizableSize) ?? 0))
            each.pending.set(undefined)
          }
        })
      }
    }
    const known = all.filter((each) => each.pending.peek() === undefined)
    // Lengths keep what they were converted to; the shares fill what they leave.
    const kept = known.filter((each) => each.fixed)
    const rest = known.filter((each) => !each.fixed)
    const fixedSum = kept.reduce((sum, each) => sum + each.size.peek(), 0)
    const restSum = rest.reduce((sum, each) => sum + each.size.peek(), 0)
    batch(() => {
      if (rest.length > 0 && restSum > 0 && fixedSum < 100) {
        for (const each of rest) each.size.set((each.size.peek() / restSum) * (100 - fixedSum))
        return
      }
      const total = fixedSum + restSum
      if (total <= 0) return
      for (const each of known) each.size.set((each.size.peek() / total) * 100)
    })
  }

  /**
   * Shares within each panel's bounds, summing to 100: what is over or under is given to or
   * taken from the panels that can move, those that keep a length last.
   */
  function fit(given: readonly number[], all: readonly Panel[]): number[] {
    const limits = all.map((each, at) => {
      const own = bounds(each)
      return folded(each, given[at]!) ? { least: own.folded, most: own.folded } : own
    })
    const next = given.map((each, at) => within(limits[at]!.least, limits[at]!.most, each))
    for (const last of [false, true]) {
      for (let turn = 0; turn < all.length; turn++) {
        const over = 100 - next.reduce((sum, each) => sum + each, 0)
        if (Math.abs(over) < EPSILON) return next
        const movable = all
          .map((_, at) => at)
          .filter(
            (at) =>
              all[at]!.fixed === last &&
              (over > 0 ? next[at]! < limits[at]!.most : next[at]! > limits[at]!.least)
          )
        if (movable.length === 0) break
        const total = movable.reduce((sum, at) => sum + next[at]!, 0)
        for (const at of movable) {
          const part = total > 0 ? (next[at]! / total) * over : over / movable.length
          next[at] = within(limits[at]!.least, limits[at]!.most, next[at]! + part)
        }
      }
    }
    return next
  }

  /** The group was resized: lengths are converted again, and what they changed is shared. */
  function resized() {
    const was = room.peek()
    const whole = measure()
    if (!whole) return
    const all = ordered()
    if (all.some((each) => each.pending.peek() !== undefined)) {
      settle()
      return
    }
    if (was === undefined || Math.abs(whole - was) < 0.5 || !lengths()) {
      room.set(whole)
      return
    }
    const current = all.map((each) => each.size.peek())
    room.set(whole)
    // A panel that keeps a length keeps its pixels; a folded one, its folded size.
    const next = fit(
      all.map((each, at) => {
        if (folded(each, current[at]!)) return bounds(each).folded
        return each.fixed ? (current[at]! * was) / whole : current[at]!
      }),
      all
    )
    if (next.every((each, at) => Math.abs(each - current[at]!) < EPSILON)) return
    setSizes(next, details("group-resize"))
  }

  function setSizes(next: readonly number[], by: ChangeDetails<ResizableSizesChangeReason>) {
    const all = ordered()
    if (next.length !== all.length) return
    const total = next.reduce((sum, each) => sum + each, 0) || 1
    const shares = next.map((each) => (each / total) * 100)
    const current = all.map((each) => each.size.peek())
    props.peek().onSizesChange?.(shares, by)
    if (by.canceled) return
    props.peek().onLayoutChange?.(layoutOf(all, shares), by)
    if (by.canceled) return
    batch(() => all.forEach((each, at) => each.size.set(shares[at]!)))
    all.forEach((each, at) => {
      if (Math.abs(shares[at]! - current[at]!) > EPSILON) each.options().onResize?.(shares[at]!, by)
    })
  }

  /**
   * Gives panel `at` the share `target`, taking it from the panels after it, nearest first, and
   * then from those before, each within its bounds. A folded panel neither gives nor takes.
   */
  function adjust(at: number, target: number, by: ChangeDetails<ResizableSizesChangeReason>) {
    const all = ordered()
    const next = all.map((each) => each.size.peek())
    let rest = target - next[at]!
    const places = all.map((_, n) => n)
    for (const n of [...places.slice(at + 1), ...places.slice(0, at).reverse()]) {
      if (Math.abs(rest) < EPSILON) break
      const other = all[n]!
      if (folded(other, next[n]!)) continue
      const own = bounds(other)
      const moved =
        rest > 0
          ? Math.min(rest, Math.max(0, next[n]! - own.least))
          : -Math.min(-rest, Math.max(0, own.most - next[n]!))
      next[n] = next[n]! - moved
      rest -= moved
    }
    next[at] = target - rest
    if (Math.abs(next[at]! - all[at]!.size.peek()) < EPSILON) return
    setSizes(next, by)
  }

  const placeOf = (key: string) => ordered().findIndex((each) => each.options().id === key)

  function collapseAt(at: number, by: ChangeDetails<ResizableSizesChangeReason>) {
    const panel = ordered()[at]
    if (!panel || folded(panel)) return
    const own = bounds(panel)
    if (!own.collapsible) return
    const was = panel.size.peek()
    adjust(at, own.folded, by)
    if (!by.canceled) panel.restore = was
  }

  function expandAt(at: number, by: ChangeDetails<ResizableSizesChangeReason>) {
    const panel = ordered()[at]
    if (!panel || !folded(panel)) return
    const own = bounds(panel)
    adjust(at, within(own.least, own.most, panel.restore ?? own.least), by)
  }

  /**
   * Moves the bar after panel `at` by `delta` hundredths: one panel grows by what the next gives.
   * Answers what a drag carries to its next move: how far it has pushed a collapsible panel past
   * its least without folding it, or a folded one without opening it.
   */
  function shift(
    at: number,
    delta: number,
    by: ChangeDetails<ResizableSizesChangeReason>,
    carried = 0
  ): number {
    const all = ordered()
    const first = all[at]
    const second = all[at + 1]
    if (!first || !second) return 0
    // What was carried counts only while the bar goes on the same way.
    const want = Math.sign(carried) === Math.sign(delta) ? delta + carried : delta
    const shrinking = want < 0 ? first : second
    const growing = want < 0 ? second : first
    const s = bounds(shrinking)
    const g = bounds(growing)
    const pair = first.size.peek() + second.size.peek()
    const write = (grown: number) => {
      const next = all.map((each) => each.size.peek())
      next[all.indexOf(growing)] = grown
      next[all.indexOf(shrinking)] = pair - grown
      setSizes(next, by)
    }
    if (folded(growing)) {
      // A folded panel opens to its least once it is dragged halfway there.
      if (Math.abs(want) < (g.least - growing.size.peek()) / 2) return want
      if (pair - g.least < s.least) return 0
      write(g.least)
      return 0
    }
    if (s.collapsible && !folded(shrinking)) {
      // Halfway past its least, it folds, when the other can take what it gives.
      if (shrinking.size.peek() - Math.abs(want) <= (s.least + s.folded) / 2) {
        if (pair - s.folded > g.most) return 0
        const was = shrinking.size.peek()
        write(pair - s.folded)
        if (!by.canceled) shrinking.restore = was
        return 0
      }
    }
    // A folded panel goes no smaller than its folded size: it opens only as above.
    const limit = (panel: Panel) => {
      const own = bounds(panel)
      return folded(panel) ? { ...own, least: own.folded } : own
    }
    const a = limit(first)
    const b = limit(second)
    const from = first.size.peek()
    // Within what both allow.
    const to = Math.min(
      Math.min(a.most, pair - b.least),
      Math.max(Math.max(a.least, pair - b.most), from + want)
    )
    // A collapsible panel held at its least keeps what was pushed past it.
    const kept = s.collapsible && !folded(shrinking) ? want - (to - from) : 0
    if (to === from) return kept
    const next = all.map((each) => each.size.peek())
    next[at] = to
    next[at + 1] = pair - to
    setSizes(next, by)
    return kept
  }

  const actions: ResizableActions = {
    collapse(key) {
      collapseAt(placeOf(key), details("imperative-action"))
    },
    expand(key) {
      expandAt(placeOf(key), details("imperative-action"))
    },
    resize(key, size) {
      const at = placeOf(key)
      const panel = ordered()[at]
      const target = share(size)
      if (!panel || target === undefined) return
      const own = bounds(panel)
      adjust(at, within(own.least, own.most, target), details("imperative-action"))
    },
    isCollapsed(key) {
      const panel = ordered()[placeOf(key)]
      return panel ? folded(panel, panel.size.peek()) : false
    },
    getLayout: () => layout.peek(),
    setLayout(given) {
      const next = ordered().map((each) => {
        const key = each.options().id
        return (key === undefined ? undefined : share(given[key])) ?? each.size.peek()
      })
      setSizes(next, details("imperative-action"))
    },
    ...handleOf(state),
  }

  return {
    ...actions,
    sizes,
    layout,
    setSizes,
    mount: () => NOTHING,
    group: {
      props: computed(() => ({
        id,
        "data-orientation": orientation.get(),
        "data-disabled": flag(disabled.get()),
      })),
      attach(element) {
        group = element
        // A caller's hold on the actions while the group is in the page: one given later (a
        // custom element's property, set once the element has begun) or replaced is followed.
        const hold = effect(() => {
          const ref = props.get().actionsRef
          if (!ref) return
          ref.current = actions
          return () => {
            if (ref.current === actions) ref.current = null
          }
        })
        // Lengths follow the group's size; with none, a resize changes nothing.
        const observer =
          typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(resized)
        observer?.observe(element)
        return () => {
          observer?.disconnect()
          hold()
          if (group === element) group = undefined
        }
      },
    },
    panel(options = () => ({})) {
      const own = options()
      const key = own.id
      const given = (key !== undefined ? initial?.[key] : undefined) ?? own.defaultSize
      const parsed = parse(given)
      const length = parsed !== undefined && parsed.unit !== "%"
      const panel: Panel = {
        size: signal(length ? 1 : (parsed?.value ?? 1)),
        options,
        element: undefined,
        pending: signal(length ? `${parsed.value}${parsed.unit}` : undefined),
        fixed: length,
        restore: undefined,
      }
      // Known from when it is made, so a server draws it at its share.
      panels.add(panel)
      return {
        props: computed(() => {
          const size = panel.size.get()
          const waiting = panel.pending.get()
          return {
            id: panel.options().id,
            "data-orientation": orientation.get(),
            "data-collapsed": flag(waiting === undefined && folded(panel, size)),
            // Its share of what the bars leave: the one length the component writes. As one
            // declaration, which a browser and a server write the same. A flex item's minimum is
            // its content's unless it is told otherwise, and wide content would hold the panel
            // past its share: the minimums are part of the share, written with it. A length not
            // yet measured against the group is written as it was given.
            style:
              waiting === undefined
                ? {
                    "--panel-size": String(round(size)),
                    flex: `${round(size)} 1 0px`,
                    "min-width": "0px",
                    "min-height": "0px",
                  }
                : { flex: `0 0 ${waiting}`, "min-width": "0px", "min-height": "0px" },
          }
        }),
        attach(element) {
          panel.element = element
          changed.set(changed.peek() + 1)
          // Once its siblings are in the page too.
          queueMicrotask(settle)
          return () => {
            panel.element = undefined
            panels.delete(panel)
            changed.set(changed.peek() + 1)
            queueMicrotask(settle)
          }
        },
      }
    },
    handle(options = () => ({})) {
      // The panel made just before it: the one it follows, until the page says which it is.
      // A server has no page to ask.
      const made = [...panels].at(-1)
      const element = signal<HTMLElement | undefined>(undefined)
      const dragging = signal(false)
      let drag: { from: number; at: number; carried: number } | undefined

      /** The place of the panel before this bar, among the panels in the page. */
      const index = () => {
        const own = element.peek()
        if (!own) return -1
        const all = ordered()
        let at = -1
        all.forEach((each, n) => {
          if (before(each.element, own) < 0) at = n
        })
        return at
      }
      const off = () => disabled.get() || Boolean(options().disabled)
      const along = (event: PointerEvent) =>
        orientation.peek() === "horizontal" ? event.clientX : event.clientY

      return {
        props: computed(() => {
          changed.get()
          element.get()
          const at = index()
          const panel = at < 0 ? made : ordered()[at]
          const horizontal = orientation.get() === "horizontal"
          // A length not yet measured has no share to say.
          const known = panel !== undefined && panel.pending.get() === undefined
          const own = known ? bounds(panel) : undefined
          return {
            role: "separator",
            // A bar between panels side by side stands.
            "aria-orientation": horizontal ? "vertical" : "horizontal",
            tabindex: off() ? undefined : "0",
            "aria-valuenow": known ? String(Math.round(panel.size.get())) : undefined,
            "aria-valuemin": own
              ? String(Math.round(own.collapsible ? own.folded : own.least))
              : undefined,
            "aria-valuemax": own ? String(Math.round(own.most)) : undefined,
            "aria-disabled": off() ? "true" : undefined,
            "data-orientation": orientation.get(),
            "data-dragging": flag(dragging.get()),
            "data-disabled": flag(off()),
            onPointerDown(event: PointerEvent) {
              if (event.button !== 0 || off()) return
              const place = index()
              if (place < 0) return
              // Not a text selection, and the pointer stays the bar's wherever it goes.
              event.preventDefault()
              const target = event.currentTarget as HTMLElement
              try {
                target.setPointerCapture(event.pointerId)
              } catch {
                // A pointer the browser no longer has: the drag goes on while its moves reach.
              }
              // A pointer's press: focus from a script would draw the keyboard's ring.
              target.focus({ preventScroll: true, focusVisible: false })
              drag = { from: along(event), at: place, carried: 0 }
              dragging.set(true)
            },
            onPointerMove(event: PointerEvent) {
              if (!drag || !group) return
              const box = group.getBoundingClientRect()
              const whole = orientation.peek() === "horizontal" ? box.width : box.height
              if (whole <= 0) return
              let moved = ((along(event) - drag.from) / whole) * 100
              if (
                orientation.peek() === "horizontal" &&
                directionOf(group, around.direction) === "rtl"
              )
                moved = -moved
              drag.from = along(event)
              drag.carried = shift(drag.at, moved, details("drag", event), drag.carried)
            },
            onPointerUp() {
              drag = undefined
              dragging.set(false)
            },
            onPointerCancel() {
              drag = undefined
              dragging.set(false)
            },
            onKeyDown(event: KeyboardEvent) {
              if (off()) return
              const place = index()
              if (place < 0 || !group) return
              if (event.key === "Enter") {
                // The window splitter's Enter folds the panel before the bar, or opens it again;
                // the panel after when only that one can fold.
                const all = ordered()
                const target = [place, place + 1].find(
                  (n) => all[n] !== undefined && bounds(all[n]!).collapsible
                )
                if (target === undefined) return
                event.preventDefault()
                const by = details("keyboard", event)
                if (folded(all[target]!)) expandAt(target, by)
                else collapseAt(target, by)
                return
              }
              const step = props.peek().keyboardStep ?? 10
              const rtl = directionOf(group, around.direction) === "rtl"
              const forward = horizontal ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown"
              const back = horizontal ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp"
              let delta: number | undefined
              if (event.key === forward) delta = step
              else if (event.key === back) delta = -step
              else if (event.key === "Home") delta = -100
              else if (event.key === "End") delta = 100
              if (delta === undefined) return
              event.preventDefault()
              shift(place, delta, details("keyboard", event))
            },
          }
        }),
        attach(target) {
          element.set(target)
          return () => element.set(undefined)
        },
      }
    },
  }
}
