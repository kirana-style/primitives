import type { StateOf } from "@kirana-ui/core"
import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type {
  MessageScroller as Controller,
  MessageScrollerDirection,
  MessageScrollerProps,
} from "@kirana-ui/core/message-scroller"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useMemo } from "react"
import type { ReactElement } from "react"

import { parts, useController, useOptions, usePart } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["messageScroller"]

const Context = createContext<Controller | null>(null)

function useScroller(part: string): Controller {
  const controller = useContext(Context)
  if (!controller)
    throw new Error(`<MessageScroller.${part}> must be inside <MessageScroller.Root>`)
  return controller
}

export type RootProps = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<MessageScrollerProps, "id"> & { id?: string }
>

function Root({
  initial,
  threshold,
  follow,
  scrollMargin,
  peek,
  keepPlace,
  onAtBottomChange,
  onAtTopChange,
  actionsRef,
  id,
  ...rest
}: RootProps): ReactElement {
  const controller = useController<MessageScrollerProps, Controller>(createMessageScroller, {
    initial,
    threshold,
    follow,
    scrollMargin,
    peek,
    keepPlace,
    onAtBottomChange,
    onAtTopChange,
    actionsRef,
    id,
  })
  return (
    <Context.Provider value={controller}>{usePart(controller.root, "div", rest)}</Context.Provider>
  )
}

export type ViewportProps = PartComponentProps<"div", StateOf<Parts["viewport"]>>

const Viewport = (props: ViewportProps) => usePart(useScroller("Viewport").viewport, "div", props)
export type ContentProps = PartComponentProps<"div", StateOf<Parts["content"]>>

const Content = (props: ContentProps) => usePart(useScroller("Content").content, "div", props)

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

function Item({ value, anchor, ...props }: ItemProps): ReactElement {
  const controller = useScroller("Item")
  const options = useOptions({ value, anchor })
  const part = useMemo(() => controller.item(() => options.get()), [controller, options])
  return usePart(part, "div", props)
}

export type ButtonProps = PartComponentProps<
  "button",
  StateOf<Parts["button"]>,
  {
    /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
    direction?: MessageScrollerDirection
  }
>

function Button({ direction, ...props }: ButtonProps): ReactElement {
  const controller = useScroller("Button")
  const options = useOptions({ direction })
  const part = useMemo(() => controller.buttonPart(() => options.get()), [controller, options])
  return usePart(part, "button", props)
}

export const MessageScroller = /* @__PURE__ */ parts("MessageScroller", {
  Root,
  Viewport,
  Content,
  Item,
  Button,
})
