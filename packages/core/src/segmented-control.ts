import type { DirectionAround } from "./direction.ts"
import type { Field } from "./field.ts"
import type { ChangeDetails, Part } from "./part.ts"
import { createRadioGroup } from "./radio-group.ts"
import type { RadioGroupProps, RadioItemOptions } from "./radio-group.ts"
import type { SegmentedControlValueChangeReason } from "./reasons.ts"
import { computed, effect, signal } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { clearGeometry, setGeometry } from "./services/geometry.ts"
import type { Orientation } from "./services/roving.ts"
import type { ActivationDirection } from "./tabs.ts"

export interface SegmentedControlProps<Value = unknown> extends RadioGroupProps<Value> {
  id: string
  /** The chosen item's value; `null` is "none". */
  value?: Value | null | undefined
  /** The value it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: Value | null | undefined
  /** `null` only when a form's reset takes the control back to "none". */
  onValueChange?:
    | ((value: Value | null, details: ChangeDetails<SegmentedControlValueChangeReason>) => void)
    | undefined
  /** Disables every item: none can take focus or be chosen. */
  disabled?: boolean | undefined
  /** Shown as it is, focusable, not changeable: the arrows move focus and choose nothing. */
  readOnly?: boolean | undefined
  /** Needed: in a `Field`, choosing none is then invalid. */
  required?: boolean | undefined
  /** With a name, the chosen value is submitted with the form around the control. */
  name?: string | undefined
  /** The id of the form the control belongs to, when it is not inside it. */
  form?: string | undefined
  /**
   * Whether the items are laid out across (the default) or down. The arrows of both axes move
   * between them either way, as between native radios; it is said to assistive technology and
   * to a design, and it is the axis the indicator's move is told along.
   */
  orientation?: Orientation | undefined
  /** Whether the arrows go round from the last item to the first. Default: they do. */
  loopFocus?: boolean | undefined
}

export interface SegmentedControlItemOptions extends RadioItemOptions {
  /** Disables this item: it cannot be chosen, and the arrows pass it. */
  disabled?: boolean | undefined
  /** The id of the item's native radio, unique in the page: a `<label for>` names it. */
  id?: string | undefined
}

export interface SegmentedControl<Value = unknown> {
  readonly value: ReadonlySignal<Value | null>
  setValue(value: Value, details: ChangeDetails): void
  mount(): () => void
  readonly root: Part
  item(value: Value, options?: () => SegmentedControlItemOptions): Part
  /** The native radio inside an item, hidden: it is what a form and a label know. */
  itemInput(value: Value, options?: () => SegmentedControlItemOptions): Part
  /** The mark behind the chosen item: it carries that item's place and size. */
  readonly indicator: Part
}

const SIDES = ["left", "right", "top", "bottom", "width", "height"] as const
type Box = Record<(typeof SIDES)[number], number>

/**
 * A measure on the browser's own grain. A browser lays a box out in sixty-fourths of a pixel
 * (Chromium and WebKit, which drop what is left over) or sixtieths (Firefox), and every edge of
 * either lies on a nine-hundred-and-sixtieth (both divide it). Rounded to that, a measure is the
 * edge as laid out: coarser, an edge that lay on a sixty-fourth was written short of it and
 * drawn a sixty-fourth from the item; finer, the noise of the browser's own arithmetic stayed,
 * which differs with where the page puts the control (80.633347 on one page, 80.633331 on
 * another, for 80 and 38 sixtieths).
 */
const GRAIN = 960
const round = (length: number) => Math.round(length * GRAIN) / GRAIN

/**
 * An element's border box as laid out, before any transform. The style says it, but to six
 * figures (`40.4844px` for a box of 40.484375); the box drawn says it exactly, but scaled by a
 * transform. Where the two agree to what the style leaves out, the drawn one is taken.
 */
function laidOut(
  element: HTMLElement,
  style: CSSStyleDeclaration,
  axis: "width" | "height",
  drawn: number
) {
  let given = Number.parseFloat(style[axis])
  // An inline element has no CSS size: its box is all there is.
  if (Number.isNaN(given)) given = axis === "width" ? element.offsetWidth : element.offsetHeight
  else if (style.boxSizing !== "border-box") {
    const [start, end] = axis === "width" ? ["left", "right"] : ["top", "bottom"]
    const length = (name: string) => Number.parseFloat(style.getPropertyValue(name)) || 0
    given +=
      length(`padding-${start}`) +
      length(`padding-${end}`) +
      length(`border-${start}-width`) +
      length(`border-${end}-width`)
  }
  return Math.abs(drawn - given) <= Math.max(0.01, given * 1e-5) ? drawn : given
}

/**
 * Where an item lies in the root, from the root's padding box: what an indicator placed
 * `absolute` in a `relative` root is placed by. Its own size is its laid-out one, and its place
 * is read from its centre, which a transform of its own about its centre (a press that scales
 * it) does not move; a transform around the root (a scaled page) is taken back out.
 */
function boxOf(item: HTMLElement, root: HTMLElement): Box {
  const view = root.ownerDocument.defaultView!
  const outer = root.getBoundingClientRect()
  const inner = item.getBoundingClientRect()
  const rootStyle = view.getComputedStyle(root)
  const itemStyle = view.getComputedStyle(item)
  const rootWidth = laidOut(root, rootStyle, "width", outer.width)
  const rootHeight = laidOut(root, rootStyle, "height", outer.height)
  const scaleX = rootWidth > 0 && outer.width > 0 ? outer.width / rootWidth : 1
  const scaleY = rootHeight > 0 && outer.height > 0 ? outer.height / rootHeight : 1
  const width = laidOut(item, itemStyle, "width", inner.width / scaleX)
  const height = laidOut(item, itemStyle, "height", inner.height / scaleY)
  const border = (side: string) =>
    Number.parseFloat(rootStyle.getPropertyValue(`border-${side}-width`)) || 0
  const left =
    (inner.left + inner.width / 2 - outer.left) / scaleX -
    width / 2 -
    border("left") +
    root.scrollLeft
  const top =
    (inner.top + inner.height / 2 - outer.top) / scaleY -
    height / 2 -
    border("top") +
    root.scrollTop
  // Measured to the end of what scrolls, where the root scrolls; to its padding box otherwise.
  const across =
    root.scrollWidth > root.clientWidth
      ? root.scrollWidth
      : rootWidth - border("left") - border("right")
  const down =
    root.scrollHeight > root.clientHeight
      ? root.scrollHeight
      : rootHeight - border("top") - border("bottom")
  return {
    left,
    right: across - left - width,
    top,
    bottom: down - top - height,
    width,
    height,
  }
}

/** Which way the chosen item moved on the screen, along the control's axis. */
function moved(from: Element, to: Element, orientation: Orientation): ActivationDirection {
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  if (orientation === "vertical") return b.top === a.top ? "none" : b.top > a.top ? "down" : "up"
  return b.left === a.left ? "none" : b.left > a.left ? "right" : "left"
}

/**
 * One choice among a few, drawn as joined buttons with a mark that moves to the chosen one. It
 * is a radio group (`role="radiogroup"`, each item a `radio` holding a hidden native radio), so
 * a form, a Field, a label, the keyboard and assistive technology meet the radio group's
 * behaviour; on top of it, an orientation, and an indicator that carries the chosen item's box
 * as CSS variables.
 */
export function createSegmentedControl<Value = unknown>(
  props: ReadonlySignal<SegmentedControlProps<Value>>,
  around: { field?: Field | undefined } & DirectionAround = {}
): SegmentedControl<Value> {
  const group = createRadioGroup<Value>(props, {
    ...around,
    loop: () => props.peek().loopFocus ?? true,
  })
  const orientation = computed<Orientation>(() => props.get().orientation ?? "horizontal")
  const direction = signal<ActivationDirection>("none")
  // The items in the page, by value, and the root they lie in: what the indicator measures.
  const elements = new Map<Value, HTMLElement>()
  const items = signal<ReadonlySet<HTMLElement>>(new Set())
  const root = signal<HTMLElement | undefined>(undefined)

  const shared = () => ({
    "data-orientation": orientation.get(),
    "data-activation-direction": direction.get(),
  })

  return {
    value: group.value,
    setValue: group.setValue,
    mount: group.mount,
    root: {
      props: computed(() => ({
        ...group.root.props.get(),
        "aria-orientation": orientation.get(),
        ...shared(),
      })),
      attach(element) {
        root.set(element)
        const detach = group.root.attach(element)
        // Which way a new choice lies from the one before, however it was made: a press, a key,
        // a form's reset, a caller who holds the value. Read from the page, so known only there.
        let before = group.value.peek()
        const follow = effect(() => {
          const now = group.value.get()
          if (Object.is(now, before)) return
          const from = before === null ? undefined : elements.get(before)
          const to = now === null ? undefined : elements.get(now)
          before = now
          direction.set(from && to ? moved(from, to, orientation.peek()) : "none")
        })
        return () => {
          follow()
          detach()
          if (root.peek() === element) root.set(undefined)
        }
      },
    },
    item(item, options) {
      const part = group.item(item, options)
      return {
        props: computed(() => ({
          ...part.props.get(),
          "data-orientation": orientation.get(),
        })),
        attach(element) {
          elements.set(item, element)
          items.set(new Set([...items.peek(), element]))
          const detach = part.attach(element)
          return () => {
            detach()
            if (elements.get(item) === element) elements.delete(item)
            const left = new Set(items.peek())
            left.delete(element)
            items.set(left)
          }
        },
      }
    },
    itemInput: (item, options) => group.itemInput(item, options),
    indicator: {
      props: computed(() => ({ role: "presentation", ...shared() })),
      attach(element) {
        const measure = () => {
          const within = root.peek()
          const current = group.value.peek()
          const item = current === null ? undefined : elements.get(current)
          if (!within || !item?.isConnected || !within.contains(item)) {
            // Nothing chosen, or not in the page: no box, and a design drawn by the variables
            // draws nothing.
            for (const side of SIDES) clearGeometry(element, `--checked-item-${side}`)
            return
          }
          // A root that is not drawn (a closed panel kept in the page) has nothing to measure:
          // what was measured stays, and its size coming back is heard.
          if (within.getClientRects().length === 0) return
          const box = boxOf(item, within)
          for (const side of SIDES)
            setGeometry(element, `--checked-item-${side}`, `${round(box[side])}px`)
        }
        const view = element.ownerDocument.defaultView
        // The root resizing moves every item; any item resizing (a heavier font once it is
        // chosen, written by the framework a moment after the value changes) can move the
        // chosen one.
        const observer = view?.ResizeObserver ? new view.ResizeObserver(measure) : undefined
        const watched = new Set<Element>()
        const stop = effect(() => {
          const within = root.get()
          const now = new Set<Element>(items.get())
          if (within) now.add(within)
          group.value.get()
          orientation.get()
          for (const each of watched) {
            if (now.has(each)) continue
            observer?.unobserve(each)
            watched.delete(each)
          }
          for (const each of now) {
            if (watched.has(each)) continue
            observer?.observe(each)
            watched.add(each)
          }
          // Once the parts attached in this pass are all there.
          queueMicrotask(measure)
        })
        return () => {
          stop()
          observer?.disconnect()
        }
      },
    },
  }
}
