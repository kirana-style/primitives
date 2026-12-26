import { stateOf, within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createCarousel } from "@kirana-ui/core/carousel"
import type { Carousel as Controller, CarouselProps, CarouselState } from "@kirana-ui/core/carousel"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useMemo } from "react"
import type { ReactElement } from "react"

import { DirectionContext } from "./direction-context.ts"
import { parts, useController, usePart, useSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["carousel"]

const Context = createContext<Controller | null>(null)

function useCarousel(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<Carousel.${part}> must be inside <Carousel.Root>`)
  return controller
}

/**
 * The root's props. A `render` function is given its state with the carousel's own beside its
 * attributes: `index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext` and `playing`
 * (`CarouselState`), so a caller draws "2 of 5" or buttons of its own from them. On a page a server
 * draws, give the root `count`: until the slides are counted in the page, `count` is 0 without it.
 * Its actions (`goTo`, `goToNext`, `goToPrevious`, `play`, `stop`, with `canPrevious` and `canNext`) are a caller's through
 * `actionsRef`: `const actions = useRef<CarouselActions | null>(null)`, then
 * `actions.current?.goTo(2)`.
 */
export type RootProps = PartComponentProps<
  "div",
  Omit<StateOf<Parts["root"]>, keyof CarouselState> & CarouselState,
  Omit<CarouselProps, "id"> & { id?: string | undefined }
>

function Root({
  index,
  defaultIndex,
  onIndexChange,
  count,
  orientation,
  loop,
  autoplay,
  playing,
  defaultPlaying,
  onPlayingChange,
  allowMouseDrag,
  actionsRef,
  labels,
  id,
  ...rest
}: RootProps): ReactElement {
  const direction = useContext(DirectionContext) ?? undefined
  const controller = useController<CarouselProps, Controller>(
    within(createCarousel, { direction }),
    {
      index,
      defaultIndex,
      onIndexChange,
      count,
      orientation,
      loop,
      autoplay,
      playing,
      defaultPlaying,
      onPlayingChange,
      allowMouseDrag,
      actionsRef,
      labels,
      id,
    }
  )
  const own = useSignal(controller.root.props)
  const state = useSignal(controller.state)
  return (
    <Context.Provider value={controller}>
      {usePart(controller.root, "div", rest, {
        ...(stateOf(own) as Omit<StateOf<Parts["root"]>, keyof CarouselState>),
        ...state,
      })}
    </Context.Provider>
  )
}

export type ViewportProps = PartComponentProps<"div", StateOf<Parts["viewport"]>>

const Viewport = (props: ViewportProps) => usePart(useCarousel("Viewport").viewport, "div", props)

export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    /**
     * Its place among the slides, from 0. Left out, its place in the page, once it is there:
     * give it on a page a server draws, which cannot count them.
     */
    index?: number | undefined
  }
>

function Item({ index, ...props }: ItemProps): ReactElement {
  const controller = useCarousel("Item")
  const part = useMemo(() => controller.item(index), [controller, index])
  return usePart(part, "div", props)
}

export type PreviousProps = PartComponentProps<"button", StateOf<Parts["previous"]>>

const Previous = (props: PreviousProps) =>
  usePart(useCarousel("Previous").previous, "button", props)
export type NextProps = PartComponentProps<"button", StateOf<Parts["next"]>>

const Next = (props: NextProps) => usePart(useCarousel("Next").next, "button", props)

export type IndicatorProps = PartComponentProps<
  "button",
  StateOf<Parts["indicator"]>,
  {
    /** The slide it goes to, from 0. */
    index: number
  }
>

function Indicator({ index, ...props }: IndicatorProps): ReactElement {
  const controller = useCarousel("Indicator")
  const part = useMemo(() => controller.indicator(index), [controller, index])
  return usePart(part, "button", props)
}

export const Carousel = /* @__PURE__ */ parts("Carousel", {
  Root,
  Viewport,
  Item,
  Previous,
  Next,
  Indicator,
})
