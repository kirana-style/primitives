import { computed, effect, untracked } from "@kirana-ui/core"
import type { Part, ReadonlySignal } from "@kirana-ui/core"

import { partAround, partProps } from "./runtime.ts"

/** What is made for an item's value, made again when the page gives its element another. */
export interface Valued<Made> {
  /** What is made for the value the element has now. */
  readonly made: ReadonlySignal<Made>
  /** Follows the element's `kui-value` while the part is the component's. Returns the stop. */
  mount(): () => void
}

/**
 * What a list's item, or a part inside it, is made from: the `kui-value` of the item's element
 * (the `item` part that `element` is, or is in), read again as the page changes it. A page that
 * keeps its rows by their place (a virtualizer that writes into each element the row that is at
 * its place now, a page that draws again in place) gives an item another value: what was made
 * for the one it had is made again for the new one, as every other adapter's item is, and
 * `following` and `present` hand the element over to it. `make` is given the attribute as it is
 * now, `undefined` when there is none.
 *
 * Mounted before the item's place (`indexed`), it is told of a change first, and it hears
 * `kui-index` too, so it is first whichever of the two the page writes first: a row given
 * another value and another place at once lets go of its old place as the row it was, and the
 * new one takes the new place. A highlight then stays with the place it was on: the row the old
 * place has gone to takes it.
 */
export function valued<Made>(
  element: HTMLElement,
  item: string,
  make: (value: string | undefined) => Made
): Valued<Made> {
  const around = partAround(element, item)
  const heard = around
    ? partProps<{ value?: string | undefined; index?: string | undefined }>(
        around,
        // The place as text: written back as the page wrote it.
        { value: "string", index: "string" },
        {}
      )
    : undefined
  const value = computed(() => {
    heard?.props.get()
    return around?.getAttribute("kui-value") ?? undefined
  })
  return {
    made: computed(() => {
      const now = value.get()
      // What it is made of is not followed: only the attribute is.
      return untracked(() => make(now))
    }),
    mount() {
      if (!heard) return () => {}
      const stop = heard.mount()
      if (around !== element) return stop
      return () => {
        // Taken off (a popup that closes takes its items off), a part puts back the attributes
        // its element had when it was put on, the page's own among them: a value and a place
        // the page wrote since would be lost, and the item would come back as the row it was
        // first. They are written again as the page last wrote them.
        const last = heard.props.peek()
        stop()
        keep(element, "kui-value", last.value)
        keep(element, "kui-index", last.index)
      }
    },
  }
}

/** Writes an attribute as it was last heard, if it says something else now. */
function keep(element: HTMLElement, name: string, heard: string | undefined): void {
  if (element.getAttribute(name) === (heard ?? null)) return
  if (heard === undefined) element.removeAttribute(name)
  else element.setAttribute(name, heard)
}

/**
 * A part that is the one `made` holds now: its props are that part's, and its element moves
 * over to each part made again, the one it was letting go of the element first, as a framework's
 * element does when its component makes the part again.
 */
export function following(made: ReadonlySignal<Part>): Part {
  return {
    props: computed(() => made.get().props.get()),
    attach: (element) =>
      effect(() => {
        const now = made.get()
        return untracked(() => now.attach(element))
      }),
  }
}

/** A part in the page while it is shown and through its exit: an item's indicator. */
interface Present extends Part {
  readonly mounted: ReadonlySignal<boolean>
  mount(): () => void
}

/**
 * A part that comes and goes, made again with its item's value (`valued`): in the page while the
 * one made now is, and that one's effects run while it is the one.
 */
export function present(made: ReadonlySignal<Present>): Present {
  return {
    ...following(made),
    mounted: computed(() => made.get().mounted.get()),
    mount: () =>
      effect(() => {
        const now = made.get()
        return untracked(() => now.mount())
      }),
  }
}

/** Several things a part runs while it is the component's, as one: started in order. */
export const together =
  (...mounts: (() => () => void)[]) =>
  (): (() => void) => {
    const stops = mounts.map((mount) => mount())
    return () => {
      for (const stop of stops.reverse()) stop()
    }
  }
