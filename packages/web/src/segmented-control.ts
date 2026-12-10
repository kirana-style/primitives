import { createSegmentedControl } from "@kirana-ui/core/segmented-control"
import type { SegmentedControlProps } from "@kirana-ui/core/segmented-control"

import { fieldAround } from "./around.ts"
import { defineElement } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

const options = (element: HTMLElement) => () => ({
  disabled: element.hasAttribute("kui-disabled") || undefined,
  // The id of the item's native radio: a `<label for>` names it.
  id: element.getAttribute("kui-id") ?? undefined,
})

/**
 * `<kui-segmented-control>` around `kui-part="root"`, with an `indicator` inside it and an
 * `item` for each `value`. An item draws the hidden native radio a form and a label reach; an
 * item's `kui-id` is that radio's id, which a `<label for>` names. `value`, `default-value`,
 * `disabled`, `read-only`, `required`, `name`, `form`, `orientation`, `loop-focus`; it tells
 * `value-change`.
 */
export const tag = defineElement<
  SegmentedControlProps<string>,
  ReturnType<typeof createSegmentedControl<string>>
>({
  tag: "kui-segmented-control",
  props: {
    value: "string",
    "default-value": "string",
    disabled: "boolean",
    "read-only": "boolean",
    required: "boolean",
    name: "string",
    form: "string",
    orientation: "string",
    "loop-focus": "boolean",
  },
  create: (props, host) => createSegmentedControl<string>(props, { field: fieldAround(host) }),
  changes: { onValueChange: { event: "value-change", prop: "value" } },
  parts: {
    root: (controller) => controller.root,
    indicator: (controller) => controller.indicator,
    item: (controller, element) => ({
      part: controller.item(element.getAttribute("kui-value") ?? "", options(element)),
      inner: controller.itemInput(element.getAttribute("kui-value") ?? "", options(element)),
    }),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-segmented-control": ElementOf<typeof tag, { "value-change": ["onValueChange", "value"] }>
  }
}
