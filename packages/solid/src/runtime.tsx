import { forElement, mergeProps, sameProps, signal, stateOf, untype } from "@kirana-ui/core"
import type {
  Direction,
  Part as CorePart,
  PartEvent,
  PartProps,
  PartState,
  ReadonlySignal,
} from "@kirana-ui/core"
import {
  Show,
  children,
  createContext,
  createEffect,
  createRenderEffect,
  createMemo,
  createSignal,
  getOwner,
  omit,
  onCleanup,
  onSettled,
  runWithOwner,
  untrack,
  useContext,
} from "solid-js"
import { Dynamic, Portal as SolidPortal, isServer } from "@solidjs/web"
import type { JSX } from "@solidjs/web"
import type { Accessor } from "solid-js"

import { DirectionContext } from "./direction-context.ts"

/**
 * A core signal as a Solid accessor: tracked by whatever calls it. Given an accessor of a signal
 * (one of a part made again as its component's prop changes, `remade`), it follows the signal
 * the accessor gives now, in the same flush.
 */
export function fromSignal<T>(source: ReadonlySignal<T> | Accessor<ReadonlySignal<T>>): () => T {
  if (typeof source === "function") {
    // Boxed, as the bridge's own signal is: what it holds is a function.
    const chosen = createMemo(() => ({ read: fromSignal(source()) }))
    return () => chosen().read()
  }
  // The core changes inside Solid's own work too (a prop it hears, a mount): the write is this
  // bridge's, so it is allowed wherever it happens.
  // Boxed: Solid takes a function given to a signal as a computation.
  const [read, write] = createSignal({ value: source.peek() }, { equals: false, ownedWrite: true })
  if (!isServer) onCleanup(source.subscribe(() => write({ value: source.peek() })))
  return () => read().value
}

/**
 * Hands `write` each value of `read` in the flush where it changed, before the parts that read
 * what it changes are computed: the page is drawn once, from the core's state with the new value.
 * Made before those parts; `write` sets core signals.
 */
export function follow<T>(read: () => T, write: (value: T) => void): void {
  // Computed, not an effect: an effect's write lands once the flush has computed the parts from
  // the core's old state, and they are computed again (Solid's `EFFECT_RELAY_TEAR`), with the
  // caller's own effects run in between on a page half drawn. A memo made before the parts runs
  // before them in the flush, and the core's answer reaches their accessors before they read.
  createMemo(() => {
    const value = read()
    // Outside the memo's scope: what the core does with the value is not this computation's
    // (it may tell the caller, whose handler writes its own state: an avatar's loading status
    // as its `src` changes), and Solid refuses a write made inside one.
    runWithOwner(null, () => write(value))
  })
}

/**
 * A core signal that follows Solid state: the core hears a changed prop in the flush where it
 * changed, before the parts that read the core are drawn.
 */
export function toSignal<T extends Record<string, unknown>>(read: () => T): ReadonlySignal<T> {
  const source = signal(untrack(read), sameProps as (a: T, b: T) => boolean)
  follow(read, (value) => source.set(value))
  return source
}

/**
 * `keys` of a component's props, and the rest of them: both follow the props as they change,
 * and neither reads a prop before it is asked for.
 */
export function split<T extends object, K extends keyof T>(
  props: T,
  keys: readonly K[]
): [Pick<T, K>, Omit<T, K>] {
  const local = {} as Pick<T, K>
  for (const key of keys) {
    Object.defineProperty(local, key, { get: () => props[key], enumerable: true })
  }
  return [
    local,
    omit(props as Record<PropertyKey, unknown>, ...(keys as readonly PropertyKey[])) as Omit<T, K>,
  ]
}

/**
 * What a part's component makes from a prop it follows (an item's `value`): made again when the
 * prop changes, as React's `useMemo` does, so a page that keeps its items by place and gives one
 * another value has it answer for the new one. Made outside the memo's scope and untracked:
 * making it may write the core's state, which may tell the caller, and Solid refuses a write
 * made inside a computation.
 */
export function remade<T, R>(read: () => T, make: (value: T) => R): Accessor<R> {
  return createMemo(() => {
    const value = read()
    return runWithOwner(null, () => untrack(() => make(value))) as R
  })
}

/**
 * Mounts the part an accessor holds now (`remade`) once the page has settled; made again, the
 * one it was stops and the new one starts once the page is drawn from it, as React's effect
 * does.
 */
export function mounting(made: Accessor<{ mount(): () => void }>): void {
  let held: { mount(): () => void } | undefined
  let stop: (() => void) | undefined
  const start = () => {
    const now = untrack(made)
    if (now === held) return
    stop?.()
    held = now
    stop = now.mount()
  }
  onSettled(() => {
    start()
    return () => {
      stop?.()
      held = stop = undefined
    }
  })
  // Its own work, outside the graph: it reads the part it is given when it runs.
  createEffect(made, () => {
    if (held) start()
  })
}

/** A component's controller, made once, following its props. */
export function controller<P extends Record<string, unknown>, C extends { mount(): () => void }>(
  create: (props: ReadonlySignal<P>) => C,
  read: () => P
): C {
  const made = create(toSignal(read))
  onSettled(() => made.mount())
  return made
}

// HTML's boolean attributes, which Solid sets as properties: a part's `""` means "present".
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

/**
 * A part's own prop named for one of its element's boolean attributes (`disabled`), read as the
 * element reads it: Solid's JSX types such an attribute `boolean | ""`, and `""` is the
 * attribute present, so `true`. A wrapper that spreads its element's props onto the part hands
 * it over as it is.
 */
export function booleanAttribute(value: boolean | "" | undefined): boolean | undefined {
  return value === "" || value
}

function toSolid(props: PartProps): PartProps {
  const out: PartProps = {}
  for (const key in props) {
    const value = props[key]
    // Solid's `onFocus` and `onBlur` do not bubble; the core's are the ones that do.
    if (key === "onFocus") out.onFocusIn = value
    else if (key === "onBlur") out.onFocusOut = value
    else out[key] = BOOLEAN.has(key) ? value === "" || value === true : value
  }
  return out
}

/** The elements a part can be drawn as: every tag Solid's JSX knows. */
export type PartTag = keyof JSX.IntrinsicElements

/** What every part takes besides its element's own props. */
type Composition<State> = {
  /**
   * Renders the part as the caller's own element, which spreads the props it is given: what
   * the element writes after the spread wins, so the caller decides. The props carry the
   * part's `ref` and, as `children`, what the part holds: the children it was given, then
   * anything of its own (a control's hidden input), so an element that writes no children of
   * its own holds them, and one that does draws `props().children` among them. `state` reads
   * the part's state (`open`, `side` …, from its `data-*` attributes).
   */
  render?: ((props: () => PartProps, state: () => State) => JSX.Element) | undefined
  /** Another tag for the part's element. */
  as?: PartTag | (string & {}) | undefined
}

export type { PartEvent }

// A handler takes the event with its `preventKiranaHandler()`; anything else is as it was.
type Hearing<Prop> = Prop extends (event: infer Heard) => infer Answer
  ? Heard extends Event
    ? (event: PartEvent<Heard>) => Answer
    : Prop
  : Prop

/**
 * A part's props: its element's own (`Tag`'s attributes, its events with the element as their
 * `currentTarget` and `preventKiranaHandler()` to keep the part's own handler out, a `ref` to
 * that element), `render` and `as`, and the part's `Own` props, which come before the
 * element's of the same name. `State` is what `render` reads: the part's state as the
 * vocabulary defines it.
 */
export type PartComponentProps<Tag extends PartTag = "div", State = PartState, Own = {}> = Own & {
  [
    Name in keyof JSX.IntrinsicElements[Tag] as Name extends keyof Own | keyof Composition<State>
      ? never
      : Name
  ]: Hearing<JSX.IntrinsicElements[Tag][Name]>
} & Omit<Composition<State>, keyof Own>

/** What `<Part>` reads of the props it is given; the rest is the element's. */
type Drawn = {
  of: CorePart
  tag: string
  as?: string
  // Whatever state a part's `render` is typed to read, it is given the part's own.
  render?: (props: () => PartProps, state: () => never) => JSX.Element
  children?: JSX.Element
  [attribute: string]: unknown
}

function handOver(ref: unknown, element: HTMLElement): void {
  if (typeof ref === "function") (ref as (element: HTMLElement) => void)(element)
  else if (Array.isArray(ref)) for (const each of ref) handOver(each, element)
}

/**
 * The element of a part (`of`), or the caller's through `render`, with the caller's props merged under the
 * part's and the part's DOM work attached once the element is in the page. What the part holds
 * is its children here: with `as` they are the element's, and with `render` they are handed to
 * the caller's function as the `children` of its props, so a control drawn as another element
 * keeps the native input a form and a label reach.
 */
export function Part(props: { of: CorePart; tag: string } & Record<string, unknown>): JSX.Element {
  const [local, caller] = split(props as Drawn, ["of", "tag", "as", "render", "children"])
  // The part it is drawn from now: one made again from what its component follows (an item's
  // `value`, `remade`) is another, and the element is drawn from it in the same flush.
  const part = createMemo(() => local.of)
  const own = fromSignal(() => part().props)
  // Solid hands over an element before it is in the page: the part's DOM work (focus, measures,
  // the starting style) waits until the page has settled. It belongs to this component: attached
  // once per element, detached when the component goes. The wait is made here, as the component
  // is drawn, never in the ref: a server hands no element over, and a computation the client
  // alone made would shift the keys hydration finds the server's elements by.
  const owner = getOwner()
  const attachments: { element: HTMLElement; part: CorePart; detach: () => void }[] = []
  let attached: HTMLElement | undefined
  let settled = false
  const begin = (element: HTMLElement) => {
    const now = untrack(part)
    if (attachments.some((each) => each.element === element && each.part === now)) return
    untype(element)
    attachments.push({ element, part: now, detach: now.attach(element) })
  }
  onSettled(() => {
    settled = true
    if (attached) begin(attached)
    return () => {
      for (const each of attachments.splice(0)) each.detach()
    }
  })
  // A part made again: the one it was lets go of its element first, then the new one takes it,
  // once the page is drawn from it, as React's does. Its own work, outside the graph: it reads
  // the part it is given when it runs.
  createEffect(part, () => {
    const now = untrack(part)
    if (!settled || !attached || attachments.every((each) => each.part === now)) return
    for (const each of attachments.splice(0)) each.detach()
    begin(attached)
  })
  const attach = (element: HTMLElement) => {
    if (element === attached) return
    attached = element
    // Another element once the page is up (`as` or `render` changed): it waits for the next
    // settling, when it is in the page.
    if (settled) runWithOwner(owner, () => onSettled(() => begin(element)))
    // The caller's own `ref`: a function, or several in an array (Solid hands a component a
    // function, whatever was written).
    handOver(
      untrack(() => caller.ref),
      element
    )
  }
  const merged = createMemo(() => {
    const theirs: PartProps = {}
    for (const key of Object.keys(caller)) theirs[key] = caller[key]
    // The element's tag, where it is known before it is drawn: `render` draws its own.
    const tag = local.render ? undefined : (local.as ?? local.tag)
    return { ...mergeProps(theirs, toSolid(forElement(own(), theirs, tag))), ref: attach }
  })
  const state = () => stateOf(own())
  return (
    <Show
      when={local.render}
      // Keyed: another function draws the part afresh.
      keyed
      fallback={
        // The tag last: Solid looks a prop up from the last one written, so the tag is found
        // without reading the merged props, and is not worked out again each time they change.
        <Dynamic {...merged()} component={local.as ?? local.tag}>
          {local.children}
        </Dynamic>
      }
    >
      {(render) => {
        // Resolved once: a change of the part's props hands the same nodes over again, and
        // the element keeps them.
        const held = children(() => local.children)
        const handed = createMemo(() => ({ ...merged(), children: held() }))
        return render(handed, state as () => never)
      }}
    </Show>
  )
}

/**
 * Its children as children of `target`, an element drawn elsewhere: with nothing of its own
 * around them (Solid's `Portal` adds marks), so the page is the same as on the other adapters.
 */
export function Into(props: { target: HTMLElement; children?: JSX.Element }): JSX.Element {
  const resolved = children(() => props.children)
  // Before any mount work of the children: their elements are in the page by then.
  createRenderEffect(
    () => [props.target, resolved.toArray()] as const,
    ([target, all]) => {
      const nodes = all.filter((each): each is Node => each instanceof Node)
      for (const node of nodes) target.appendChild(node)
      return () => {
        for (const node of nodes) if (node.parentNode === target) target.removeChild(node)
      }
    }
  )
  return null
}

const PortalContainer = createContext<(() => HTMLElement | null | undefined) | null>(null)

/** What `PortalProvider` takes. */
export interface PortalProviderProps {
  /** Where the popups inside are drawn; the end of `<body>` while it is not given. */
  container?: HTMLElement | null | undefined
  children?: JSX.Element
}

/**
 * Says where every popup inside it is drawn, the popups those open included: an element of
 * the page (a shadow root's host, a full-screen element) in place of `<body>`.
 */
export function PortalProvider(props: PortalProviderProps): JSX.Element {
  return <PortalContainer value={() => props.container}>{props.children}</PortalContainer>
}

/** Its children in a container at the end of the page, while `mounted`. */
export function Portal(props: { mounted: ReadonlySignal<boolean>; children?: JSX.Element }) {
  const shown = fromSignal(untrack(() => props.mounted))
  const container = useContext(PortalContainer)
  return (
    <Show when={shown()}>
      {/* Solid's portal draws no element of its own: the outlet is the same as on the others.
          Its `mount` is typed without `undefined`, which it reads as `<body>`. */}
      <SolidPortal mount={(container?.() ?? undefined) as Element}>
        <div data-kirana-portal="">{props.children}</div>
      </SolidPortal>
    </Show>
  )
}

/**
 * The reading direction a `DirectionProvider` around this component states, as the signal a
 * controller takes (`within(createX, { direction })`); `undefined` outside one, where the
 * controller reads the direction its element is laid out in. For a component of your own: the
 * library's parts read the same.
 */
export function useDirectionAround(): ReadonlySignal<Direction> | undefined {
  return useContext(DirectionContext) ?? undefined
}
