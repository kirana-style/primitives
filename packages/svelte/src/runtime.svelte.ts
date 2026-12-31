import {
  forElement,
  mergeProps,
  sameProps,
  signal,
  stateOf,
  styleText,
  untype,
} from "@kirana-ui/core"
import type { Part, PartProps, PartState, PartStyle, ReadonlySignal } from "@kirana-ui/core"
import { untrack } from "svelte"
import { createAttachmentKey } from "svelte/attachments"
import { createSubscriber } from "svelte/reactivity"

/** A core signal read as Svelte state: `current` is tracked by whatever reads it. */
export function fromSignal<T>(source: ReadonlySignal<T>): { readonly current: T } {
  const subscribe = createSubscriber((update) => source.subscribe(update))
  return {
    get current() {
      subscribe()
      return source.peek()
    },
  }
}

/**
 * A core signal that follows Svelte state: `read` runs before each update of the page, so the
 * core hears a changed prop before anything is drawn from it.
 */
export function toSignal<T extends Record<string, unknown>>(read: () => T): ReadonlySignal<T> {
  const source = signal(untrack(read), sameProps as (a: T, b: T) => boolean)
  $effect.pre(() => {
    source.set(read())
  })
  return source
}

/**
 * A root's `$bindable()` value as the core is given it: the value it was told, never Svelte's
 * proxy of it. Svelte keeps a plain object or a list written to a `$bindable()` prop, or to the
 * page's bound `$state`, as a deep proxy of it, and the core compares values by identity: handed
 * the proxy, the root would have nothing chosen, and a virtualized list would find no place for
 * it. `read` reads the prop and `write` writes it; `set` writes what the core told and learns
 * what the prop made of it, and `current` is the prop with that proxy given back as the value
 * it was made of. A caller who keeps what it is told (`$state.raw`, a function binding) has its
 * own value handed on as it is.
 */
export function toldValue<T>(
  read: () => T,
  write: (next: T) => void
): { readonly current: T; set(next: T): void } {
  let made: { proxy: T; value: T } | undefined
  return {
    get current() {
      const now = read()
      return made && Object.is(now, made.proxy) ? made.value : now
    },
    set(next) {
      untrack(() => {
        const before = read()
        write(next)
        const now = read()
        // Kept as it was told (a primitive, raw state): nothing to give back.
        if (Object.is(now, next)) made = undefined
        // Something else than it was told, and than it held: Svelte's proxy of it. A prop that
        // still holds what it held has not taken the value (a caller who answers later, or not
        // at all), and that is still what it was.
        else if (!Object.is(now, before) && typeof now === "object" && now !== null)
          made = { proxy: now, value: next }
      })
    },
  }
}

/**
 * A root's `$bindable()` value that is the root's own until its caller gives one. Svelte keeps in
 * the prop what the root writes to it, with nothing bound too, so a value the root has just told
 * says nothing of a caller: `current` is `undefined` for it, and the caller's value once it is
 * another (given from the start, or written to the binding), for as long as there is one.
 */
export function givenValue<T>(
  read: () => T | undefined,
  write: (next: T) => void
): { readonly current: T | undefined; set(next: T): void } {
  let told: { value: T } | undefined
  let given = false
  return {
    get current() {
      const now = read()
      given = now !== undefined && (given || !told || !Object.is(now, told.value))
      return given ? now : undefined
    },
    set(next) {
      told = { value: next }
      write(next)
    },
  }
}

/** A component's controller, made once, following its props. */
export function controller<P extends Record<string, unknown>, C extends { mount(): () => void }>(
  create: (props: ReadonlySignal<P>) => C,
  read: () => P
): C {
  const made = create(toSignal(read))
  $effect(() => untrack(() => made.mount()))
  return made
}

/**
 * What a component makes from a prop it follows (an item's part, from its `value`): made at
 * once, and made again before the page is next drawn when the prop is another, as React's
 * `useMemo` does. A page that keeps its items by place gives an item another value. Not made in
 * a `$derived`: making a part may tell the core, whose answer writes Svelte state, and a derived
 * may not write any. `current` is tracked.
 */
export function remade<T, R>(read: () => T, make: (value: T) => R): { readonly current: R } {
  let from = untrack(read)
  let current = $state.raw(untrack(() => make(from)))
  $effect.pre(() => {
    const next = read()
    if (Object.is(next, from)) return
    from = next
    current = untrack(() => make(next))
  })
  return {
    get current() {
      return current
    },
  }
}

/**
 * Mounts what `remade` holds while the component is in the page: made again, the one it was
 * stops and the new one starts.
 */
export function mounting(made: { readonly current: { mount(): () => void } }): void {
  $effect(() => {
    const now = made.current
    return untrack(() => now.mount())
  })
}

// HTML's boolean attributes, which Svelte sets as properties: a part's `""` means "present".
const BOOLEAN = new Set([
  "hidden",
  "disabled",
  "inert",
  "required",
  "readonly",
  "multiple",
  "checked",
  "novalidate",
])

function toSvelte(props: PartProps): PartProps {
  const out: PartProps = {}
  for (const key in props) {
    const value = props[key]
    if (typeof value === "function") {
      // `onKeyDown` is `onkeydown`; focus and blur are the bubbling ones, as in the core.
      const name = key.slice(2).toLowerCase()
      out[`on${name === "focus" ? "focusin" : name === "blur" ? "focusout" : name}`] = value
    } else if (key === "style" && value) {
      // Svelte writes a style as text.
      out.style = styleText(value as PartStyle)
    } else {
      out[key] = BOOLEAN.has(key) ? value === "" || value === true : value
    }
  }
  return out
}

/**
 * The caller's attachments (`{@attach}`), each a property under a symbol of Svelte's, which the
 * core's merge does not read: it walks the attributes by name.
 */
function attachmentsOf(props: PartProps): Record<symbol, unknown> {
  const out: Record<symbol, unknown> = {}
  for (const key of Object.getOwnPropertySymbols(props)) out[key] = (props as typeof out)[key]
  return out
}

/**
 * What a part's element spreads: the caller's props merged under the part's, the caller's own
 * attachments, and an attachment that runs the part's DOM work. A `child` snippet spreads the same object on its own element,
 * where what the element writes after the spread wins, and is given `state` beside it: the
 * part's state (`open`, `side` …), read from its `data-*` attributes. `tag` is the element's
 * when the part draws its own, and `undefined` for a `child` snippet's.
 */
export function partProps(
  part: () => Part,
  caller: () => PartProps,
  tag?: () => string | undefined
): { readonly current: PartProps; readonly state: PartState } {
  const key = createAttachmentKey()
  const own = $derived(fromSignal(part().props))
  // One function for each part the element is given: Svelte runs an attachment again when it is
  // another, letting the one before go first. A part made again for another value (an item whose
  // page gives it one) takes the same element over, as React's does. The same part keeps the same
  // function: reading the part is read again whenever any of the component's props changes (a
  // field's `value` as one types), and a new function for it would let the part go and take it
  // again, losing what the core keeps of the element.
  let given: Part | undefined
  let attaching: ((element: HTMLElement) => () => void) | undefined
  const attachment = $derived.by(() => {
    const now = part()
    if (now === given && attaching) return attaching
    given = now
    attaching = (element: HTMLElement) =>
      untrack(() => {
        untype(element)
        return now.attach(element)
      })
    return attaching
  })
  const current = $derived({
    ...mergeProps(caller(), toSvelte(forElement(own.current, caller(), tag?.()))),
    ...attachmentsOf(caller()),
    [key]: attachment,
  })
  const state = $derived(stateOf(own.current))
  return {
    get current() {
      return current
    },
    get state() {
      return state
    },
  }
}
