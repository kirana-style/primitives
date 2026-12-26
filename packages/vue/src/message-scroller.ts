import type { ChangeNotice } from "@kirana-ui/core"
import type {
  MessageScrollerAtBottomChangeReason,
  MessageScrollerAtTopChangeReason,
  MessageScrollerCurrentItemChangeReason,
  MessageScrollerItemsInViewChangeReason,
} from "@kirana-ui/core/reasons"
import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type {
  MessageScroller as Controller,
  MessageScrollerActions,
  MessageScrollerBehavior,
  MessageScrollerDirection,
  MessageScrollerInitial,
  MessageScrollerProps,
  MessageScrollerState,
} from "@kirana-ui/core/message-scroller"
import { defineComponent, h, useId } from "vue"
import type { PropType } from "vue"

import { context, controller, fromSignal, optional, partComponent, toSignal } from "./runtime.ts"
import type { PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"

type State = StatesOf<"messageScroller">

const scope = context<Controller>("MessageScroller")

const RootElement = partComponent("MessageScrollerRootElement", "div", () => scope.use().root)

export type RootProps = Omit<
  MessageScrollerProps,
  "id" | "onAtBottomChange" | "onAtTopChange" | "onCurrentItemChange" | "onItemsInViewChange"
> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits = {
  /** It came to the end, or left it. */
  atBottomChange: (
    atBottom: boolean,
    details: ChangeNotice<MessageScrollerAtBottomChangeReason>
  ) => void
  /** It came to the first message, or left it. */
  atTopChange: (atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) => void
  /** The reader came into another turn: its `value`, or `null` above the first. */
  currentItemChange: (
    value: string | null,
    details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
  ) => void
  /** The items in view changed: their `value`s, top to bottom. */
  itemsInViewChange: (
    values: readonly string[],
    details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
  ) => void
}

/**
 * `@at-bottom-change="(atBottom, details) => …"` when it comes to the end or leaves it, and
 * `@at-top-change` the same for the first message; `@current-item-change` when the reader comes
 * into another turn, `@items-in-view-change` when the items in view change. Its default slot is
 * given its state with where the reader is beside its attributes (`v-slot="{ state }"`:
 * `state.currentItem`, `state.itemsInView`).
 */
const Root = defineComponent({
  name: "MessageScrollerRoot",
  inheritAttrs: false,
  props: {
    initial: String as PropType<MessageScrollerInitial>,
    threshold: Number,
    follow: optional(Boolean),
    scrollMargin: Number,
    peek: Number,
    keepPlace: optional(Boolean),
    labels: Object as PropType<MessageScrollerProps["labels"]>,
    actionsRef: {
      type: Object as PropType<{ current: MessageScrollerActions | null }>,
      default: undefined as unknown,
    },
    id: String,
  },
  emits: ["atBottomChange", "atTopChange", "currentItemChange", "itemsInViewChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const made = scope.provide(
      controller(createMessageScroller, () => ({
        id: props.id ?? generated,
        initial: props.initial,
        threshold: props.threshold,
        follow: props.follow,
        scrollMargin: props.scrollMargin,
        peek: props.peek,
        keepPlace: props.keepPlace,
        labels: props.labels as MessageScrollerProps["labels"],
        actionsRef: props.actionsRef as MessageScrollerProps["actionsRef"],
        onAtBottomChange: (
          atBottom: boolean,
          details: ChangeNotice<MessageScrollerAtBottomChangeReason>
        ) => emit("atBottomChange", atBottom, details),
        onAtTopChange: (atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) =>
          emit("atTopChange", atTop, details),
        onCurrentItemChange: (
          value: string | null,
          details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
        ) => emit("currentItemChange", value, details),
        onItemsInViewChange: (
          values: readonly string[],
          details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
        ) => emit("itemsInViewChange", values, details),
      }))
    )
    const state = fromSignal(made.state)
    return () =>
      h(RootElement, attrs, {
        default: (given: { state: Record<string, unknown> }) =>
          slots.default?.({ state: { ...given.state, ...state.value } }),
      })
  },
}) as unknown as PartComponent<"div", State["root"] & MessageScrollerState, RootProps, RootEmits>

export type ViewportProps = PartComponentProps
export type ContentProps = PartComponentProps
const Viewport = partComponent<"div", State["viewport"]>(
  "MessageScrollerViewport",
  "div",
  () => scope.use().viewport
)
const Content = partComponent<"div", State["content"]>(
  "MessageScrollerContent",
  "div",
  () => scope.use().content
)

export interface ItemProps extends PartComponentProps {
  /** What names this message for `scrollToItem`: its id, which may come after the message is drawn. */
  value?: string | undefined
  /**
   * Whether this item begins a turn: added at the end, it is brought to the top of the view and
   * held there while the reply is written under it.
   */
  anchor?: boolean | undefined
}

const Item = defineComponent({
  name: "MessageScrollerItem",
  inheritAttrs: false,
  props: { value: String, anchor: optional(Boolean) },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ value: props.value, anchor: props.anchor }))
    const part = scope.use().item(() => options.get())
    const Element = partComponent("MessageScrollerItemElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

export interface ButtonProps extends PartComponentProps {
  /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
  direction?: MessageScrollerDirection | undefined
  /**
   * How it gets there: as the design's `scroll-behavior` says (`auto`, the default), at once
   * (`instant`) or gliding (`smooth`).
   */
  behavior?: MessageScrollerBehavior | undefined
}

const Button = defineComponent({
  name: "MessageScrollerButton",
  inheritAttrs: false,
  props: {
    direction: String as PropType<MessageScrollerDirection>,
    behavior: String as PropType<MessageScrollerBehavior>,
  },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ direction: props.direction, behavior: props.behavior }))
    const part = scope.use().buttonPart(() => options.get())
    const Element = partComponent("MessageScrollerButtonElement", "button", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"button", State["button"], ButtonProps>

export const MessageScroller = { Root, Viewport, Content, Item, Button }
