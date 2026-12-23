import type { NavigationMenu, NavigationMenuItem } from "@kirana-ui/core/navigation-menu"
import { getContext, setContext } from "svelte"

const KEY = Symbol("NavigationMenu")
const ITEM = Symbol("NavigationMenuItem")

export const provide = (controller: NavigationMenu): NavigationMenu => setContext(KEY, controller)

/** The menu a root is inside, if any: a menu in another's content is nested. */
export const outer = (): NavigationMenu | undefined => getContext<NavigationMenu | undefined>(KEY)

export function useNavigation(): NavigationMenu {
  const controller = getContext<NavigationMenu | undefined>(KEY)
  if (!controller) throw new Error("A NavigationMenu part must be inside <NavigationMenu.Root>")
  return controller
}

/** An item as it is now: made again when its `value` changes. */
export type HeldItem = { readonly current: NavigationMenuItem }

export const provideItem = (item: HeldItem): HeldItem => setContext(ITEM, item)

export function useItem(): HeldItem {
  const item = getContext<HeldItem | undefined>(ITEM)
  if (!item) throw new Error("A NavigationMenu part must be inside <NavigationMenu.Item>")
  return item
}
