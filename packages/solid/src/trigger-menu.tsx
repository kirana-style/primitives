import { within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import type {
  TriggerMenuItemSelectReason,
  TriggerMenuOpenChangeReason,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectReason,
} from "@kirana-ui/core/reasons"
import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
import type {
  TriggerMenu as Controller,
  TriggerMenuChangeDetails,
  TriggerMenuChangeNotice,
  TriggerMenuGroup,
  TriggerMenuProps,
} from "@kirana-ui/core/trigger-menu"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Show, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { positioned } from "./popover.tsx"
import type { PositionerOptions } from "./popover.tsx"
import {
  Part,
  Portal as BodyPortal,
  controller,
  fromSignal,
  remade,
  split,
  toSignal,
} from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["triggerMenu"]

const Context = createContext<Controller | null>(null)
const GroupContext = createContext<TriggerMenuGroup | null>(null)

function useTriggerMenu(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A TriggerMenu part must be inside <TriggerMenu.Root>")
  return made
}

export type RootProps = Omit<TriggerMenuProps, "id"> & {
  id?: string | undefined
  children?: JSX.Element
}

/** Holds the menu: its triggers, whether it is open, what was typed after the trigger. */
function Root(props: RootProps): JSX.Element {
  const generated = createUniqueId()
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createTriggerMenu, { direction }), () => ({
    id: props.id ?? generated,
    triggers: props.triggers,
    open: props.open,
    insertText: props.insertText,
    filter: props.filter,
    loop: props.loop,
    autoHighlight: props.autoHighlight,
    onOpenChange: (open: boolean, details: TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>) =>
      props.onOpenChange?.(open, details),
    onQueryChange: (
      query: string,
      details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>
    ) => props.onQueryChange?.(query, details),
    onSelect: (value: string, details: TriggerMenuChangeDetails<TriggerMenuSelectReason>) =>
      props.onSelect?.(value, details),
  }))
  return <Context value={made}>{props.children}</Context>
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>
export type TextareaProps = PartComponentProps<"textarea", StateOf<Parts["textarea"]>>

/** The field on an `<input>`: its text is its own (`value`), as any input's. */
const Input = (props: InputProps) => <Part of={useTriggerMenu().input} tag="input" {...props} />

/** The field on a `<textarea>`: its text is its own (`value`), as any text area's. */
const Textarea = (props: TextareaProps) => (
  <Part of={useTriggerMenu().textarea} tag="textarea" {...props} />
)

export type PortalProps = { children?: JSX.Element }

const Portal = (props: PortalProps) => (
  <BodyPortal mounted={useTriggerMenu().mounted}>{props.children}</BodyPortal>
)

export type PositionerProps = PartComponentProps<
  "div",
  StateOf<Parts["positioner"]>,
  PositionerOptions
>

function Positioner(props: PositionerProps): JSX.Element {
  const made = useTriggerMenu()
  return <Part of={made.positioner} tag="div" {...positioned(props, made.positioning)} />
}

export type PopupProps = PartComponentProps<"div", StateOf<Parts["popup"]>>

const Popup = (props: PopupProps) => <Part of={useTriggerMenu().popup} tag="div" {...props} />

export type EmptyProps = PartComponentProps<"div", StateOf<Parts["empty"]>>

/** Drawn while no item is shown for what was typed after the trigger. */
function Empty(props: EmptyProps): JSX.Element {
  const made = useTriggerMenu()
  const empty = fromSignal(made.empty)
  return (
    <Show when={empty()}>
      <Part of={made.emptyPart} tag="div" {...props} />
    </Show>
  )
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
function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, ["id", "trigger"])
  const generated = createUniqueId()
  const options = toSignal(() => ({ trigger: local.trigger }))
  const group = useTriggerMenu().group(
    untrack(() => local.id) ?? generated,
    () => options.get().trigger
  )
  return (
    <GroupContext value={group}>
      <Part of={group.part} tag="div" {...rest} />
    </GroupContext>
  )
}

export type GroupLabelProps = PartComponentProps<"div", StateOf<Parts["groupLabel"]>>

/** A group's name. Outside a group it is plain text, and names nothing. */
function GroupLabel(props: GroupLabelProps): JSX.Element {
  const part = (useContext(GroupContext) ?? undefined)?.label ?? useTriggerMenu().groupLabel
  return <Part of={part} tag="div" {...props} />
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

/** `label` is what is filtered and written, the item's text when left out. */
function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "disabled",
    "label",
    "keywords",
    "trigger",
    "onSelect",
    "id",
  ])
  const generated = createUniqueId()
  const options = toSignal(() => ({
    disabled: local.disabled,
    label: local.label,
    keywords: local.keywords,
    trigger: local.trigger,
    onSelect: local.onSelect,
    id: local.id ?? generated,
  }))
  const made = useTriggerMenu()
  const group = useContext(GroupContext) ?? undefined
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => local.value,
    (value) => made.item(value, () => options.get(), group)
  )
  return <Part of={part()} tag="div" {...rest} />
}

export const TriggerMenu = {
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
}
