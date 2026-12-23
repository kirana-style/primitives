import type { ChangeDetails, ChangeNotice, ListCollection, StateOf } from "@kirana-ui/core"
import type {
  CommandHighlightedValueChangeReason,
  CommandInputValueChangeReason,
  CommandItemSelectReason,
} from "@kirana-ui/core/reasons"
import { createCommand } from "@kirana-ui/core/command"
import type { CommandGroup, CommandProps, Command as Controller } from "@kirana-ui/core/command"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Show, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, controller, fromSignal, remade, toSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["command"]

const Context = createContext<Controller | null>(null)
const GroupContext = createContext<CommandGroup | null>(null)

function useCommand(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Command part must be inside <Command.Root>")
  return made
}

export type RootProps = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  {
    inputValue?: string | undefined
    defaultInputValue?: string | undefined
    onInputValueChange?:
      | ((value: string, details: ChangeDetails<CommandInputValueChangeReason>) => void)
      | undefined
    /** An item was chosen. It takes the place of the element's own `select` event. */
    onSelect?: ((value: string, details: ChangeNotice<CommandItemSelectReason>) => void) | undefined
    /** The highlighted item's value, held by the caller; `null` for none. */
    highlightedValue?: string | null | undefined
    /** The item highlighted from the start, when the caller does not hold it. */
    defaultHighlightedValue?: string | null | undefined
    /** Heard as the highlight moves, told `null` when no item is highlighted. */
    onHighlightedValueChange?:
      | ((
          value: string | null,
          details: ChangeDetails<CommandHighlightedValueChangeReason>
        ) => void)
      | undefined
    filter?: CommandProps["filter"]
    loop?: boolean | undefined
    /** Whether the first item shown is highlighted from the start. Default: `true`. */
    autoHighlight?: boolean | undefined
    disabled?: boolean | undefined
    /**
     * Every row, when only some are in the page: each item is then given its `index`, and the
     * caller filters.
     */
    virtualized?: ListCollection | undefined
    id?: string | undefined
  }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, [
    "inputValue",
    "defaultInputValue",
    "onInputValueChange",
    "onSelect",
    "highlightedValue",
    "defaultHighlightedValue",
    "onHighlightedValueChange",
    "filter",
    "loop",
    "autoHighlight",
    "disabled",
    "virtualized",
    "id",
  ])
  const generated = createUniqueId()
  const made = controller(createCommand, () => ({
    id: local.id ?? generated,
    inputValue: local.inputValue,
    defaultInputValue: local.defaultInputValue,
    highlightedValue: local.highlightedValue,
    defaultHighlightedValue: local.defaultHighlightedValue,
    filter: local.filter,
    loop: local.loop,
    autoHighlight: local.autoHighlight,
    disabled: local.disabled,
    virtualized: local.virtualized,
    onInputValueChange: (value: string, details: ChangeDetails<CommandInputValueChangeReason>) =>
      local.onInputValueChange?.(value, details),
    onSelect: (value: string, details: ChangeNotice<CommandItemSelectReason>) =>
      local.onSelect?.(value, details),
    onHighlightedValueChange: (
      value: string | null,
      details: ChangeDetails<CommandHighlightedValueChangeReason>
    ) => local.onHighlightedValueChange?.(value, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>
export type ListProps = PartComponentProps<"div", StateOf<Parts["list"]>>
export type EmptyProps = PartComponentProps<"div", StateOf<Parts["empty"]>>
export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  {
    id?: string | undefined
    /** Stays while none of its items is shown for what is typed; they are still filtered. */
    alwaysRender?: boolean | undefined
  }
>
export type GroupHeadingProps = PartComponentProps<"div", StateOf<Parts["groupHeading"]>>
export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    /** What `onSelect` is told; its `label`, or its text, when left out. */
    value?: string | undefined
    disabled?: boolean | undefined
    label?: string | undefined
    keywords?: readonly string[] | undefined
    /** Shown whatever is typed. It is not a match: the list is still empty while it alone is. */
    alwaysRender?: boolean | undefined
    /** This item was chosen: told what the root's `onSelect` is told, before it. */
    onSelect?: ((value: string, details: ChangeNotice<CommandItemSelectReason>) => void) | undefined
    id?: string | undefined
    /** Its place among all the rows, in a virtualized list. */
    index?: number | undefined
  }
>
export type SeparatorProps = PartComponentProps<
  "div",
  StateOf<Parts["separator"]>,
  { alwaysRender?: boolean | undefined }
>

const Input = (props: InputProps) => <Part of={useCommand().input} tag="input" {...props} />
const List = (props: ListProps) => <Part of={useCommand().list} tag="div" {...props} />

/** Drawn while no item is shown for what was typed. */
function Empty(props: EmptyProps): JSX.Element {
  const made = useCommand()
  const empty = fromSignal(made.empty)
  return (
    <Show when={empty()}>
      <Part of={made.emptyPart} tag="div" {...props} />
    </Show>
  )
}

/** Items under a `<Command.GroupHeading>`. Hidden while none of them is shown. */
function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, ["id", "alwaysRender"])
  const generated = createUniqueId()
  const options = toSignal(() => ({ alwaysRender: local.alwaysRender }))
  const group = useCommand().group(
    untrack(() => local.id) ?? generated,
    () => options.get().alwaysRender
  )
  return (
    <GroupContext value={group}>
      <Part of={group.part} tag="div" {...rest} />
    </GroupContext>
  )
}

function GroupHeading(props: GroupHeadingProps): JSX.Element {
  const part = (useContext(GroupContext) ?? undefined)?.heading ?? useCommand().heading
  return <Part of={part} tag="div" {...props} />
}

/** `label` is what is filtered, the item's text when left out; `keywords` are other words for it. */
function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "disabled",
    "label",
    "keywords",
    "alwaysRender",
    "onSelect",
    "id",
    "index",
  ])
  const generated = createUniqueId()
  const options = toSignal(() => ({
    disabled: local.disabled,
    label: local.label,
    keywords: local.keywords,
    alwaysRender: local.alwaysRender,
    onSelect: local.onSelect,
    index: local.index,
    id: local.id ?? generated,
  }))
  const made = useCommand()
  const group = useContext(GroupContext) ?? undefined
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => local.value,
    (value) => made.item(value, () => options.get(), group)
  )
  return <Part of={part()} tag="div" {...rest} />
}

/** A line between groups: gone while something is typed, unless `alwaysRender`. */
function Separator(props: SeparatorProps): JSX.Element {
  const [local, rest] = split(props, ["alwaysRender"])
  const options = toSignal(() => ({ alwaysRender: local.alwaysRender }))
  const part = useCommand().separator(() => options.get().alwaysRender)
  return <Part of={part} tag="div" {...rest} />
}

export const Command = { Root, Input, List, Empty, Group, GroupHeading, Item, Separator }
