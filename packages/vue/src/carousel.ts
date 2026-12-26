import { within } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type {
  CarouselIndexChangeReason,
  CarouselPlayingChangeReason,
} from "@kirana-ui/core/reasons"
import { createCarousel } from "@kirana-ui/core/carousel"
import type {
  CarouselActions,
  CarouselProps,
  CarouselState,
  Carousel as Controller,
} from "@kirana-ui/core/carousel"
import { defineComponent, h, useId } from "vue"
import type { PropType } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { context, controller, fromSignal, optional, partComponent } from "./runtime.ts"
import type { Changes, PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"

type State = StatesOf<"carousel">

const scope = context<Controller>("Carousel")

const RootElement = partComponent("CarouselRootElement", "div", () => scope.use().root)

export type RootProps = Omit<CarouselProps, "id" | "onIndexChange" | "onPlayingChange"> & {
  id?: string | undefined
} & PartComponentProps

export type RootEmits = Changes<"index", number, ChangeDetails<CarouselIndexChangeReason>> &
  Changes<"playing", boolean, ChangeDetails<CarouselPlayingChangeReason>>

/**
 * `v-model:index`, `v-model:playing`, `@index-change="(index, details) => …"` and
 * `@playing-change`. Its default slot is given its state with the carousel's own beside its
 * attributes (`v-slot="{ state }"`: `state.index`, `state.count`, `state.atStart`, `state.atEnd`,
 * `state.canPrevious`, `state.canNext`, `state.playing`), so a caller draws "2 of 5" or buttons of
 * its own from them. On a page a server draws, give it `:count`: until the slides are counted in
 * the page, `state.count` is 0 without it. Its actions are a caller's through `:actions-ref`:
 * `const actions = { current: null }`, then `actions.current?.goTo(2)`.
 */
const Root = defineComponent({
  name: "CarouselRoot",
  inheritAttrs: false,
  props: {
    index: optional(Number),
    defaultIndex: Number,
    count: Number,
    orientation: String as PropType<Orientation>,
    loop: Boolean,
    autoplay: {
      type: [Boolean, Number, Object] as PropType<CarouselProps["autoplay"]>,
      default: undefined as unknown,
    },
    playing: optional(Boolean),
    defaultPlaying: optional(Boolean),
    allowMouseDrag: optional(Boolean),
    labels: Object as PropType<CarouselProps["labels"]>,
    actionsRef: {
      type: Object as PropType<{ current: CarouselActions | null }>,
      default: undefined as unknown,
    },
    id: String,
  },
  emits: ["update:index", "indexChange", "update:playing", "playingChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const direction = useDirectionAround()
    const made = controller(within(createCarousel, { direction }), () => ({
      id: props.id ?? generated,
      index: props.index,
      defaultIndex: props.defaultIndex,
      count: props.count,
      orientation: props.orientation,
      loop: props.loop,
      autoplay: props.autoplay as CarouselProps["autoplay"],
      playing: props.playing,
      defaultPlaying: props.defaultPlaying,
      allowMouseDrag: props.allowMouseDrag,
      labels: props.labels as CarouselProps["labels"],
      actionsRef: props.actionsRef as CarouselProps["actionsRef"],
      onIndexChange: (index: number, details: ChangeDetails<CarouselIndexChangeReason>) => {
        emit("indexChange", index, details)
        if (!details.canceled) emit("update:index", index)
      },
      onPlayingChange: (playing: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) => {
        emit("playingChange", playing, details)
        if (!details.canceled) emit("update:playing", playing)
      },
    }))
    scope.provide(made)
    const state = fromSignal(made.state)
    return () =>
      h(RootElement, attrs, {
        default: (given: { state: Record<string, unknown> }) =>
          slots.default?.({ state: { ...given.state, ...state.value } }),
      })
  },
}) as unknown as PartComponent<
  "div",
  Omit<State["root"], keyof CarouselState> & CarouselState,
  RootProps,
  RootEmits
>

export type ViewportProps = PartComponentProps
export type PreviousProps = PartComponentProps
export type NextProps = PartComponentProps
const Viewport = partComponent<"div", State["viewport"]>(
  "CarouselViewport",
  "div",
  () => scope.use().viewport
)
const Previous = partComponent<"button", State["previous"]>(
  "CarouselPrevious",
  "button",
  () => scope.use().previous
)
const Next = partComponent<"button", State["next"]>(
  "CarouselNext",
  "button",
  () => scope.use().next
)

export interface ItemProps extends PartComponentProps {
  /**
   * Its place among the slides, from 0. Left out, its place in the page, once it is there:
   * give it on a page a server draws, which cannot count them.
   */
  index?: number | undefined
}

const Item = defineComponent({
  name: "CarouselItem",
  inheritAttrs: false,
  props: { index: Number },
  setup(props, { attrs, slots }) {
    const part = scope.use().item(props.index)
    const Element = partComponent("CarouselItemElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["item"], ItemProps>

export interface IndicatorProps extends PartComponentProps {
  /** The slide it goes to, from 0. */
  index: number
}

const Indicator = defineComponent({
  name: "CarouselIndicator",
  inheritAttrs: false,
  props: { index: { type: Number, required: true } },
  setup(props, { attrs, slots }) {
    const part = scope.use().indicator(props.index)
    const Element = partComponent("CarouselIndicatorElement", "button", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"button", State["indicator"], IndicatorProps>

export const Carousel = { Root, Viewport, Item, Previous, Next, Indicator }
