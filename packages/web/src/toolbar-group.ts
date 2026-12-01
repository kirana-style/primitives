import type { Toolbar, ToolbarGroup } from "@kirana-ui/core/toolbar"

import { options } from "./around.ts"

// The part of each `kui-part="group"` element. The parts of a subtree are taken in the page's
// order, and the components inside a toolbar begin after it: a group's part is made before
// anything inside it asks for it.
const groups = new WeakMap<Element, ToolbarGroup>()

/** The part of a toolbar's `kui-part="group"` element, made once. */
export function groupOf(toolbar: Toolbar, element: HTMLElement): ToolbarGroup {
  let group = groups.get(element)
  if (!group) groups.set(element, (group = toolbar.group(options(element))))
  return group
}

/**
 * The toolbar as an item inside one of its groups takes it (disabled while the group is), or
 * the toolbar itself when the item is in none of them.
 */
export function toolbarAt(toolbar: Toolbar, element: Element): Toolbar {
  const group = element.parentElement?.closest('[kui-part="group"]')
  const owner = group?.closest("kui-toolbar") as { controller?: unknown } | null | undefined
  const part = group && owner?.controller === toolbar ? groups.get(group) : undefined
  return part?.toolbar ?? toolbar
}
