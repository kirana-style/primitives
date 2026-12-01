import type { ToggleProps as Props } from "@kirana-ui/core/toggle"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

/**
 * Inside a `<ToggleGroup>`, it is one of the group's toggles: pressed while the group's value
 * holds its `value`, its own `pressed` and `defaultPressed` unread.
 */
export type ToggleProps = PartAttributes<
  "button",
  StateFor<"toggle", "root">,
  Controlled<Omit<Props, "disabled">> & {
    /** Disabled: a press does nothing. */
    disabled?: boolean | null | undefined
  }
>
