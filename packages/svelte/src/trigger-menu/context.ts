import type { TriggerMenu, TriggerMenuGroup } from "@kirana-ui/core/trigger-menu"
import { getContext, setContext } from "svelte"

const KEY = Symbol("TriggerMenu")
const GROUP = Symbol("TriggerMenuGroup")

export const provide = (controller: TriggerMenu): TriggerMenu => setContext(KEY, controller)

export function useTriggerMenu(): TriggerMenu {
  const controller = getContext<TriggerMenu | undefined>(KEY)
  if (!controller) throw new Error("A TriggerMenu part must be inside <TriggerMenu.Root>")
  return controller
}

export const provideGroup = (group: TriggerMenuGroup): TriggerMenuGroup => setContext(GROUP, group)

/** The group an item is in, if it is in one. */
export const useGroup = (): TriggerMenuGroup | undefined =>
  getContext<TriggerMenuGroup | undefined>(GROUP)
