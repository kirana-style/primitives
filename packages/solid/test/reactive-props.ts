import { createComponent, createSignal } from "solid-js"
import type { Component } from "solid-js"

// Every prop a part is given, read through a signal: what a caller's expression or a design
// system's wrapper (`<Toast.Root {...props} class="toast" />`) hands a part. A part that reads
// one of them in its body, outside a tracking scope and outside `untrack`, makes Solid warn in
// development.
const [version] = createSignal(0)

/** Every part drawn so far, by its name (`Carousel.Item`): what the test held. */
export const drawn = new Set<string>()

function reactiveProps(props: Record<PropertyKey, unknown>): Record<PropertyKey, unknown> {
  const given = {}
  for (const key of Reflect.ownKeys(props)) {
    Object.defineProperty(given, key, {
      enumerable: true,
      get: () => (version(), props[key]),
    })
  }
  return given
}

/** The part, given every prop through a signal. */
function reactivePart(Part: Component<Record<PropertyKey, unknown>>, name: string): Component {
  const Reactive = (props: Record<PropertyKey, unknown>) => {
    drawn.add(name)
    return createComponent(Part, reactiveProps(props))
  }
  Object.defineProperty(Reactive, "name", { value: name })
  return Reactive as Component
}

const isPart = (key: string, value: unknown): value is Component<Record<PropertyKey, unknown>> =>
  typeof value === "function" && /^[A-Z]/.test(key) && !key.endsWith("Context")

/** A component's parts (`Carousel`, named `name`), each given its props through a signal. */
export function reactive<T>(component: T, name: string): T {
  if (typeof component !== "object" || component === null) return component
  return Object.fromEntries(
    Object.entries(component).map(([key, value]) => [
      key,
      isPart(key, value) ? reactivePart(value, `${name}.${key}`) : value,
    ])
  ) as T
}
