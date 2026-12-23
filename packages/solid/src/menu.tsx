import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type {
  MenuCheckboxItemCheckedChangeReason,
  MenuOpenChangeReason,
  MenuRadioGroupValueChangeReason,
} from "@kirana-ui/core/reasons"
import { createMenu } from "@kirana-ui/core/menu"
import type {
  Menu as Controller,
  MenuActions,
  MenuCheckboxItem,
  MenuGroup,
  MenuRadioGroup,
  MenuRadioGroupProps,
} from "@kirana-ui/core/menu"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Show, createContext, createUniqueId, onSettled, untrack, useContext } from "solid-js"
import type { Accessor } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { MenubarContext } from "./menubar-context.ts"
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

type Parts = Vocabulary["menu"]

export type { PortalProps }

const Context = createContext<Controller | null>(null)
const GroupContext = createContext<MenuGroup | null>(null)
const CheckboxContext = createContext<MenuCheckboxItem | null>(null)
const RadioGroupContext = createContext<MenuRadioGroup | null>(null)
// A radio item's value as it is now, for its indicator.
const RadioItemContext = createContext<Accessor<unknown> | null>(null)

function useMenu(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Menu part must be inside <Menu.Root>")
  return made
}

function inside<T>(found: T | undefined, parent: string): T {
  if (!found) throw new Error(`A Menu part must be inside <Menu.${parent}>`)
  return found
}

export type RootProps = {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean, details: ChangeDetails<MenuOpenChangeReason>) => void) | undefined
  disabled?: boolean | undefined
  /** Whether the arrows go round from the last item to the first. Default: they do. */
  loopFocus?: boolean | undefined
  /**
   * Whether the arrows wrap from the last item to the first.
   * @deprecated Use `loopFocus`, which wins when both are given.
   */
  loop?: boolean | undefined
  modal?: boolean | undefined
  /**
   * Where the menu puts its handle (`MenuActions`): `current` holds it while the menu is in the
   * page, and is `null` once it is gone.
   */
  actionsRef?: { current: MenuActions | null } | undefined
  id?: string | undefined
  children?: JSX.Element
}

function make(props: RootProps, kind: "menu" | "submenu" | "context"): JSX.Element {
  const generated = createUniqueId()
  const direction = useContext(DirectionContext) ?? undefined
  const parent = kind === "submenu" ? useMenu() : undefined
  const menubar = kind === "menu" ? (useContext(MenubarContext) ?? undefined) : undefined
  const around = { parent, direction, menubar, context: kind === "context" }
  const made = controller(within(createMenu, around), () => ({
    id: props.id ?? generated,
    open: props.open,
    defaultOpen: props.defaultOpen,
    disabled: props.disabled,
    loop: props.loop,
    loopFocus: props.loopFocus,
    modal: props.modal,
    actionsRef: props.actionsRef,
    onOpenChange: (open: boolean, details: ChangeDetails<MenuOpenChangeReason>) =>
      props.onOpenChange?.(open, details),
  }))
  return (
    <Context value={made}>
      {/* A group around a submenu is not a group of the submenu's own items; nor is a menu
          written inside a bar's menu one of the bar's. */}
      <MenubarContext value={null}>
        <GroupContext value={null}>{props.children}</GroupContext>
      </MenubarContext>
    </Context>
  )
}

export type ContextRootProps = RootProps
export type SubmenuRootProps = RootProps

const Root = (props: RootProps) => make(props, "menu")
/** A menu for an area of the page, opened at the pointer. Its trigger is the area. */
const ContextRoot = (props: ContextRootProps) => make(props, "context")
/** A menu that one of this menu's items opens. Its trigger is `<Menu.SubmenuTrigger>`. */
const SubmenuRoot = (props: SubmenuRootProps) => make(props, "submenu")

const Portal = (props: PortalProps) => (
  <BodyPortal mounted={useMenu().mounted}>{props.children}</BodyPortal>
)

export type PositionerProps = PartComponentProps<
  "div",
  StateOf<Parts["positioner"]>,
  PositionerOptions
>

function Positioner(props: PositionerProps): JSX.Element {
  const made = useMenu()
  return <Part of={made.positioner} tag="div" {...positioned(props, made.positioning)} />
}

type ItemOptions = {
  disabled?: boolean | undefined
  label?: string | undefined
  /** Whether choosing the item closes the menu. */
  closeOnSelect?: boolean | undefined
  /** @deprecated Use `closeOnSelect`, which wins when both are given. */
  closeOnClick?: boolean | undefined
}
const ITEM = ["disabled", "label", "closeOnSelect", "closeOnClick"] as const

export type ItemProps = PartComponentProps<"div", StateOf<Parts["item"]>, ItemOptions>

function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ITEM)
  const options = toSignal(() => ({ ...local }))
  const part = useMenu().item(() => defined(options.get()))
  return <Part of={part} tag="div" {...rest} />
}

export type LinkItemProps = PartComponentProps<"a", StateOf<Parts["linkItem"]>, ItemOptions>

/** An item that is a link: `href` and the rest go to its `<a>`. */
function LinkItem(props: LinkItemProps): JSX.Element {
  const [local, rest] = split(props, ITEM)
  const options = toSignal(() => ({ ...local }))
  const part = useMenu().item(() => defined(options.get()))
  return <Part of={part} tag="a" {...rest} />
}

export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  { id?: string | undefined }
>

function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, ["id"])
  const generated = createUniqueId()
  const group = useMenu().group(untrack(() => local.id) ?? generated)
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
    of={(useContext(GroupContext) ?? undefined)?.label ?? useMenu().label}
    tag="div"
    {...props}
  />
)

export type CheckboxItemProps = PartComponentProps<
  "div",
  StateOf<Parts["checkboxItem"]>,
  ItemOptions & {
    checked?: boolean | undefined
    defaultChecked?: boolean | undefined
    onCheckedChange?:
      | ((checked: boolean, details: ChangeDetails<MenuCheckboxItemCheckedChangeReason>) => void)
      | undefined
  }
>

function CheckboxItem(props: CheckboxItemProps): JSX.Element {
  const [local, rest] = split(props, [...ITEM, "checked", "defaultChecked", "onCheckedChange"])
  const item = controller(useMenu().checkboxItem, () => ({
    checked: local.checked,
    defaultChecked: local.defaultChecked,
    disabled: local.disabled,
    label: local.label,
    closeOnSelect: local.closeOnSelect,
    closeOnClick: local.closeOnClick,
    onCheckedChange: (
      checked: boolean,
      details: ChangeDetails<MenuCheckboxItemCheckedChangeReason>
    ) => local.onCheckedChange?.(checked, details),
  }))
  return (
    <CheckboxContext value={item}>
      <Part of={item.part} tag="div" {...rest} />
    </CheckboxContext>
  )
}

export type CheckboxItemIndicatorProps = PartComponentProps<
  "span",
  StateOf<Parts["checkboxItemIndicator"]>,
  { keepMounted?: boolean | undefined }
>

function CheckboxItemIndicator(props: CheckboxItemIndicatorProps): JSX.Element {
  const [local, rest] = split(props, ["keepMounted"])
  const item = inside(useContext(CheckboxContext) ?? undefined, "CheckboxItem")
  // In the page while checked, and through its exit.
  onSettled(() => item.indicator.mount())
  const mounted = fromSignal(item.indicator.mounted)
  return (
    <Show when={mounted() || local.keepMounted}>
      <Part of={item.indicator} tag="span" {...rest} />
    </Show>
  )
}

/** `Value` is what a radio item's `value` is: the group's `value` holds the chosen one. */
export type RadioGroupProps<Value = unknown> = PartComponentProps<
  "div",
  StateOf<Parts["radioGroup"]>,
  MenuRadioGroupProps<Value>
>

function RadioGroup<Value = unknown>(props: RadioGroupProps<Value>): JSX.Element {
  const [local, rest] = split(props, ["value", "defaultValue", "onValueChange", "disabled"])
  const group = controller(useMenu().radioGroup<Value>, () => ({
    value: local.value,
    defaultValue: local.defaultValue,
    disabled: local.disabled,
    onValueChange: (value: Value, details: ChangeDetails<MenuRadioGroupValueChangeReason>) =>
      local.onValueChange?.(value, details),
  }))
  return (
    <RadioGroupContext value={group}>
      <Part of={group.root} tag="div" {...rest} />
    </RadioGroupContext>
  )
}

export type RadioItemProps = PartComponentProps<
  "div",
  StateOf<Parts["radioItem"]>,
  ItemOptions & { value: unknown }
>

function RadioItem(props: RadioItemProps): JSX.Element {
  const [local, rest] = split(props, [...ITEM, "value"])
  const options = toSignal(() => ({
    disabled: local.disabled,
    label: local.label,
    closeOnSelect: local.closeOnSelect,
    closeOnClick: local.closeOnClick,
  }))
  const group = inside(useContext(RadioGroupContext) ?? undefined, "RadioGroup")
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => local.value,
    (value) => group.item(value, () => defined(options.get()))
  )
  return (
    <RadioItemContext value={() => local.value}>
      <Part of={part()} tag="div" {...rest} />
    </RadioItemContext>
  )
}

export type RadioItemIndicatorProps = PartComponentProps<
  "span",
  StateOf<Parts["radioItemIndicator"]>,
  { keepMounted?: boolean | undefined }
>

function RadioItemIndicator(props: RadioItemIndicatorProps): JSX.Element {
  const [local, rest] = split(props, ["keepMounted"])
  const group = inside(useContext(RadioGroupContext) ?? undefined, "RadioGroup")
  const value = useContext(RadioItemContext)
  // In the page while chosen, and through its exit.
  const indicator = remade(
    () => value?.(),
    (item) => group.indicator(item)
  )
  mounting(indicator)
  const mounted = fromSignal(() => indicator().mounted)
  return (
    <Show when={mounted() || local.keepMounted}>
      <Part of={indicator()} tag="span" {...rest} />
    </Show>
  )
}

export type TriggerProps = PartComponentProps<"button", StateOf<Parts["trigger"]>>
export type PopupProps = PartComponentProps<"div", StateOf<Parts["popup"]>>
export type ArrowProps = PartComponentProps<"div", StateOf<Parts["arrow"]>>
export type SeparatorProps = PartComponentProps<"div", StateOf<Parts["separator"]>>
export type SubmenuTriggerProps = PartComponentProps<"div", StateOf<Parts["submenuTrigger"]>>
export type ContextTriggerProps = PartComponentProps<
  "div",
  StateOf<Vocabulary["contextMenu"]["trigger"]>
>

const part =
  <Props extends Record<string, unknown>>(
    name: "trigger" | "popup" | "arrow" | "separator" | "area",
    tag: string
  ) =>
  (props: Props): JSX.Element => <Part of={useMenu()[name]} tag={tag} {...props} />

export const Menu = {
  Root,
  Portal,
  Positioner,
  Trigger: part<TriggerProps>("trigger", "button"),
  Popup: part<PopupProps>("popup", "div"),
  Arrow: part<ArrowProps>("arrow", "div"),
  Item,
  LinkItem,
  Group,
  GroupLabel,
  Separator: part<SeparatorProps>("separator", "div"),
  CheckboxItem,
  CheckboxItemIndicator,
  RadioGroup,
  RadioItem,
  RadioItemIndicator,
  SubmenuRoot,
  SubmenuTrigger: part<SubmenuTriggerProps>("trigger", "div"),
}

export const ContextMenu = {
  ...Menu,
  Root: ContextRoot,
  /** The area a secondary press, or a long press on a touch screen, opens the menu in. */
  Trigger: part<ContextTriggerProps>("area", "div"),
}
