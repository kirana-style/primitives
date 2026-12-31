const TABBABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable]:not([contenteditable=false])",
].join(",")

/** What Tab would stop at inside an element, in the page's order: drawn, and not inert. */
export function tabbables(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (each) => !each.closest("[inert]") && each.getClientRects().length > 0
  )
}

export interface FocusScopeOptions {
  /** Keeps Tab inside the container. */
  trap?: boolean | undefined
  /**
   * What takes focus on entry: the first tabbable (default), the container, an element, or
   * `"none"` when the caller moves it itself.
   */
  initial?: "first" | "container" | "none" | (() => HTMLElement | null | undefined) | undefined
  /** What takes focus back on exit, before what had it when the scope began. */
  restore?: (() => HTMLElement | null | undefined) | undefined
  /** Where focus goes when neither is in the page any more. */
  fallback?: (() => HTMLElement | null | undefined) | undefined
  /** Elements that count as inside though they are elsewhere in the page: what was opened from it. */
  within?: (() => readonly Element[]) | undefined
}

/** Whether an element can take focus now: in the page, drawn, and not inert. */
const reachable = (element: HTMLElement | null | undefined): element is HTMLElement =>
  Boolean(element?.isConnected) &&
  !element!.closest("[inert]") &&
  element!.getClientRects().length > 0

/** Moves focus into `container`, optionally keeps it there, and gives it back. */
export function focusScope(container: HTMLElement, options: FocusScopeOptions = {}): () => void {
  const document = container.ownerDocument
  const previous = document.activeElement as HTMLElement | null

  const initial = options.initial ?? "first"
  const target =
    typeof initial === "function"
      ? initial()
      : initial === "none"
        ? undefined
        : initial === "container"
          ? container
          : (tabbables(container)[0] ?? container)
  if (target === container && !container.hasAttribute("tabindex")) {
    container.setAttribute("tabindex", "-1")
  }
  target?.focus({ preventScroll: true })

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Tab" || event.defaultPrevented) return
    const list = tabbables(container)
    if (list.length === 0) {
      event.preventDefault()
      return
    }
    const first = list[0]!
    const last = list[list.length - 1]!
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === container)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }
  if (options.trap) container.addEventListener("keydown", onKeyDown)

  return () => {
    if (options.trap) container.removeEventListener("keydown", onKeyDown)
    // Only when focus is still inside, or lost to the page: a person who moved it keeps it.
    const active = document.activeElement
    const inside =
      container.contains(active) || options.within?.().some((each) => each.contains(active))
    if (active === document.body || active === null || inside) {
      // A chain, read now: the first that is still there to take it.
      const back = [options.restore?.(), previous, options.fallback?.()].find(reachable)
      back?.focus({ preventScroll: true })
    }
  }
}
