import { within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import type { TriggerMenuItemSelectReason } from "@kirana-ui/core/reasons"
import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
import type {
  TriggerMenu as Controller,
  TriggerMenuChangeDetails,
  TriggerMenuGroup,
  TriggerMenuProps,
} from "@kirana-ui/core/trigger-menu"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useId, useMemo } from "react"
import type { ReactElement, ReactNode } from "react"

import { DirectionContext } from "./direction-context.ts"
import {
  Portal as BodyPortal,
  PartElement,
  parts,
  useController,
  useOptions,
  usePart,
  usePositioning,
  useSignal,
} from "./runtime.tsx"
import type { PartComponentProps, PortalProps, PositionerOptions } from "./runtime.tsx"

export type { PortalProps }

type Parts = Vocabulary["triggerMenu"]

const Context = createContext<Controller | null>(null)
const GroupContext = createContext<TriggerMenuGroup | undefined>(undefined)

function useTriggerMenu(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<TriggerMenu.${part}> must be inside <TriggerMenu.Root>`)
  return controller
}

export type RootProps = Omit<TriggerMenuProps, "id"> & {
  id?: string | undefined
  children?: ReactNode
}

/** Holds the menu: its triggers, whether it is open, what was typed after the trigger. */
function Root({ children, ...props }: RootProps): ReactElement {
  const direction = useContext(DirectionContext) ?? undefined
  const controller = useController(within(createTriggerMenu, { direction }), props)
  return <Context.Provider value={controller}>{children}</Context.Provider>
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>
export type TextareaProps = PartComponentProps<"textarea", StateOf<Parts["textarea"]>>

/** The field on an `<input>`: its text is its own (`value`, `defaultValue`), as any input's. */
const Input = (props: InputProps) => usePart(useTriggerMenu("Input").input, "input", props)

/** The field on a `<textarea>`: its text is its own (`value`, `defaultValue`), as any text area's. */
const Textarea = (props: TextareaProps) =>
  usePart(useTriggerMenu("Textarea").textarea, "textarea", props)

function Portal({ children }: PortalProps): ReactElement | null {
  const mounted = useSignal(useTriggerMenu("Portal").mounted)
  return mounted ? <BodyPortal>{children}</BodyPortal> : null
}

export type PositionerProps = PartComponentProps<
  "div",
  StateOf<Parts["positioner"]>,
  PositionerOptions
>

function Positioner(props: PositionerProps): ReactElement {
  const controller = useTriggerMenu("Positioner")
  return usePart(controller.positioner, "div", usePositioning(controller.positioning, props))
}

export type PopupProps = PartComponentProps<"div", StateOf<Parts["popup"]>>

/** The list of items: a listbox, under the trigger that was typed. */
const Popup = (props: PopupProps) => usePart(useTriggerMenu("Popup").popup, "div", props)

export type EmptyProps = PartComponentProps<"div", StateOf<Parts["empty"]>>

/** Drawn while no item is shown for what was typed after the trigger. */
function Empty(props: EmptyProps): ReactElement | null {
  const controller = useTriggerMenu("Empty")
  const empty = useSignal(controller.empty)
  return empty ? <PartElement of={controller.emptyPart} tag="div" {...props} /> : null
}

export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  {
    id?: string | undefined
    /** The trigger its items answer: they are hidden while another was typed. */
    trigger?: string | undefined
  }
>

/** Items that belong together, named by their `GroupLabel`. Hidden while none is shown. */
function Group({ id, trigger, ...props }: GroupProps): ReactElement {
  const controller = useTriggerMenu("Group")
  const generated = useId()
  const options = useOptions({ trigger })
  const group = useMemo(
    () => controller.group(id ?? generated, () => options.get().trigger),
    [controller, id, generated, options]
  )
  return (
    <GroupContext.Provider value={group}>{usePart(group.part, "div", props)}</GroupContext.Provider>
  )
}

export type GroupLabelProps = PartComponentProps<"div", StateOf<Parts["groupLabel"]>>

/** A group's name. Outside a group it is plain text, and names nothing. */
function GroupLabel(props: GroupLabelProps): ReactElement {
  const lone = useTriggerMenu("GroupLabel").groupLabel
  return usePart(useContext(GroupContext)?.label ?? lone, "div", props)
}

export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    /** What `onSelect` is told; its `label`, or its text, when left out. */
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
    id?: string | undefined
  }
>

function Item({
  value,
  disabled,
  label,
  keywords,
  trigger,
  onSelect,
  id,
  ...props
}: ItemProps): ReactElement {
  const controller = useTriggerMenu("Item")
  const group = useContext(GroupContext)
  const generated = useId()
  const options = useOptions({
    disabled,
    label,
    keywords,
    trigger,
    onSelect,
    id: id ?? generated,
  })
  const part = useMemo(
    () => controller.item(value, () => options.get(), group),
    [controller, value, options, group]
  )
  return usePart(part, "div", props)
}

export const TriggerMenu = /* @__PURE__ */ parts("TriggerMenu", {
  Root,
  Input,
  Textarea,
  Portal,
  Positioner,
  Popup,
  Empty,
  Group,
  GroupLabel,
  Item,
})
