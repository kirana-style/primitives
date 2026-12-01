import type {
  MessageScrollerDirection,
  MessageScrollerProps,
} from "@kirana-ui/core/message-scroller"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

export type RootProps = PartAttributes<
  "div",
  StateFor<"messageScroller", "root">,
  Controlled<MessageScrollerProps>
>

export type ViewportProps = PartAttributes<"div", StateFor<"messageScroller", "viewport">>

export type ContentProps = PartAttributes<"div", StateFor<"messageScroller", "content">>

export type ItemProps = PartAttributes<
  "div",
  StateFor<"messageScroller", "item">,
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

export type ButtonProps = PartAttributes<
  "button",
  StateFor<"messageScroller", "button">,
  {
    /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
    direction?: MessageScrollerDirection | undefined
  }
>
