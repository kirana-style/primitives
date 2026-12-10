import type { CarouselProps, CarouselState } from "@kirana-ui/core/carousel"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

/**
 * What the root's `child` snippet is told: its attributes' state and the carousel's own. Its
 * `children` snippet is told nothing.
 */
export type RootState = Omit<StateFor<"carousel", "root">, keyof CarouselState> & CarouselState

/**
 * The root's props: `bind:index` and `bind:playing`. Its `child` snippet is given its state with
 * the carousel's own beside its attributes (`state.index`, `state.count`, `state.atStart`,
 * `state.atEnd`, `state.canPrevious`, `state.canNext`, `state.playing`), so a caller draws "2 of 5"
 * or buttons of its own from them, and the root's element with them (`<div {...props}>`). Its
 * `children` snippet is given nothing. On a page a server draws, give it `count`: until the slides
 * are counted in the page, `state.count` is 0 without it. Its actions are a caller's through
 * `actionsRef`: `const actions = { current: null }`, then `actions.current?.goTo(2)`.
 */
export type RootProps = PartAttributes<"div", RootState, Controlled<CarouselProps>>

export type ViewportProps = PartAttributes<"div", StateFor<"carousel", "viewport">>

export type ItemProps = PartAttributes<
  "div",
  StateFor<"carousel", "item">,
  {
    /**
     * Its place among the items, from 0. Left out, its place in the page, once it is there:
     * give it on a page a server draws, which cannot count them.
     */
    index?: number | undefined
  }
>

export type PreviousProps = PartAttributes<"button", StateFor<"carousel", "previous">>

export type NextProps = PartAttributes<"button", StateFor<"carousel", "next">>

export type IndicatorProps = PartAttributes<
  "button",
  StateFor<"carousel", "indicator">,
  {
    /** The item it goes to, from 0. */
    index: number
  }
>
