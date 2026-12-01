import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type { MessageScroller, MessageScrollerProps } from "@kirana-ui/core/message-scroller"

import { defineElement } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

/**
 * `<kui-message-scroller>` around `kui-part="root"`, a `viewport` with its `content`, and
 * `button`s that go to the newest message (`kui-direction="top"`: to the first). It stays at the
 * bottom as content comes, unless the reader has scrolled away. Each message may be an `item`
 * (`kui-value`, its id; `kui-anchor` on one that begins a turn, brought to the top when it is
 * added). `initial` (`last-anchor` among its values), `threshold`, `follow`, `scroll-margin`,
 * `peek`, `keep-place`, and the property `actionsRef`, given `scrollToItem(value)`,
 * `scrollToTop()` and `scrollToBottom()` (its `controller` has them too); it tells
 * `at-bottom-change` and `at-top-change`.
 */
export const tag = defineElement<MessageScrollerProps, MessageScroller>({
  tag: "kui-message-scroller",
  props: {
    initial: "string",
    threshold: "number",
    follow: "boolean",
    "scroll-margin": "number",
    peek: "number",
    "keep-place": "boolean",
  },
  properties: ["actionsRef"],
  create: (props) => createMessageScroller(props),
  changes: {
    onAtBottomChange: { event: "at-bottom-change", prop: "atBottom", hold: false },
    onAtTopChange: { event: "at-top-change", prop: "atTop", hold: false },
  },
  parts: {
    root: (controller) => controller.root,
    viewport: (controller) => controller.viewport,
    content: (controller) => controller.content,
    item: (controller, element) =>
      controller.item(element.getAttribute("kui-value") ?? undefined, () => ({
        anchor: element.hasAttribute("kui-anchor"),
      })),
    button: (controller, element) =>
      controller.buttonTo(element.getAttribute("kui-direction") === "top" ? "top" : "bottom"),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-message-scroller": ElementOf<
      typeof tag,
      {
        "at-bottom-change": ["onAtBottomChange", "atBottom"]
        "at-top-change": ["onAtTopChange", "atTop"]
      }
    >
  }
}
