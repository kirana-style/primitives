import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { NavigationMenuValueChangeReason } from "@kirana-ui/core/reasons"
import { createNavigationMenu } from "@kirana-ui/core/navigation-menu"
import type {
  NavigationMenu as Controller,
  NavigationMenuActions,
  NavigationMenuItem,
  NavigationMenuLinkOptions,
  NavigationMenuProps,
} from "@kirana-ui/core/navigation-menu"
import { Teleport, computed, defineComponent, h, inject, provide, toRaw, useId } from "vue"
import type { InjectionKey, PropType, PublicProps, Ref } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { positionerComponent } from "./popover.ts"
import {
  BOOLEAN_ATTRIBUTE,
  booleanAttribute,
  context,
  controller,
  fromSignal,
  mounting,
  optional,
  ownValue,
  partComponent,
  portalComponent,
  toSignal,
} from "./runtime.ts"
import type {
  Changes,
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

export type { PositionerProps } from "./popover.ts"
export type { PortalProps } from "./runtime.ts"

type State = StatesOf<"navigationMenu">

const scope = context<Controller>("NavigationMenu")
// The item as it is now: made again for another value.
const ITEM: InjectionKey<Readonly<Ref<NavigationMenuItem>>> = Symbol("NavigationMenuItem")
// The menu a root is inside, if any: a menu in another's content is nested.
const OUTER: InjectionKey<Controller> = Symbol("NavigationMenuOuter")
const ANY = null as unknown as PropType<unknown>

function useItem(): Readonly<Ref<NavigationMenuItem>> {
  const item = inject(ITEM, undefined)
  if (!item) throw new Error("A NavigationMenu part must be inside <NavigationMenu.Item>")
  return item
}

const RootElement = partComponent("NavigationMenuRootElement", "nav", () => scope.use().root)

type ActionsRef = { current: NavigationMenuActions | null }

// What stands for each `actionsRef` a caller gives, by that ref.
const standIns = new WeakMap<ActionsRef, ActionsRef>()

/**
 * The `actionsRef` the core is given for the caller's: the caller's is handed the menu's
 * actions with `open` given the caller's object, never Vue's proxy of it (`ownValue`), so a
 * value read from a `ref` or a reactive list opens its item. One for each ref a caller gives.
 */
function standingFor(given: ActionsRef | undefined): ActionsRef | undefined {
  if (!given) return undefined
  let made = standIns.get(given)
  if (made) return made
  let held: NavigationMenuActions | null = null
  let handed: NavigationMenuActions | null = null
  made = {
    get current() {
      return held
    },
    set current(next) {
      held = next
      if (next) given.current = handed = { ...next, open: (value) => next.open(ownValue(value)) }
      // A caller's reactive ref hands back its proxy of what it was given.
      else if (toRaw(given.current) === handed) given.current = null
    },
  }
  standIns.set(given, made)
  return made
}

export type RootProps<Value = unknown> = Omit<
  NavigationMenuProps<Value>,
  "id" | "onValueChange"
> & {
  id?: string | undefined
} & PartComponentProps

/** The value is `null` when the menu closes. */
export type RootEmits<Value = unknown> = Changes<
  "value",
  Value | null,
  ChangeDetails<NavigationMenuValueChangeReason>
>

/** `v-model:value`; `@value-change` carries the details. */
const Root = defineComponent({
  name: "NavigationMenuRoot",
  inheritAttrs: false,
  props: {
    value: { type: ANY, default: undefined as unknown },
    defaultValue: { type: ANY, default: null as unknown },
    delay: Number,
    closeDelay: Number,
    orientation: String as PropType<Orientation>,
    actionsRef: {
      type: Object as PropType<{ current: NavigationMenuActions | null }>,
      default: undefined as unknown,
    },
    id: String,
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const direction = useDirectionAround()
    const parent = inject(OUTER, undefined)
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    const made = scope.provide(
      controller(within(createNavigationMenu, { direction, parent }), () => ({
        id: props.id ?? generated,
        value: ownValue(props.value),
        defaultValue: ownValue(props.defaultValue),
        delay: props.delay,
        closeDelay: props.closeDelay,
        orientation: props.orientation,
        actionsRef: standingFor(props.actionsRef) as NavigationMenuProps["actionsRef"],
        onValueChange(value: unknown, details: ChangeDetails<NavigationMenuValueChangeReason>) {
          emit("valueChange", value, details)
          if (!details.canceled) emit("update:value", value)
        },
      }))
    )
    provide(OUTER, made)
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Value = unknown, As extends string = "nav">(
  props: PartGiven<As, RootProps<Value>, RootEmits<Value>> & PublicProps
) => PartInstance<As, RootProps<Value>, RootEmits<Value>, { state: State["root"] }>

const ItemElement = partComponent("NavigationMenuItemElement", "li", () => scope.use().itemPart)

export interface ItemProps extends PartComponentProps {
  /**
   * What tells this item from the others: the menu's `value` while its content is shown. An
   * item that is given none makes its own.
   */
  value?: unknown
}

/** `value` tells this item from the others; an item that is given none makes its own. */
const Item = defineComponent({
  name: "NavigationMenuItem",
  inheritAttrs: false,
  props: { value: { type: ANY, default: undefined as unknown } },
  setup(props, { attrs, slots }) {
    const generated = useId()
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const made = scope.use()
    // Made again for another value: a page that keeps its items by place gives one another.
    const item = computed(() => made.item(value.value === undefined ? generated : value.value))
    provide(ITEM, item)
    mounting(item)
    return () => h(ItemElement, attrs, slots)
  },
}) as unknown as PartComponent<"li", State["item"], ItemProps>

export type ContentProps = PartComponentProps

/** An item's content: drawn in `NavigationMenu.Viewport`, while it is shown. */
const Content = defineComponent({
  name: "NavigationMenuContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const item = useItem()
    const mounted = fromSignal(computed(() => item.value.mounted))
    const viewport = fromSignal(scope.use().viewportElement)
    const Element = partComponent("NavigationMenuContentElement", "div", () =>
      computed(() => item.value.content)
    )
    return () =>
      mounted.value && viewport.value
        ? h(Teleport, { to: viewport.value }, h(Element, attrs, slots))
        : null
  },
}) as unknown as PartComponent<"div", State["content"], ContentProps>

export interface LinkProps extends NavigationMenuLinkOptions, PartComponentProps {}

const Link = defineComponent({
  name: "NavigationMenuLink",
  inheritAttrs: false,
  props: {
    active: optional(Boolean),
    closeOnSelect: optional(Boolean),
    closeOnClick: optional(Boolean),
  },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ ...props }))
    const part = scope.use().link(() => defined(options.get()))
    const Element = partComponent("NavigationMenuLinkElement", "a", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"a", State["link"], LinkProps>

export type ListProps = PartComponentProps
export interface TriggerProps extends PartComponentProps {
  /** The trigger cannot be pressed, and the pointer resting on it shows nothing. */
  disabled?: boolean | "true" | "false" | undefined
}
export type IconProps = PartComponentProps

const Trigger = defineComponent({
  name: "NavigationMenuTrigger",
  inheritAttrs: false,
  props: { disabled: BOOLEAN_ATTRIBUTE },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ disabled: booleanAttribute(props.disabled) }))
    const item = useItem()
    const part = computed(() => item.value.triggerPart(() => options.get()))
    const Element = partComponent("NavigationMenuTriggerElement", "button", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"button", State["trigger"], TriggerProps>
export type PopupProps = PartComponentProps
export type ViewportProps = PartComponentProps
export type ArrowProps = PartComponentProps
export type BackdropProps = PartComponentProps
export const NavigationMenu = {
  Root,
  List: partComponent<"ul", State["list"]>("NavigationMenuList", "ul", () => scope.use().list),
  Item,
  Trigger,
  Icon: partComponent<"span", State["icon"]>("NavigationMenuIcon", "span", () => {
    const item = useItem()
    return computed(() => item.value.icon)
  }),
  Content,
  Link,
  Portal: portalComponent("NavigationMenuPortal", () => scope.use().mounted),
  Positioner: positionerComponent<State["positioner"]>(
    "NavigationMenuPositioner",
    () => scope.use(),
    partComponent("NavigationMenuPositionerElement", "div", () => scope.use().positioner)
  ),
  Popup: partComponent<"div", State["popup"]>(
    "NavigationMenuPopup",
    "div",
    () => scope.use().popup
  ),
  Viewport: partComponent<"div", State["viewport"]>(
    "NavigationMenuViewport",
    "div",
    () => scope.use().viewport
  ),
  Arrow: partComponent<"div", State["arrow"]>(
    "NavigationMenuArrow",
    "div",
    () => scope.use().arrow
  ),
  Backdrop: partComponent<"div", State["backdrop"]>(
    "NavigationMenuBackdrop",
    "div",
    () => scope.use().backdrop
  ),
}
