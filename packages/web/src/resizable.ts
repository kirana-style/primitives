import { createResizable } from "@kirana-ui/core/resizable"
import type { Resizable, ResizableProps, ResizableSize } from "@kirana-ui/core/resizable"

import { defineElement } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

/** A size from an attribute: a number in hundredths of the group, or a length (`200px`). */
const size = (element: HTMLElement, name: string) => {
  const text = element.getAttribute(name)?.trim()
  if (text === undefined || text === "") return {}
  const key = name.slice(4).replace(/-./g, (at) => at[1]!.toUpperCase())
  return { [key]: /^-?\d*\.?\d+$/.test(text) ? +text : (text as ResizableSize) }
}

/**
 * `<kui-resizable>` around `kui-part="group"`, its `panel`s (`kui-id`, `kui-default-size`,
 * `kui-min-size`, `kui-max-size`, `kui-collapsed-size` as numbers in shares of a hundred or as
 * lengths, `200px`, and `kui-collapsible`; each tells `panel-resize` on its own element)
 * and a `handle` between two (`kui-disabled`). `orientation`, `keyboard-step`, `disabled`; the
 * properties `defaultLayout` and `actionsRef`; it tells `sizes-change` and `layout-change`.
 * `actionsRef` is given the actions, `collapse(id)`, `expand(id)`, `resize(id, size)` …, and its
 * `controller` has them too.
 */
export const tag = defineElement<ResizableProps, Resizable>({
  tag: "kui-resizable",
  props: { orientation: "string", "keyboard-step": "number", disabled: "boolean" },
  properties: ["defaultLayout", "actionsRef"],
  create: (props) => createResizable(props),
  changes: {
    onSizesChange: { event: "sizes-change", prop: "sizes", hold: false },
    onLayoutChange: { event: "layout-change", prop: "layout", hold: false },
  },
  parts: {
    group: (controller) => controller.group,
    panel: (controller, element) =>
      controller.panel(() => ({
        ...(element.hasAttribute("kui-id") ? { id: element.getAttribute("kui-id")! } : {}),
        ...size(element, "kui-default-size"),
        ...size(element, "kui-min-size"),
        ...size(element, "kui-max-size"),
        ...size(element, "kui-collapsed-size"),
        ...(element.hasAttribute("kui-collapsible") ? { collapsible: true } : {}),
        onResize: (value, details) =>
          element.dispatchEvent(
            new CustomEvent("panel-resize", { detail: { size: value, details } })
          ),
      })),
    handle: (controller, element) =>
      controller.handle(() => (element.hasAttribute("kui-disabled") ? { disabled: true } : {})),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-resizable": ElementOf<
      typeof tag,
      {
        "sizes-change": ["onSizesChange", "sizes"]
        "layout-change": ["onLayoutChange", "layout"]
      }
    >
  }
}
