import { Popover } from "@kirana-ui/solid"
import type { ComponentProps } from "solid-js"

// A trigger of the page's own that spreads its props on the part: its caller's `ref` too.
export function ReachTrigger(props: ComponentProps<typeof Popover.Trigger>) {
  return <Popover.Trigger {...props} />
}
