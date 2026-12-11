import type { TriggerMenuChangeDetails, TriggerMenuProps } from "@kirana-ui/core/trigger-menu"
import type { TriggerMenuItemSelectReason } from "@kirana-ui/core/reasons"
import type { Snippet } from "svelte"

import type { PartAttributes, Placement, Renderless, StateFor } from "../types.ts"

/** It draws nothing: `bind:open` is whether the menu shows. The field and the popup are its parts. */
export type RootProps = Renderless<TriggerMenuProps>

/** The field on an `<input>`. It takes what an `<input>` takes, and `bind:value`. */
export type InputProps = PartAttributes<
  "input",
  StateFor<"triggerMenu", "input">,
  {
    /** The text: `bind:value`. */
    value?: string | undefined
  }
>

/** The field on a `<textarea>`. It takes what a `<textarea>` takes, and `bind:value`. */
export type TextareaProps = PartAttributes<
  "textarea",
  StateFor<"triggerMenu", "textarea">,
  {
    /** The text: `bind:value`. */
    value?: string | undefined
  }
>

/** Draws nothing itself: its content at the end of `<body>`, or where a `<PortalProvider>` says. */
export type PortalProps = { children?: Snippet | undefined }

export type PositionerProps = PartAttributes<
  "div",
  StateFor<"triggerMenu", "positioner">,
  Placement
>

export type PopupProps = PartAttributes<"div", StateFor<"triggerMenu", "popup">>

/** Drawn while no item is shown for what was typed after the trigger. */
export type EmptyProps = PartAttributes<"div", StateFor<"triggerMenu", "empty">>

/** Items that belong together, named by their `GroupLabel`. Hidden while none is shown. */
export type GroupProps = PartAttributes<
  "div",
  StateFor<"triggerMenu", "group">,
  {
    id?: string | undefined
    /** The trigger its items answer: they are hidden while another was typed. */
    trigger?: string | undefined
  }
>

export type GroupLabelProps = PartAttributes<"div", StateFor<"triggerMenu", "groupLabel">>

export type ItemProps = PartAttributes<
  "div",
  StateFor<"triggerMenu", "item">,
  {
    /** What `onSelect` is told when the item is chosen; its `label`, or its text, when left out. */
    value?: string | undefined
    /** Disables this item: it cannot be chosen, and the arrows pass over it. */
    disabled?: boolean | undefined
    /** What is filtered, and what is written for it; the item's text when left out. */
    label?: string | undefined
    /** Other words the item answers to. */
    keywords?: readonly string[] | undefined
    /** The trigger it answers: its group's, or every trigger, when left out. */
    trigger?: string | undefined
    /** This item was chosen: told what the root's `onSelect` is told, before it. */
    onSelect?:
      | ((value: string, details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>) => void)
      | undefined
    /** The item's id: the field names the highlighted item by it. One is made when left out. */
    id?: string | undefined
  }
>
