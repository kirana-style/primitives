import { computed } from "@kirana-ui/core"
import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
import type { TriggerMenuItemSelectReason } from "@kirana-ui/core/reasons"
import type {
  TriggerMenu,
  TriggerMenuChangeDetails,
  TriggerMenuGroup,
  TriggerMenuProps,
} from "@kirana-ui/core/trigger-menu"

import { list, once, positioner } from "./around.ts"
import type { Placed } from "./around.ts"
import { defineElement, partAround } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

type Props = Omit<TriggerMenuProps, "triggers"> & {
  /** As the attribute writes them: `triggers="@ /"`. */
  triggers?: string | readonly string[] | undefined
}

const groups = new WeakMap<HTMLElement, TriggerMenuGroup>()
let made = 0
const groupOf = (controller: TriggerMenu, element: HTMLElement | null) =>
  once(groups, element, (group) =>
    controller.group(
      group.getAttribute("kui-id") ?? `kui-trigger-menu-group-${++made}`,
      () => group.getAttribute("kui-trigger") ?? undefined
    )
  )

/**
 * `<kui-trigger-menu triggers="@ /">` around its field, a `kui-part="input"` on an `<input>` or
 * a `kui-part="textarea"` on a `<textarea>`, and a `portal`, drawn at the end of the page while
 * the menu is open, holding a `positioner` (`kui-side`, `kui-align`, `kui-side-offset` and the
 * like) around the `popup` with its `item`s (`kui-value`, `kui-label` or its text when left out,
 * `kui-disabled`, `kui-keywords` with commas between, `kui-trigger` for the trigger it answers,
 * `kui-id`), in `group`s (`kui-trigger`) with a `group-label` if it has them, and an `empty`
 * part drawn while nothing matches. `triggers` (with spaces between; `@` when left out), `open`,
 * `loop` (on unless `="false"`), `auto-highlight` (on unless `="false"`); `filter` and
 * `insertText` as properties. It tells `open-change`, `query-change` (`detail.query`) and
 * `select` (`detail.value`); a chosen item tells `select` on its own element first, which does
 * not bubble. The field's own `select`, as text is selected in it, comes up through the element
 * too: a listener asks `event.target` which it heard.
 */
export const tag = defineElement<Props & { id: string }, TriggerMenu>({
  tag: "kui-trigger-menu",
  props: {
    triggers: "string",
    open: "boolean",
    loop: "boolean",
    "auto-highlight": "boolean",
  },
  properties: ["filter", "insertText"],
  create: (props) =>
    createTriggerMenu(
      computed(() => {
        const own = props.get()
        const given = own.triggers
        const triggers = typeof given === "string" ? given.split(/\s+/).filter(Boolean) : given
        return { ...own, triggers }
      })
    ),
  changes: {
    onOpenChange: { event: "open-change", prop: "open" },
    onQueryChange: { event: "query-change", prop: "query", hold: false },
    onSelect: { event: "select", prop: "value", hold: false },
  },
  parts: {
    input: (controller) => controller.input,
    textarea: (controller) => controller.textarea,
    positioner,
    popup: (controller) => controller.popup,
    empty: (controller) => ({ part: controller.emptyPart, mounted: controller.empty }),
    group: (controller, element) => groupOf(controller, element)?.part,
    "group-label": (controller, element) =>
      groups.get(partAround(element, "group")!)?.label ?? controller.groupLabel,
    item(controller, element) {
      const id = element.getAttribute("kui-id") ?? `kui-trigger-menu-item-${++made}`
      return controller.item(
        element.getAttribute("kui-value") ?? undefined,
        () => ({
          id,
          ...(element.hasAttribute("kui-disabled") ? { disabled: true } : {}),
          ...(element.hasAttribute("kui-label")
            ? { label: element.getAttribute("kui-label")! }
            : {}),
          ...(element.hasAttribute("kui-keywords")
            ? { keywords: list(element.getAttribute("kui-keywords"))! }
            : {}),
          ...(element.hasAttribute("kui-trigger")
            ? { trigger: element.getAttribute("kui-trigger")! }
            : {}),
          onSelect(value: string, details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>) {
            // On the item alone: the menu's own `select` is told next, from its element.
            element.dispatchEvent(new CustomEvent("select", { detail: { value, details } }))
          },
        }),
        groupOf(controller, element.parentElement && partAround(element.parentElement, "group"))
      )
    },
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-trigger-menu": ElementOf<
      typeof tag,
      {
        "open-change": ["onOpenChange", "open"]
        "query-change": ["onQueryChange", "query"]
        select: ["onSelect", "value"]
      }
    > &
      Placed
  }
}
