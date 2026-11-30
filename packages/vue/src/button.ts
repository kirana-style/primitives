import { createButton } from "@kirana-ui/core/button"
import type { ButtonProps as CoreProps } from "@kirana-ui/core/button"
import { defineComponent, h } from "vue"

import {
  BOOLEAN_ATTRIBUTE,
  booleanAttribute,
  controller,
  optional,
  partComponent,
} from "./runtime.ts"
import type { PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"

export interface ButtonProps extends Omit<CoreProps, "disabled">, PartComponentProps {
  /** Disabled: a press does nothing. */
  disabled?: boolean | "true" | "false" | undefined
}

/**
 * A `<button>`, or with `as` and `:native-button="false"` another element that acts as one; a
 * link that navigates (`as="a" href="/x"`, `as-child` on an `<a href>`) stays a link.
 */
export const Button = defineComponent({
  name: "Button",
  inheritAttrs: false,
  props: {
    disabled: BOOLEAN_ATTRIBUTE,
    focusableWhenDisabled: Boolean,
    nativeButton: optional(Boolean),
  },
  setup(props, { attrs, slots }) {
    const made = controller(createButton, () => ({
      ...props,
      disabled: booleanAttribute(props.disabled),
    }))
    const Element = partComponent("ButtonElement", "button", () => made.root)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"button", StatesOf<"button">["root"], ButtonProps>
