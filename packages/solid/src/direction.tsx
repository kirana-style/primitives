import { signal } from "@kirana-ui/core"
import type { Direction } from "@kirana-ui/core"
import { createDirection } from "@kirana-ui/core/direction"
import { useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { controller, fromSignal } from "./runtime.tsx"

/** What `DirectionProvider` takes. */
export interface DirectionProviderProps {
  /** The reading direction of what is inside. `ltr` when left out. */
  direction?: Direction | undefined
  children?: JSX.Element
}

/**
 * States the reading direction for the components inside. It draws nothing: set the page's own
 * `dir` attribute with it.
 */
export function DirectionProvider(props: DirectionProviderProps): JSX.Element {
  const made = controller(createDirection, () => ({ direction: props.direction }))
  return <DirectionContext value={made.direction}>{props.children}</DirectionContext>
}

/** The direction the nearest provider states; `ltr` outside one. */
export function useDirection(): () => Direction {
  return fromSignal(useContext(DirectionContext) ?? signal<Direction>("ltr"))
}
