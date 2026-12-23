import { within } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type { TogglePressedChangeReason } from "@kirana-ui/core/reasons"
import { createToggle } from "@kirana-ui/core/toggle"
import type { ToggleProps as CoreProps } from "@kirana-ui/core/toggle"
import { defineComponent, h, inject } from "vue"
import type { PropType } from "vue"

import {
  BOOLEAN_ATTRIBUTE,
  booleanAttribute,
  controller,
  optional,
  ownValue,
  partComponent,
} from "./runtime.ts"
import type { Changes, PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"
import { TOGGLE_GROUP, TOOLBAR } from "./toolbar-context.ts"

export type ToggleProps = Omit<CoreProps, "onPressedChange" | "disabled"> & {
  /** Disabled: a press does nothing. */
  disabled?: boolean | "true" | "false" | undefined
} & PartComponentProps

export type ToggleEmits = Changes<"pressed", boolean, ChangeDetails<TogglePressedChangeReason>>

/**
 * `v-model:pressed`, or `pressed` with `@pressed-change="(pressed, details) => …"`. Inside a
 * `ToggleGroup`, `value` makes it one of the group's toggles; one with none keeps its own
 * `pressed`.
 */
export const Toggle = defineComponent({
  name: "Toggle",
  inheritAttrs: false,
  props: {
    pressed: optional(Boolean),
    defaultPressed: Boolean,
    disabled: BOOLEAN_ATTRIBUTE,
    value: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
  },
  emits: ["update:pressed", "pressedChange"],
  setup(props, { attrs, slots, emit }) {
    const group = inject(TOGGLE_GROUP, null) ?? undefined
    const toolbar = inject(TOOLBAR, null) ?? undefined
    const made = controller(within(createToggle, { group, toolbar }), () => ({
      pressed: props.pressed,
      defaultPressed: props.defaultPressed,
      disabled: booleanAttribute(props.disabled),
      // In a group: the caller's object, never Vue's proxy of it (`ownValue`).
      value: ownValue(props.value),
      onPressedChange(pressed: boolean, details: ChangeDetails<TogglePressedChangeReason>) {
        emit("pressedChange", pressed, details)
        if (!details.canceled) emit("update:pressed", pressed)
      },
    }))
    const Element = partComponent("ToggleElement", "button", () => made.root)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"button", StatesOf<"toggle">["root"], ToggleProps, ToggleEmits>
