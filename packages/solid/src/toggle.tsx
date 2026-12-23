import { within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type { TogglePressedChangeReason } from "@kirana-ui/core/reasons"
import { createToggle } from "@kirana-ui/core/toggle"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, booleanAttribute, controller, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"
import { ToggleGroupContext, ToolbarContext } from "./toolbar-context.ts"

export type ToggleProps = PartComponentProps<
  "button",
  StateOf<Vocabulary["toggle"]["root"]>,
  {
    pressed?: boolean | undefined
    defaultPressed?: boolean | undefined
    onPressedChange?:
      | ((pressed: boolean, details: ChangeDetails<TogglePressedChangeReason>) => void)
      | undefined
    disabled?: boolean | "" | undefined
    /**
     * In a toggle group: what the group's value holds while this one is pressed. A toggle with
     * no `value` is not one of the group's toggles: it keeps its own `pressed`, and is still a
     * stop of the group's arrows and disabled with it.
     */
    value?: unknown
  }
>

export function Toggle(props: ToggleProps): JSX.Element {
  const [local, rest] = split(props, [
    "pressed",
    "defaultPressed",
    "onPressedChange",
    "disabled",
    "value",
  ])
  const group = useContext(ToggleGroupContext) ?? undefined
  const toolbar = useContext(ToolbarContext) ?? undefined
  const made = controller(within(createToggle, { group, toolbar }), () => ({
    pressed: local.pressed,
    defaultPressed: local.defaultPressed,
    disabled: booleanAttribute(local.disabled),
    value: local.value,
    onPressedChange: (pressed: boolean, details: ChangeDetails<TogglePressedChangeReason>) =>
      local.onPressedChange?.(pressed, details),
  }))
  return <Part of={made.root} tag="button" {...rest} />
}
