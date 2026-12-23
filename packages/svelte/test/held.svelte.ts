/**
 * The props of a page a test draws, as Svelte state: `mount` follows them, so the test changes
 * a page after it is drawn by writing them.
 */
export function held<T extends Record<string, unknown>>(initial: T): T {
  const props = $state(initial)
  return props
}

/** A value's name as its row shows it. */
export const named = (value: string): string => value[0]!.toUpperCase() + value.slice(1)
