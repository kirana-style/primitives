import type { ChangeNotice } from "@kirana-ui/core"
import type { CommandItemSelectReason } from "@kirana-ui/core/reasons"
import { createCommand } from "@kirana-ui/core/command"
import type { Command, CommandGroup, CommandProps } from "@kirana-ui/core/command"

import { indexed, list, once } from "./around.ts"
import { defineElement, partAround } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"
import { following, together, valued } from "./valued.ts"

const groups = new WeakMap<HTMLElement, CommandGroup>()
let made = 0
const groupOf = (controller: Command, element: HTMLElement | null) =>
  once(groups, element, (group) =>
    controller.group(group.getAttribute("kui-id") ?? `kui-command-group-${++made}`, () =>
      group.hasAttribute("kui-always-render")
    )
  )

/**
 * `<kui-command>` around `kui-part="root"`, an `input` and a `list` of `item`s (`kui-value`, its
 * `kui-label` or its text when left out, `kui-disabled`, `kui-label`, `kui-keywords` with commas between, `kui-id`), in `group`s
 * with a `group-heading` and `separator`s if it has them, and an `empty` part drawn while
 * nothing matches. An item, a group or a separator with `kui-always-render` stays whatever is
 * typed. What is typed filters the list; Enter or a press runs an item. `input-value`,
 * `default-input-value`, `highlighted-value`, `default-highlighted-value`, `loop`,
 * `auto-highlight` (on unless `="false"`), `disabled`; `filter` as a property, `virtualized` as
 * one (the page filters by the text `input-value-change` tells it and draws the rows in view,
 * each `item` with its `kui-index`; every item drawn is shown, and `empty` is drawn while its
 * `count` is 0), and `highlightedValue = null` for none highlighted; it tells `input-value-change`,
 * `highlighted-value-change` (`detail.highlightedValue`) and `select`. A chosen item tells
 * `select` on its own element first (`detail.value`), which does not bubble.
 *
 * The keys and the combobox's ARIA are the `input` part's alone: the arrows move the highlight and
 * Enter chooses while focus is in it (Home and End move the caret in its text), what is typed in it
 * filters the list, and it names the highlighted item to a screen reader. The root hears no key. So
 * a search box of the page's own is that `<input>` with the part on it
 * (`<input kui-part="input" class="search">`), never a plain `<input>` beside it or in its place.
 */
export const tag = defineElement<CommandProps, Command>({
  tag: "kui-command",
  props: {
    "input-value": "string",
    "default-input-value": "string",
    "highlighted-value": "string",
    "default-highlighted-value": "string",
    loop: "boolean",
    "auto-highlight": "boolean",
    disabled: "boolean",
  },
  properties: ["filter", "virtualized"],
  create: (props) => createCommand(props),
  changes: {
    onInputValueChange: { event: "input-value-change", prop: "inputValue" },
    onHighlightedValueChange: { event: "highlighted-value-change", prop: "highlightedValue" },
    onSelect: { event: "select", prop: "value", hold: false },
  },
  parts: {
    root: (controller) => controller.root,
    input: (controller) => controller.input,
    list: (controller) => controller.list,
    empty: (controller) => ({ part: controller.emptyPart, mounted: controller.empty }),
    group: (controller, element) => groupOf(controller, element)?.part,
    "group-heading": (controller, element) =>
      groups.get(partAround(element, "group")!)?.heading ?? controller.heading,
    item(controller, element) {
      const id = element.getAttribute("kui-id") ?? `kui-command-item-${++made}`
      const place = indexed(element)
      const group = groupOf(
        controller,
        element.parentElement && partAround(element.parentElement, "group")
      )
      const options = () => ({
        id,
        ...place.index(),
        ...(element.hasAttribute("kui-disabled") ? { disabled: true } : {}),
        ...(element.hasAttribute("kui-label") ? { label: element.getAttribute("kui-label")! } : {}),
        ...(element.hasAttribute("kui-keywords")
          ? { keywords: list(element.getAttribute("kui-keywords"))! }
          : {}),
        alwaysRender: element.hasAttribute("kui-always-render"),
        onSelect(value: string, details: ChangeNotice<CommandItemSelectReason>) {
          // On the item alone: the command's own `select` is told next, from its element.
          element.dispatchEvent(new CustomEvent("select", { detail: { value, details } }))
        },
      })
      // With no value, it is named by its label or its text.
      const item = valued(element, "item", (value) => controller.item(value, options, group))
      return { part: following(item.made), mount: together(item.mount, place.mount) }
    },
    separator: (controller, element) =>
      controller.separator(() => element.hasAttribute("kui-always-render")),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-command": ElementOf<
      typeof tag,
      {
        "input-value-change": ["onInputValueChange", "inputValue"]
        "highlighted-value-change": ["onHighlightedValueChange", "highlightedValue"]
        select: ["onSelect", "value"]
      }
    >
  }
}
