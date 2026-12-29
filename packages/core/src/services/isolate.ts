import { OVER_MODAL } from "./layers.ts"

/** One layer's hold on the page around it. */
interface Hold {
  /** What the layer is: its element, and what is its own elsewhere in the page. */
  own: readonly Element[]
  /** What it wants inert. */
  taken: Set<Element>
  /** What it would want inert whole, but for something inside that stays live. */
  parted: Set<Element>
}

// The holds there are, in the order they began, and what is inert for them: any other element
// that is inert is the page's own.
const holds: Hold[] = []
const written = new Set<Element>()

const inertByPage = (element: Element) => element.hasAttribute("inert") && !written.has(element)

/** An element and what it is inside of, the outermost first, up to the body. */
function pathOf(element: Element): Element[] {
  const path: Element[] = []
  const { body } = element.ownerDocument
  for (let node: Element | null = element; node && node !== body; node = node.parentElement) {
    path.unshift(node)
  }
  return path
}

function take(hold: Hold, element: Element) {
  if (element.tagName !== "SCRIPT" && !inertByPage(element)) hold.taken.add(element)
}

/** Takes what is beside each element of `path`, but what is in `kept`. */
function takeBeside(hold: Hold, path: readonly Element[], kept: ReadonlySet<Element>) {
  for (const node of path) {
    for (const each of node.parentElement?.children ?? []) if (!kept.has(each)) take(hold, each)
  }
}

/**
 * Leaves an element out of what a layer holds. What is inside an inert element cannot be live: the
 * one that is held around it is let go, and what is beside the way down to it is held instead.
 */
function spare(hold: Hold, element: Element) {
  const path = pathOf(element)
  const from = path.findIndex((each) => hold.taken.has(each))
  if (from < 0 || path.some(inertByPage)) return
  hold.taken.delete(path[from]!)
  for (const each of path.slice(from, -1)) hold.parted.add(each)
  takeBeside(hold, path.slice(from + 1), new Set(path))
}

/**
 * Writes what the holds come to. What the newest layer is inside of is live, whichever layer
 * under it holds that: it was in the page already when the other opened.
 */
function settle() {
  const own = holds[holds.length - 1]?.own ?? []
  const wanted = new Set<Element>()
  for (const { taken } of holds) {
    for (const each of taken) if (!own.some((one) => each.contains(one))) wanted.add(each)
  }
  for (const each of written) {
    if (wanted.has(each)) continue
    written.delete(each)
    each.removeAttribute("inert")
  }
  for (const each of wanted) {
    if (written.has(each)) continue
    written.add(each)
    each.setAttribute("inert", "")
  }
}

/**
 * Makes everything outside `element` inert: no pointer, no focus, hidden from assistive
 * technology. Modality without touching `pointer-events` on the page. `keep` gives what is the
 * layer's own elsewhere in the page (its backdrop). Layers opened later (they are added to the
 * page after this one) are not touched.
 *
 * What speaks over a layer stays live wherever it is in the page, and what is beside it is
 * inert: a live region (`aria-live` but `"off"`, `role="status"`, `role="alert"`, an `output`),
 * a toaster's above all, and an element the page marks with `data-over-modal`.
 */
export function isolate(
  element: HTMLElement,
  keep: () => readonly (Element | null | undefined)[] = () => []
): () => void {
  const all = [element, ...keep()].filter((each): each is Element => Boolean(each?.isConnected))
  // What is inside another of them is live with it.
  const own = all.filter((each) => !all.some((one) => one !== each && one.contains(each)))
  const hold: Hold = { own, taken: new Set(), parted: new Set() }
  const paths = own.map(pathOf)
  const live = new Set(paths.flat())
  for (const path of paths) takeBeside(hold, path, live)
  const root = element.getRootNode() as Document | ShadowRoot
  for (const each of root.querySelectorAll(OVER_MODAL)) spare(hold, each)
  holds.push(hold)
  settle()

  // What comes into the page while it is held: a toast that brings its own live region stays
  // live, and what comes beside one is inert, as in the element that would be held whole.
  const observer = new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const each of addedNodes) {
        if (!(each instanceof Element) || !each.isConnected) continue
        if (each.parentElement && hold.parted.has(each.parentElement)) take(hold, each)
        if (each.matches(OVER_MODAL)) spare(hold, each)
        for (const inner of each.querySelectorAll(OVER_MODAL)) spare(hold, inner)
      }
    }
    settle()
  })
  observer.observe(root, { childList: true, subtree: true })

  return () => {
    const index = holds.indexOf(hold)
    if (index < 0) return
    observer.disconnect()
    holds.splice(index, 1)
    settle()
  }
}
