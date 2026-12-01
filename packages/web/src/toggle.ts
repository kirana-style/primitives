import { createToggle } from "@kirana-ui/core/toggle"
import type { ToggleAround, ToggleProps } from "@kirana-ui/core/toggle"
import type { Toolbar } from "@kirana-ui/core/toolbar"

import { defineElement, hostAround } from "./runtime.ts"
import { toolbarAt } from "./toolbar-group.ts"
import type { As, ElementOf } from "./runtime.ts"

type Group = NonNullable<ToggleAround["group"]>

/**
 * `<kui-toggle>` around a `kui-part="root"` button. Inside a `<kui-toggle-group>` it is one of
 * the group's, by its `value` (one with none keeps its own `pressed`); inside a `<kui-toolbar>`, one of its items. `pressed`,
 * `default-pressed`, `disabled`, `value`; it tells `pressed-change`.
 */
export const tag = defineElement({
  tag: "kui-toggle",
  props: { pressed: "boolean", "default-pressed": "boolean", disabled: "boolean", value: "string" },
  create(props, host) {
    // The nearer of the two: a group around a toolbar is not the group of the toolbar's toggles.
    const around = hostAround(host, ["kui-toggle-group", "kui-toolbar"])
    return createToggle(props as never, {
      group: around?.tag === "kui-toggle-group" ? (around.controller as Group) : undefined,
      // In a group of the toolbar's, the group's: disabled while the group is.
      toolbar:
        around?.tag === "kui-toolbar" ? toolbarAt(around.controller as Toolbar, host) : undefined,
    })
  },
  changes: { onPressedChange: { event: "pressed-change", prop: "pressed" } },
  parts: { root: (controller) => controller.root },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-toggle": ElementOf<
      As<typeof tag, ToggleProps>,
      { "pressed-change": ["onPressedChange", "pressed"] }
    >
  }
}
