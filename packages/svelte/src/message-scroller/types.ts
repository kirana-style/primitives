import type {
  MessageScrollerBehavior,
  MessageScrollerDirection,
  MessageScrollerProps,
  MessageScrollerState,
} from "@kirana-ui/core/message-scroller"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

/** What the root's `child` snippet is told: its attributes' state and where the reader is. */
export type RootState = StateFor<"messageScroller", "root"> & MessageScrollerState

/**
 * The root's props. Its `child` snippet is given its state with where the reader is beside its
 * attributes (`state.currentItem`, `state.itemsInView`), so an outline or a status beside the
 * conversation draws from them.
 */
export type RootProps = PartAttributes<"div", RootState, Controlled<MessageScrollerProps>>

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
    /**
     * How it gets there: as the design's `scroll-behavior` says (`auto`, the default), at once
     * (`instant`) or gliding (`smooth`).
     */
    behavior?: MessageScrollerBehavior | undefined
  }
>
