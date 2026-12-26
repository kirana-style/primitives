import type { ChangeNotice, PartProps, StateOf } from "@kirana-ui/core"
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
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createMemo, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, controller, fromSignal, split, toSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["messageScroller"]

const Context = createContext<Controller | null>(null)

function useScroller(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A MessageScroller part must be inside <MessageScroller.Root>")
  return made
}

type RootState = StateOf<Parts["root"]> & MessageScrollerState

/**
 * The root's props. A `render` function reads its state with where the reader is beside its
 * attributes: `currentItem` and `itemsInView` (`MessageScrollerState`), so an outline or a
 * status beside the conversation draws from them.
 */
export type RootProps = PartComponentProps<
  "div",
  RootState,
  {
    initial?: MessageScrollerInitial | undefined
    threshold?: number | undefined
    follow?: boolean | undefined
    scrollMargin?: number | undefined
    peek?: number | undefined
    keepPlace?: boolean | undefined
    /**
     * The words it writes for assistive technology, English by default, each to be given in the
     * page's language: `viewport`, the region that scrolls (`"Messages"`). An `aria-label` given
     * to the viewport itself wins.
     */
    labels?: MessageScrollerProps["labels"]
    onAtBottomChange?:
      | ((atBottom: boolean, details: ChangeNotice<MessageScrollerAtBottomChangeReason>) => void)
      | undefined
    onAtTopChange?:
      | ((atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) => void)
      | undefined
    /**
     * Heard when the reader comes into another turn: the `value` of the last anchored item
     * whose top has reached the line a turn rests at: `peek` below the top of the view, past
     * `scrollMargin` and the content's own padding at its start.
     */
    onCurrentItemChange?:
      | ((
          value: string | null,
          details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
        ) => void)
      | undefined
    /** Heard when the items in view change: their `value`s, top to bottom. */
    onItemsInViewChange?:
      | ((
          values: readonly string[],
          details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
        ) => void)
      | undefined
    /**
     * An object of the caller's whose `current` is set to the scroller's actions while its
     * viewport is in the page, and to `null` after.
     */
    actionsRef?: { current: MessageScrollerActions | null } | undefined
    id?: string | undefined
  }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, [
    "initial",
    "threshold",
    "follow",
    "scrollMargin",
    "peek",
    "keepPlace",
    "labels",
    "onAtBottomChange",
    "onAtTopChange",
    "onCurrentItemChange",
    "onItemsInViewChange",
    "actionsRef",
    "id",
    "render",
  ])
  const generated = createUniqueId()
  const made = controller(createMessageScroller, () => ({
    id: local.id ?? generated,
    initial: local.initial,
    threshold: local.threshold,
    follow: local.follow,
    scrollMargin: local.scrollMargin,
    peek: local.peek,
    keepPlace: local.keepPlace,
    labels: local.labels,
    actionsRef: local.actionsRef,
    onAtBottomChange: (
      atBottom: boolean,
      details: ChangeNotice<MessageScrollerAtBottomChangeReason>
    ) => local.onAtBottomChange?.(atBottom, details),
    onAtTopChange: (atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) =>
      local.onAtTopChange?.(atTop, details),
    onCurrentItemChange: (
      value: string | null,
      details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
    ) => local.onCurrentItemChange?.(value, details),
    onItemsInViewChange: (
      values: readonly string[],
      details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
    ) => local.onItemsInViewChange?.(values, details),
  }))
  const state = fromSignal(made.state)
  // The caller's `render` reads where the reader is beside what its attributes say.
  const render = createMemo(() => {
    const given = local.render
    return given
      ? (handed: () => PartProps, attributes: () => StateOf<Parts["root"]>) =>
          given(handed, () => ({ ...attributes(), ...state() }))
      : undefined
  })
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" render={render()} {...rest} />
    </Context>
  )
}

export type ViewportProps = PartComponentProps<"div", StateOf<Parts["viewport"]>>
export type ContentProps = PartComponentProps<"div", StateOf<Parts["content"]>>
export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    /** What names this message for `scrollToItem`: its id, which may come after the message is drawn. */
    value?: string | undefined
    /**
     * Whether this item begins a turn: added at the end, it is brought to the top of the view
     * and held there while the reply is written under it.
     */
    anchor?: boolean | undefined
  }
>
export type ButtonProps = PartComponentProps<
  "button",
  StateOf<Parts["button"]>,
  {
    /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
    direction?: MessageScrollerDirection | undefined
    /**
     * How it gets there: as the design's `scroll-behavior` says (`auto`, the default), at once
     * (`instant`) or gliding (`smooth`).
     */
    behavior?: MessageScrollerBehavior | undefined
  }
>

const Viewport = (props: ViewportProps) => <Part of={useScroller().viewport} tag="div" {...props} />
const Content = (props: ContentProps) => <Part of={useScroller().content} tag="div" {...props} />

function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["value", "anchor"])
  const options = toSignal(() => ({ value: local.value, anchor: local.anchor }))
  const part = useScroller().item(() => options.get())
  return <Part of={part} tag="div" {...rest} />
}

function Button(props: ButtonProps): JSX.Element {
  const [local, rest] = split(props, ["direction", "behavior"])
  const options = toSignal(() => ({ direction: local.direction, behavior: local.behavior }))
  const part = useScroller().buttonPart(() => options.get())
  return <Part of={part} tag="button" {...rest} />
}

export const MessageScroller = { Root, Viewport, Content, Item, Button }
