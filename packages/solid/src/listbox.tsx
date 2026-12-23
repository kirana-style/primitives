import { defined } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type { ListboxValueChangeReason } from "@kirana-ui/core/reasons"
import { createListbox } from "@kirana-ui/core/listbox"
import type { Listbox as Controller, ListboxGroup, ListboxProps } from "@kirana-ui/core/listbox"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Show, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { Accessor } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, controller, fromSignal, remade, toSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["listbox"]

const Context = createContext<Controller | null>(null)
// An item's value as it is now, for the parts inside it.
const ItemContext = createContext<Accessor<unknown> | null>(null)
const GroupContext = createContext<ListboxGroup | null>(null)

function useListbox(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Listbox part must be inside <Listbox.Root>")
  return made
}

/** `Value` is what an item's `value` is: the root's `value` holds the chosen ones. */
export type RootProps<Value = unknown> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<ListboxProps<Value>, "id"> & { id?: string | undefined }
>

function Root<Value = unknown>(props: RootProps<Value>): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "defaultValue",
    "onValueChange",
    "multiple",
    "disabled",
    "loop",
    "name",
    "form",
    "virtualized",
    "id",
  ])
  const generated = createUniqueId()
  const made = controller(createListbox<Value>, () => ({
    id: local.id ?? generated,
    value: local.value,
    defaultValue: local.defaultValue,
    multiple: local.multiple,
    disabled: local.disabled,
    loop: local.loop,
    name: local.name,
    form: local.form,
    virtualized: local.virtualized,
    onValueChange: (value: Value[], details: ChangeDetails<ListboxValueChangeReason>) =>
      local.onValueChange?.(value, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    value: unknown
    disabled?: boolean | undefined
    label?: string | undefined
    index?: number | undefined
  }
>

function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["value", "disabled", "label", "index"])
  const options = toSignal(() => ({
    disabled: local.disabled,
    label: local.label,
    index: local.index,
  }))
  const made = useListbox()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => local.value,
    (value) => made.item(value, () => defined(options.get()))
  )
  return (
    <ItemContext value={() => local.value}>
      <Part of={part()} tag="div" {...rest} />
    </ItemContext>
  )
}

export type ItemIndicatorProps = PartComponentProps<
  "span",
  StateOf<Parts["itemIndicator"]>,
  { keepMounted?: boolean | undefined }
>

function ItemIndicator(props: ItemIndicatorProps): JSX.Element {
  const [local, rest] = split(props, ["keepMounted"])
  const made = useListbox()
  const value = useContext(ItemContext)
  const selected = fromSignal(
    remade(
      () => value?.(),
      (item) => made.selected(item)
    )
  )
  const part = remade(
    () => value?.(),
    (item) => made.indicator(item)
  )
  return (
    <Show when={selected() || local.keepMounted}>
      <Part of={part()} tag="span" {...rest} />
    </Show>
  )
}

export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  { id?: string | undefined }
>

function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, ["id"])
  const generated = createUniqueId()
  const group = useListbox().group(untrack(() => local.id) ?? generated)
  return (
    <GroupContext value={group}>
      <Part of={group.root} tag="div" {...rest} />
    </GroupContext>
  )
}

export type GroupLabelProps = PartComponentProps<"div", StateOf<Parts["groupLabel"]>>

function GroupLabel(props: GroupLabelProps): JSX.Element {
  const group = useContext(GroupContext)
  if (!group) throw new Error("A Listbox.GroupLabel must be inside <Listbox.Group>")
  return <Part of={group.label} tag="div" {...props} />
}

export const Listbox = { Root, Item, ItemIndicator, Group, GroupLabel }
