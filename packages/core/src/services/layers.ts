import { signal } from "../reactivity.ts"
import type { Signal } from "../reactivity.ts"

/**
 * The stack of open popups. One `keydown` and one `pointerdown` listener for the whole page,
 * present only while something is open: Escape closes the top layer, a press outside closes
 * every layer it is outside of, down to the first modal one.
 */
export interface Layer {
  element: HTMLElement
  /** What the layer is (`"dialog"`, `"popover"`, `"select"`), for a part counting its own kind. */
  kind: string
  /** Elements that count as inside though they are elsewhere in the page: the trigger. */
  branches?: (() => readonly (Element | null | undefined)[]) | undefined
  /**
   * Blocks what is under it: a press outside goes no further down the stack, and one on what
   * stays usable over it (a live region) is not outside.
   */
  modal?: boolean | undefined
  /**
   * A press outside closes it and does nothing else: what was pressed does not hear it. For a
   * popup that holds the page without making it inert (a modal menu, whose trigger stays live).
   */
  swallow?: (() => boolean) | undefined
  onEscape?: ((event: KeyboardEvent) => void) | undefined
  onOutsidePress?: ((event: PointerEvent) => void) | undefined
}

/**
 * What stays usable over a modal popup: what speaks (a toaster's live region above all), and what
 * the page marks. A `role="log"` is not: a conversation is the page's own content.
 */
export const OVER_MODAL =
  ':is([aria-live],[role="status"],[role="alert"],output):not([aria-live="off"]),[data-over-modal]'

/** Whether an event is from inside what stays usable over a modal popup. */
export const overModal = (event: Event): boolean =>
  event.target instanceof Element && event.target.closest(OVER_MODAL) !== null

const stack: Layer[] = []

/** Changes whenever a layer opens or closes: read it to follow the stack. */
export const layersChanged: Signal<number> = signal(0)

function inside(layer: Layer, target: Node): boolean {
  if (layer.element.contains(target)) return true
  return layer.branches?.().some((each) => each?.contains(target)) ?? false
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented) return
  const top = stack[stack.length - 1]
  if (!top?.onEscape) return
  top.onEscape(event)
}

function onPointerDown(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Node)) return
  // A copy: closing a layer takes it off the stack.
  for (const layer of [...stack].reverse()) {
    if (inside(layer, target)) return
    // Over a modal popup, not outside it: it closes neither that nor what is under it.
    if (layer.modal && overModal(event)) return
    layer.onOutsidePress?.(event)
    if (layer.swallow?.()) return swallow(event)
    if (layer.modal) return
  }
}

/** Keeps a press, and the click it would end in, from what is under the pointer. */
function swallow(event: PointerEvent) {
  const document = (event.target as Node).ownerDocument!
  event.preventDefault()
  event.stopPropagation()
  const stop = (later: Event) => {
    later.preventDefault()
    later.stopPropagation()
  }
  const kinds = ["mousedown", "pointerup", "mouseup", "click"]
  const done = () => {
    for (const kind of kinds) document.removeEventListener(kind, stop, true)
    document.removeEventListener("pointerdown", done, true)
    clearTimeout(timer)
  }
  for (const kind of kinds) document.addEventListener(kind, stop, true)
  // Until the press has ended in its click, or another has begun, or it never does.
  document.addEventListener("click", () => setTimeout(done), { capture: true, once: true })
  document.addEventListener("pointerdown", done, true)
  const timer = setTimeout(done, 1000)
}

/**
 * Puts an open popup on the stack: Escape closes the top one, and a press outside closes each it is
 * outside of, down to the first modal one. Returns the way off the stack.
 */
export function pushLayer(layer: Layer): () => void {
  const document = layer.element.ownerDocument
  if (stack.length === 0) {
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown, true)
  }
  stack.push(layer)
  layersChanged.set(layersChanged.peek() + 1)
  return () => {
    const index = stack.indexOf(layer)
    if (index >= 0) stack.splice(index, 1)
    layersChanged.set(layersChanged.peek() + 1)
    if (stack.length === 0) {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown, true)
    }
  }
}

/** The popup under `element`'s own in the stack: what it was opened from. */
export function layerBelow(element: HTMLElement): HTMLElement | undefined {
  const index = stack.findIndex((each) => each.element === element)
  return index > 0 ? stack[index - 1]!.element : undefined
}

/**
 * The popups opened from inside `element`, and from inside those: what is its own though it is
 * drawn elsewhere in the page. A popup is opened from where its trigger is.
 */
export function layersFrom(element: HTMLElement): HTMLElement[] {
  const own = [element]
  // In the stack's order: a popup is under what was opened from it.
  for (const layer of stack) {
    if (own.includes(layer.element)) continue
    const from = layer.branches?.() ?? []
    if (from.some((branch) => branch && own.some((each) => each.contains(branch)))) {
      own.push(layer.element)
    }
  }
  return own.slice(1)
}

/** How many layers of this kind are open above `element`'s own. */
export function layersAbove(element: HTMLElement, kind: string): number {
  const index = stack.findIndex((each) => each.element === element)
  if (index < 0) return 0
  return stack.slice(index + 1).filter((each) => each.kind === kind).length
}

/** How many layers of this kind are open under `element`'s own; -1 when it is not in the stack. */
export function layersBelow(element: HTMLElement, kind: string): number {
  const index = stack.findIndex((each) => each.element === element)
  if (index < 0) return -1
  return stack.slice(0, index).filter((each) => each.kind === kind).length
}
