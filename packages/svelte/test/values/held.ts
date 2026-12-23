/** A row of a list whose values are objects, as a caller's data gives them. */
export interface Row {
  value: string
  label: string
}

/**
 * How a page holds a root's value: not at all (`own`, the root's `$bindable()` holds it), bound
 * to deep state (`state`, which keeps Svelte's proxy of what it is told), or bound to raw state
 * (`raw`, which keeps what it is told).
 */
export type Hold = "own" | "state" | "raw"

/** What each page of these tests is given. */
export interface Held {
  rows: Row[]
  hold: Hold
  /** Its `onValueChange`, or what the component calls it. */
  told: (value: unknown) => void
  /** Each value a virtualized list's `indexOf` is asked for. */
  asked: (value: unknown) => void
}

export const ROWS: Row[] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
]
