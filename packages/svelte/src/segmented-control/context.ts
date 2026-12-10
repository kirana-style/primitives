import type { SegmentedControl } from "@kirana-ui/core/segmented-control"
import { getContext, setContext } from "svelte"

const KEY = Symbol("SegmentedControl")

export const provide = (controller: SegmentedControl): SegmentedControl =>
  setContext(KEY, controller)

export function useSegmentedControl(): SegmentedControl {
  const controller = getContext<SegmentedControl | undefined>(KEY)
  if (!controller) throw new Error("A SegmentedControl part must be inside <SegmentedControl.Root>")
  return controller
}
