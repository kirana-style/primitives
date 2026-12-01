import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type {
  MessageScroller as Controller,
  MessageScrollerActions,
  MessageScrollerDirection,
  MessageScrollerInitial,
} from "@kirana-ui/core/message-scroller"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, controller, split, toSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["messageScroller"]

const Context = createContext<Controller | null>(null)

function useScroller(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A MessageScroller part must be inside <MessageScroller.Root>")
  return made
}

export type RootProps = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  {
    initial?: MessageScrollerInitial
    threshold?: number
    follow?: boolean
    scrollMargin?: number
    peek?: number
    keepPlace?: boolean
    onAtBottomChange?: (atBottom: boolean, details: ChangeDetails) => void
    onAtTopChange?: (atTop: boolean, details: ChangeDetails) => void
    /**
     * An object of the caller's whose `current` is set to the scroller's actions while its
     * viewport is in the page, and to `null` after.
     */
    actionsRef?: { current: MessageScrollerActions | null }
    id?: string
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
    "onAtBottomChange",
    "onAtTopChange",
    "actionsRef",
    "id",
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
    actionsRef: local.actionsRef,
    onAtBottomChange: (atBottom: boolean, details: ChangeDetails) =>
      local.onAtBottomChange?.(atBottom, details),
    onAtTopChange: (atTop: boolean, details: ChangeDetails) =>
      local.onAtTopChange?.(atTop, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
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
    value?: string
    /**
     * Whether this item begins a turn: added at the end, it is brought to the top of the view
     * and held there while the reply is written under it.
     */
    anchor?: boolean
  }
>
export type ButtonProps = PartComponentProps<
  "button",
  StateOf<Parts["button"]>,
  {
    /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
    direction?: MessageScrollerDirection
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
  const [local, rest] = split(props, ["direction"])
  const options = toSignal(() => ({ direction: local.direction }))
  const part = useScroller().buttonPart(() => options.get())
  return <Part of={part} tag="button" {...rest} />
}

export const MessageScroller = { Root, Viewport, Content, Item, Button }
