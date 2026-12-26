import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type { MessageScroller, MessageScrollerProps } from "@kirana-ui/core/message-scroller"

import { defineElement, partProps } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

/**
 * `<kui-message-scroller>` around `kui-part="root"`, a `viewport` with its `content`, and
 * `button`s that go to the newest message (`kui-direction="top"`: to the first; a page may
 * switch it; `kui-behavior` says how: `auto`, `instant` or `smooth`). It stays at the bottom as
 * content comes, unless the reader has scrolled away. Each message may be an `item`
 * (`kui-value`, its id, which may come after the item is drawn; `kui-anchor` on one that begins
 * a turn, brought to the top when it is added). `initial` (`last-anchor` among its values),
 * `threshold`, `follow`, `scroll-margin`, `peek`, `keep-place`, and the properties `labels`
 * (`{ viewport }`, the words it writes) and `actionsRef`, given `scrollToItem(value, options)`,
 * `scrollToTop(options)` and `scrollToBottom(options)` (its `controller` has them too, and
 * `controller.state`: `currentItem`, `itemsInView`); it tells `at-bottom-change`,
 * `at-top-change`, `current-item-change` (`detail.value`) and `items-in-view-change`
 * (`detail.values`).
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
  properties: ["labels", "actionsRef"],
  create: (props) => createMessageScroller(props),
  changes: {
    onAtBottomChange: { event: "at-bottom-change", prop: "atBottom", hold: false },
    onAtTopChange: { event: "at-top-change", prop: "atTop", hold: false },
    onCurrentItemChange: { event: "current-item-change", prop: "value", hold: false },
    onItemsInViewChange: { event: "items-in-view-change", prop: "values", hold: false },
  },
  parts: {
    root: (controller) => controller.root,
    viewport: (controller) => controller.viewport,
    content: (controller) => controller.content,
    // Read from the element each time, and read again when the page changes them: a message's
    // id may come after it is drawn, and a page may switch a button's way.
    item(controller, element) {
      const changed = partProps(element, { value: "string", anchor: "boolean" }, {})
      return {
        part: controller.item(() => {
          changed.props.get()
          return {
            value: element.getAttribute("kui-value") ?? undefined,
            anchor: element.hasAttribute("kui-anchor"),
          }
        }),
        mount: changed.mount,
      }
    },
    button(controller, element) {
      const changed = partProps(element, { direction: "string", behavior: "string" }, {})
      return {
        part: controller.buttonPart(() => {
          changed.props.get()
          const behavior = element.getAttribute("kui-behavior")
          return {
            direction: element.getAttribute("kui-direction") === "top" ? "top" : "bottom",
            behavior:
              behavior === "instant" || behavior === "smooth" || behavior === "auto"
                ? behavior
                : undefined,
          }
        }),
        mount: changed.mount,
      }
    },
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-message-scroller": ElementOf<
      typeof tag,
      {
        "at-bottom-change": ["onAtBottomChange", "atBottom"]
        "at-top-change": ["onAtTopChange", "atTop"]
        "current-item-change": ["onCurrentItemChange", "value"]
        "items-in-view-change": ["onItemsInViewChange", "values"]
      }
    >
  }
}
