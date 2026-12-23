import { within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type {
  AutocompleteHighlightedValueChangeReason,
  AutocompleteOpenChangeReason,
  AutocompleteValueChangeReason,
  ComboboxHighlightedValueChangeReason,
  ComboboxInputValueChangeReason,
  ComboboxOpenChangeReason,
  ComboboxValueChangeReason,
  ComboboxValuesChangeReason,
} from "@kirana-ui/core/reasons"
import { createAutocomplete } from "@kirana-ui/core/autocomplete"
import type { AutocompleteProps } from "@kirana-ui/core/autocomplete"
import { createCombobox } from "@kirana-ui/core/combobox"
import type {
  Combobox as Controller,
  ComboboxEntry,
  ComboboxGroup,
  ComboboxProps,
} from "@kirana-ui/core/combobox"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { For, Show, createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { Accessor } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { positioned } from "./popover.tsx"
import type { PortalProps, PositionerOptions } from "./popover.tsx"
import {
  Part,
  Portal as BodyPortal,
  controller,
  fromSignal,
  mounting,
  remade,
  toSignal,
  split,
} from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["combobox"]

export type { PortalProps }

const Context = createContext<Controller | null>(null)
// An item's value as it is now, for the parts inside it.
const ItemContext = createContext<Accessor<unknown> | null>(null)

function useCombobox(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Combobox part must be inside <Combobox.Root>")
  return made
}

/**
 * `Value` is what an item's `value` is: the root's `value` and `onValueChange` hold one or
 * `null` for none, and with `multiple` (`Multiple`, read from it) they hold a list.
 */
export type RootProps<Value = unknown, Multiple extends boolean | undefined = false> = Omit<
  ComboboxProps<Value, Multiple>,
  "id" | "multiple"
> & {
  /** Several values: `value`, `defaultValue` and `onValueChange` then hold a list. Read once. */
  multiple?: Multiple | undefined
  id?: string | undefined
  children?: JSX.Element
}

function Root<Value = unknown, Multiple extends boolean | undefined = false>(
  props: RootProps<Value, Multiple>
): JSX.Element {
  const generated = createUniqueId()
  const field = useContext(FieldContext) ?? undefined
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createCombobox<Value, Multiple>, { field, direction }), () => ({
    id: props.id ?? generated,
    value: props.value,
    defaultValue: props.defaultValue,
    inputValue: props.inputValue,
    defaultInputValue: props.defaultInputValue,
    open: props.open,
    defaultOpen: props.defaultOpen,
    actionsRef: props.actionsRef,
    disabled: props.disabled,
    readOnly: props.readOnly,
    required: props.required,
    multiple: props.multiple,
    values: props.values,
    defaultValues: props.defaultValues,
    // Each only when given: with `multiple`, Base UI's `onValueChange` is told the list and is
    // the one called when both are.
    onValuesChange: props.onValuesChange
      ? (values: Value[], details: ChangeDetails<ComboboxValuesChangeReason>) =>
          props.onValuesChange?.(values, details)
      : undefined,
    inline: props.inline,
    virtualized: props.virtualized,
    presentation: props.presentation,
    sheetBelow: props.sheetBelow,
    autoHighlight: props.autoHighlight,
    highlightedValue: props.highlightedValue,
    defaultHighlightedValue: props.defaultHighlightedValue,
    name: props.name,
    form: props.form,
    items: props.items,
    filter: props.filter,
    itemToStringLabel: props.itemToStringLabel,
    itemToStringValue: props.itemToStringValue,
    onValueChange: props.onValueChange
      ? (
          value: Parameters<NonNullable<typeof props.onValueChange>>[0],
          details: ChangeDetails<ComboboxValueChangeReason>
        ) => props.onValueChange?.(value, details)
      : undefined,
    onInputValueChange: (value: string, details: ChangeDetails<ComboboxInputValueChangeReason>) =>
      props.onInputValueChange?.(value, details),
    onOpenChange: (open: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) =>
      props.onOpenChange?.(open, details),
    onHighlightedValueChange: (
      value: Value | null,
      details: ChangeDetails<ComboboxHighlightedValueChangeReason>
    ) => props.onHighlightedValueChange?.(value, details),
  }))
  const named = fromSignal(made.named)
  return (
    <Context value={made}>
      {props.children}
      <Show when={named()}>
        <Part of={made.hidden} tag="input" />
      </Show>
    </Context>
  )
}

const Portal = (props: PortalProps) => (
  <BodyPortal mounted={useCombobox().mounted}>{props.children}</BodyPortal>
)

export type PositionerProps = PartComponentProps<
  "div",
  StateOf<Parts["positioner"]>,
  PositionerOptions
>

function Positioner(props: PositionerProps): JSX.Element {
  const made = useCombobox()
  return <Part of={made.positioner} tag="div" {...positioned(props, made.positioning)} />
}

export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    value: unknown
    disabled?: boolean | undefined
    label?: string | undefined
    id?: string | undefined
    index?: number | undefined
  }
>

/** `label` is what is filtered and what the input shows; the item's text when left out. */
function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["value", "disabled", "label", "id", "index"])
  const generated = createUniqueId()
  const options = toSignal(() => ({
    disabled: local.disabled,
    label: local.label,
    index: local.index,
    id: local.id ?? generated,
  }))
  const made = useCombobox()
  const group = useContext(GroupContext) ?? undefined
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => local.value,
    (value) => made.item(value, () => options.get(), group)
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
  const made = useCombobox()
  const value = useContext(ItemContext)
  // In the page while chosen, and through its exit.
  const indicator = remade(
    () => value?.(),
    (item) => made.itemIndicator(item)
  )
  mounting(indicator)
  const mounted = fromSignal(() => indicator().mounted)
  return (
    <Show when={mounted() || local.keepMounted}>
      <Part of={indicator()} tag="span" {...rest} />
    </Show>
  )
}

export type ClearProps = PartComponentProps<
  "button",
  StateOf<Parts["clear"]>,
  { keepMounted?: boolean | undefined }
>

/** A button that empties the input and the value. Drawn while there is something to clear. */
function Clear(props: ClearProps): JSX.Element {
  const [local, rest] = split(props, ["keepMounted"])
  const made = useCombobox()
  const clearable = fromSignal(made.clearable)
  return (
    <Show when={clearable() || local.keepMounted}>
      <Part of={made.clear} tag="button" {...rest} />
    </Show>
  )
}

// A chip's value as it is now, for its remove button.
const ChipContext = createContext<Accessor<unknown> | null>(null)

export type ChipProps = PartComponentProps<"span", StateOf<Parts["chip"]>, { value: unknown }>

/** With `multiple`: one chosen value. Its `value` is what its remove button takes away. */
function Chip(props: ChipProps): JSX.Element {
  const [local, rest] = split(props, ["value"])
  const made = useCombobox()
  const part = remade(
    () => local.value,
    (value) => made.chip(value)
  )
  return (
    <ChipContext value={() => local.value}>
      <Part of={part()} tag="span" {...rest} />
    </ChipContext>
  )
}

export type ChipRemoveProps = PartComponentProps<"button", StateOf<Parts["chipRemove"]>>

function ChipRemove(props: ChipRemoveProps): JSX.Element {
  const made = useCombobox()
  const value = useContext(ChipContext)
  const part = remade(
    () => value?.(),
    (chip) => made.chipRemove(chip)
  )
  return <Part of={part()} tag="button" {...props} />
}

export type EmptyProps = PartComponentProps<"div", StateOf<Parts["empty"]>>

/** Drawn while no item is shown for what was typed. */
function Empty(props: EmptyProps): JSX.Element {
  const made = useCombobox()
  const empty = fromSignal(made.empty)
  return (
    <Show when={empty()}>
      <Part of={made.emptyPart} tag="div" {...props} />
    </Show>
  )
}

const GroupContext = createContext<ComboboxGroup | null>(null)

export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  { id?: string | undefined }
>

/** Items that belong together, named by their `GroupLabel`. Hidden while none is shown. */
function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, ["id"])
  const generated = createUniqueId()
  const group = useCombobox().group(untrack(() => local.id) ?? generated)
  return (
    <GroupContext value={group}>
      <Part of={group.root} tag="div" {...rest} />
    </GroupContext>
  )
}

export type GroupLabelProps = PartComponentProps<"div", StateOf<Parts["groupLabel"]>>

/** Names the group it is in. With no group around it, it is plain text. */
const GroupLabel = (props: GroupLabelProps) => (
  <Part
    of={(useContext(GroupContext) ?? undefined)?.label ?? useCombobox().groupLabel}
    tag="div"
    {...props}
  />
)

export type InputProps = PartComponentProps<"input", StateOf<Parts["input"]>>
export type TriggerProps = PartComponentProps<"button", StateOf<Parts["trigger"]>>
export type ChipsProps = PartComponentProps<"div", StateOf<Parts["chips"]>>
export type PopupProps = PartComponentProps<"div", StateOf<Parts["popup"]>>
export type BackdropProps = PartComponentProps<"div", StateOf<Parts["backdrop"]>>
export type ListProps = PartComponentProps<"div", StateOf<Parts["list"]>>
export type SeparatorProps = PartComponentProps<"div", StateOf<Parts["separator"]>>

export type StatusProps = PartComponentProps<"div", StateOf<Parts["status"]>>

export type ValueProps<Chosen = unknown> = {
  /** Shown while nothing is chosen. */
  placeholder?: JSX.Element
  /**
   * What to show in place of the label. A function is given the value and its label, each to
   * be called where it is read (`null` and `undefined` while nothing is chosen); with
   * `multiple`, the values and their labels, in the order they were chosen.
   */
  children?:
    | JSX.Element
    | ((
        value: Accessor<Chosen>,
        label: Accessor<Chosen extends readonly unknown[] ? readonly string[] : string | undefined>
      ) => JSX.Element)
}

/**
 * The chosen value's label, or `placeholder` while nothing is chosen; with `multiple`, the
 * chosen labels with commas between. For a button that is the combobox, its input inside the
 * popup. It draws no element.
 */
function Value<Chosen = unknown>(props: ValueProps<Chosen>): JSX.Element {
  const made = useCombobox()
  const shown = fromSignal(made.shown)
  return (
    <>
      {(() => {
        const given = props.children
        // A function that takes nothing is an element of Solid's own, drawn as it is.
        if (typeof given !== "function" || given.length === 0) {
          return (given as JSX.Element) ?? shown().label ?? props.placeholder
        }
        const draw = given as (value: Accessor<unknown>, label: Accessor<unknown>) => JSX.Element
        return made.multiple
          ? draw(
              () => shown().values,
              () => shown().labels
            )
          : draw(
              () => shown().value,
              () => shown().label
            )
      })()}
    </>
  )
}

export type CollectionProps<Value = unknown> = {
  /** A group the root's `items` gave: its items left are then what is drawn. */
  of?: ComboboxEntry<Value> | undefined
  /** Drawn once for each item left, or for each group that has items left. */
  children: (entry: ComboboxEntry<Value>) => JSX.Element
}

/**
 * Draws the list from the root's `items`: its child once for each item left for what was
 * typed, or for each group that has items left; with `of`, for each of that group's. The root
 * then filters, and no item hides itself. It draws no element.
 */
function Collection<Value = unknown>(props: CollectionProps<Value>): JSX.Element {
  const made = useCombobox() as unknown as Controller<Value>
  // A group is known by its key, which is its own for as long as it is drawn.
  const entries = fromSignal(made.entries(untrack(() => props.of)))
  // By key: an item that is left keeps its element.
  const keys = () => entries().map((each) => each.key)
  const of = (key: string) => entries().find((each) => each.key === key)!
  return <For each={keys()}>{(key) => untrack(() => props.children(of(key)))}</For>
}

const part =
  <Props extends Record<string, unknown>>(
    name: "input" | "trigger" | "popup" | "backdrop" | "list" | "chips" | "separator" | "status",
    tag: string
  ) =>
  (props: Props): JSX.Element => <Part of={useCombobox()[name]} tag={tag} {...props} />

export type AutocompleteRootProps = Omit<AutocompleteProps, "id"> & {
  id?: string | undefined
  children?: JSX.Element
}

/** A combobox whose text is the value: the list only suggests. */
function AutocompleteRoot(props: AutocompleteRootProps): JSX.Element {
  const generated = createUniqueId()
  const field = useContext(FieldContext) ?? undefined
  const made = controller(within(createAutocomplete, { field }), () => ({
    id: props.id ?? generated,
    value: props.value,
    defaultValue: props.defaultValue,
    open: props.open,
    defaultOpen: props.defaultOpen,
    actionsRef: props.actionsRef,
    mode: props.mode,
    filter: props.filter,
    openOnInputClick: props.openOnInputClick,
    disabled: props.disabled,
    readOnly: props.readOnly,
    items: props.items,
    required: props.required,
    name: props.name,
    form: props.form,
    virtualized: props.virtualized,
    autoHighlight: props.autoHighlight,
    highlightedValue: props.highlightedValue,
    defaultHighlightedValue: props.defaultHighlightedValue,
    onValueChange: (value: string, details: ChangeDetails<AutocompleteValueChangeReason>) =>
      props.onValueChange?.(value, details),
    onOpenChange: (open: boolean, details: ChangeDetails<AutocompleteOpenChangeReason>) =>
      props.onOpenChange?.(open, details),
    onHighlightedValueChange: (
      value: string | null,
      details: ChangeDetails<AutocompleteHighlightedValueChangeReason>
    ) => props.onHighlightedValueChange?.(value, details),
  }))
  return <Context value={made}>{props.children}</Context>
}

export const Combobox = {
  Root,
  Input: part<InputProps>("input", "input"),
  Trigger: part<TriggerProps>("trigger", "button"),
  Value,
  Clear,
  /** With `multiple`: what holds the chips and the input. */
  Chips: part<ChipsProps>("chips", "div"),
  Chip,
  ChipRemove,
  Portal,
  /** What lies over the page behind the list: a sheet's (`presentation`) is modal. */
  Backdrop: part<BackdropProps>("backdrop", "div"),
  Positioner,
  Popup: part<PopupProps>("popup", "div"),
  /**
   * The items' own box inside the popup, when the popup holds more than items (an input): it
   * is then the listbox.
   */
  List: part<ListProps>("list", "div"),
  Collection,
  Group,
  GroupLabel,
  /** A line between groups. */
  Separator: part<SeparatorProps>("separator", "div"),
  Item,
  ItemIndicator,
  Empty,
  /**
   * Says how the list stands ("3 results", "Loading") to software that reads the page, as its
   * text changes. Keep it in the page and change what it holds: inside the popup, or beside
   * the input.
   */
  Status: part<StatusProps>("status", "div"),
}

export const Autocomplete = {
  Root: AutocompleteRoot,
  Input: Combobox.Input,
  Trigger: Combobox.Trigger,
  Clear: Combobox.Clear,
  Portal: Combobox.Portal,
  Positioner: Combobox.Positioner,
  Popup: Combobox.Popup,
  List: Combobox.List,
  Collection: Combobox.Collection,
  Group: Combobox.Group,
  GroupLabel: Combobox.GroupLabel,
  Separator: Combobox.Separator,
  Item: Combobox.Item,
  Empty: Combobox.Empty,
  Status: Combobox.Status,
}
