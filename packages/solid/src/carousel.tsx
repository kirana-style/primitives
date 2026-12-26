import { within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation, PartProps, StateOf } from "@kirana-ui/core"
import type {
  CarouselIndexChangeReason,
  CarouselPlayingChangeReason,
} from "@kirana-ui/core/reasons"
import { createCarousel } from "@kirana-ui/core/carousel"
import type {
  CarouselActions,
  CarouselAutoplay,
  CarouselProps,
  CarouselState,
  Carousel as Controller,
} from "@kirana-ui/core/carousel"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createMemo, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { Part, controller, fromSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["carousel"]

const Context = createContext<Controller | null>(null)

function useCarousel(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Carousel part must be inside <Carousel.Root>")
  return made
}

type RootState = Omit<StateOf<Parts["root"]>, keyof CarouselState> & CarouselState

/**
 * The root's props. A `render` function reads its state with the carousel's own beside its
 * attributes: `index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext` and `playing`
 * (`CarouselState`), so a caller draws "2 of 5" or buttons of its own from them. On a page a server
 * draws, give the root `count`: until the slides are counted in the page, `count` is 0 without it.
 * Its actions are a caller's through `actionsRef`: `const actions = { current: null }`, then
 * `actions.current?.goTo(2)`.
 */
export type RootProps = PartComponentProps<
  "div",
  RootState,
  {
    /**
     * Which slide the view is at, from 0: the one resting where the design snaps it, by its
     * `scroll-snap-align` (the slide's start at the view's, its centre at the view's, or its
     * end at the view's).
     */
    index?: number | undefined
    /** The slide it starts at, when the caller does not hold `index`. Read once. */
    defaultIndex?: number | undefined
    /**
     * Heard as the view is about to be at another slide: `details.cancel()` keeps the index
     * as it was.
     */
    onIndexChange?:
      | ((index: number, details: ChangeDetails<CarouselIndexChangeReason>) => void)
      | undefined
    /**
     * How many slides there are, for a page a server draws, which cannot count them: until the
     * slides are counted in the page (a moment after it is there), the state's `count` says
     * it, and `atEnd` and whether `Next` is disabled follow from it. From then on the page's
     * count is what it says: every slide is in the page, so the page wins where the two
     * disagree. Left out, `count` is 0 until then.
     */
    count?: number | undefined
    /** Whether the slides go across (the default) or down. */
    orientation?: Orientation | undefined
    /** Whether going on from the last slide comes round to the first. */
    loop?: boolean | undefined
    /**
     * Whether it goes on to the next slide by itself: `true` (every 4 seconds), a delay in
     * milliseconds, or `{ delay, stopOnInteraction }`. Off by default. It waits while the
     * pointer is over the carousel, while focus is inside it, while the page is hidden, and
     * always under `prefers-reduced-motion: reduce`. Without `loop` it stops at the last slide.
     */
    autoplay?: boolean | number | CarouselAutoplay | undefined
    /** Whether it plays, with `autoplay`: the caller stops and restarts it by changing it. */
    playing?: boolean | undefined
    /** Whether it plays to begin with, when the caller does not hold `playing`. Default `true`. */
    defaultPlaying?: boolean | undefined
    /** Heard as it stops or starts playing: `details.cancel()` keeps it as it was. */
    onPlayingChange?:
      | ((playing: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) => void)
      | undefined
    /** Whether a mouse drags the slides. Default `true`. */
    allowMouseDrag?: boolean | undefined
    /**
     * Where the carousel puts its actions for a caller outside its parts: `current` holds them
     * while it is in the page, and is `null` once it is gone.
     */
    actionsRef?: { current: CarouselActions | null } | undefined
    /**
     * The words it writes for assistive technology, English by default, each to be given in the
     * page's language: `roleDescription`, what a screen reader calls the root's kind
     * (`"carousel"`), and `itemRoleDescription`, what it calls every slide's (`"slide"`). An
     * `aria-roledescription` given to the root or a slide itself wins over them. It names
     * nothing: give the root and a slide an `aria-label`, and each button its text or one.
     */
    labels?: CarouselProps["labels"]
    id?: string | undefined
  }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, [
    "index",
    "defaultIndex",
    "onIndexChange",
    "count",
    "orientation",
    "loop",
    "autoplay",
    "playing",
    "defaultPlaying",
    "onPlayingChange",
    "allowMouseDrag",
    "labels",
    "actionsRef",
    "id",
    "render",
  ])
  const generated = createUniqueId()
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createCarousel, { direction }), () => ({
    id: local.id ?? generated,
    index: local.index,
    defaultIndex: local.defaultIndex,
    count: local.count,
    orientation: local.orientation,
    loop: local.loop,
    autoplay: local.autoplay,
    playing: local.playing,
    defaultPlaying: local.defaultPlaying,
    allowMouseDrag: local.allowMouseDrag,
    labels: local.labels,
    actionsRef: local.actionsRef,
    onIndexChange: (index: number, details: ChangeDetails<CarouselIndexChangeReason>) =>
      local.onIndexChange?.(index, details),
    onPlayingChange: (playing: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) =>
      local.onPlayingChange?.(playing, details),
  }))
  const state = fromSignal(made.state)
  // The caller's `render` reads the carousel's own state beside what its attributes say.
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
export type PreviousProps = PartComponentProps<"button", StateOf<Parts["previous"]>>
export type NextProps = PartComponentProps<"button", StateOf<Parts["next"]>>
export type IndicatorProps = PartComponentProps<
  "button",
  StateOf<Parts["indicator"]>,
  { index: number }
>

const Viewport = (props: ViewportProps) => <Part of={useCarousel().viewport} tag="div" {...props} />
function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["index"])
  // A slide is its place for as long as it is in the page.
  const part = useCarousel().item(untrack(() => local.index))
  return <Part of={part} tag="div" {...rest} />
}
const Previous = (props: PreviousProps) => (
  <Part of={useCarousel().previous} tag="button" {...props} />
)
const Next = (props: NextProps) => <Part of={useCarousel().next} tag="button" {...props} />

function Indicator(props: IndicatorProps): JSX.Element {
  const [local, rest] = split(props, ["index"])
  // A button is its slide for as long as it is in the page.
  const part = useCarousel().indicator(untrack(() => local.index))
  return <Part of={part} tag="button" {...rest} />
}

export const Carousel = { Root, Viewport, Item, Previous, Next, Indicator }
