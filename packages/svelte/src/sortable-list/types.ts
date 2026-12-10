import type { SortableListItemOptions, SortableListProps } from "@kirana-ui/core/sortable-list"

import type { HeldText, PartAttributes, Renderless, StateFor } from "../types.ts"

/** It draws nothing: the list, its items and its live region are inside it. */
export type RootProps = Renderless<SortableListProps>

export type ListProps = PartAttributes<"div", StateFor<"sortableList", "list">>

export type ItemProps = PartAttributes<
  "div",
  StateFor<"sortableList", "item">,
  SortableListItemOptions
>

export type HandleProps = PartAttributes<"button", StateFor<"sortableList", "handle">>

/** The live region each step is said in: its text is the list's. */
export type StatusProps = PartAttributes<
  "div",
  StateFor<"sortableList", "status">,
  Record<never, never>,
  HeldText
>
