import type { ToolbarItemOptions, ToolbarProps } from "@kirana-ui/core/toolbar"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

export type RootProps = PartAttributes<"div", StateFor<"toolbar", "root">, Controlled<ToolbarProps>>

/** A control's own props: `disabled` as its element takes it. */
type ControlOptions = Omit<ToolbarItemOptions, "disabled"> & {
  /** Disables this control. */
  disabled?: boolean | null | undefined
}

export type ButtonProps = PartAttributes<"button", StateFor<"toolbar", "button">, ControlOptions>

export type LinkProps = PartAttributes<"a", StateFor<"toolbar", "link">>

export type InputProps = PartAttributes<"input", StateFor<"toolbar", "input">, ControlOptions>

export type GroupProps = PartAttributes<
  "div",
  StateFor<"toolbar", "group">,
  {
    /** Disables every control inside it, as the root's `disabled` does. */
    disabled?: boolean | undefined
  }
>

export type SeparatorProps = PartAttributes<"div", StateFor<"toolbar", "separator">>
