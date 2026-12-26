import {
  DestroyRef,
  Directive,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal as angularSignal,
  untracked,
} from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { effect, sameProps } from "@kirana-ui/core"
import type { ChangeDetails, Orientation, StateOf } from "@kirana-ui/core"
import type {
  CarouselIndexChangeReason,
  CarouselPlayingChangeReason,
} from "@kirana-ui/core/reasons"
import { createCarousel } from "@kirana-ui/core/carousel"
import type {
  Carousel,
  CarouselActions,
  CarouselProps,
  CarouselState,
} from "@kirana-ui/core/carousel"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"

import { KP_DIRECTION } from "./direction-token"
import { KpIds, hostPart, inputsSignal, mounted, onServer, statePart } from "./runtime"

type Parts = Vocabulary["carousel"]

/** `autoplay` as an attribute: present is `true`, a number is the delay. */
const toAutoplay = (value: unknown): CarouselProps["autoplay"] => {
  if (value === "" || value === true || value === "true") return true
  if (value == null || value === false || value === "false") return undefined
  if (typeof value === "string") return numberAttribute(value)
  return value as CarouselProps["autoplay"]
}
const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value))
const optionalBoolean = (value: unknown) => (value == null ? undefined : booleanAttribute(value))

/**
 * `<div kpCarousel #carousel="kpCarousel">`: `[(index)]`, `[(playing)]`. `state()` is its state for
 * the template, its attributes' with the carousel's own beside them (`carousel.state().index`,
 * `count`, `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`); on a page a server draws, give
 * it `[count]`, or `count` is 0 until the slides are counted. Its actions are a caller's through
 * `[actionsRef]` (`{ current: null }`, then `actions.current?.goTo(2)`), or the `controller`
 * itself: `carousel.controller.goTo(2)`.
 */
@Directive({ selector: "[kpCarousel]", exportAs: "kpCarousel" })
export class KpCarousel implements OnInit {
  /**
   * Which slide the view is at, from 0: the one resting where the design snaps it, by its
   * `scroll-snap-align`: `[(index)]`.
   */
  readonly index = model<number | undefined>(undefined)
  readonly defaultIndex = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })
  /**
   * How many slides there are, for a page a server draws, which cannot count them: until the
   * slides are counted in the page (a moment after it is there), `state().count` says it, and
   * `atEnd` and whether `Next` is disabled follow from it. From then on the page's count is
   * what it says: every slide is in the page, so the page wins where the two disagree. Left
   * out, `count` is 0 until then.
   */
  readonly count = input(undefined, { transform: optionalNumber })
  readonly orientation = input<Orientation>()
  readonly loop = input(false, { transform: booleanAttribute })
  /**
   * Whether it goes on to the next slide by itself: present (every 4 seconds), a delay in
   * milliseconds, or `{ delay, stopOnInteraction }`. Off by default. It waits while the pointer
   * is over the carousel, while focus is inside it, while the page is hidden, and always under
   * `prefers-reduced-motion: reduce`. Without `loop` it stops at the last slide.
   */
  readonly autoplay = input<CarouselProps["autoplay"], unknown>(undefined, {
    transform: toAutoplay,
  })
  /** Whether it plays, with `autoplay`: `[(playing)]`. */
  readonly playing = model<boolean | undefined>(undefined)
  /** Whether it plays to begin with, when the caller does not hold `playing`. Default `true`. */
  readonly defaultPlaying = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /** Whether a mouse drags the slides. Default `true`. */
  readonly allowMouseDrag = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /**
   * Where the carousel puts its actions for a caller outside its parts: `current` holds them
   * while it is in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: CarouselActions | null }>()
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `roleDescription`, what a screen reader calls the root's kind
   * (`"carousel"`), and `itemRoleDescription`, what it calls every slide's (`"slide"`). An
   * `aria-roledescription` given to the root or a slide itself wins over them. It names
   * nothing: give the root and a slide an `aria-label`, and each button its text or one.
   */
  readonly labels = input<CarouselProps["labels"]>()
  readonly kpId = input<string>()
  readonly indexChanged = output<{
    index: number
    details: ChangeDetails<CarouselIndexChangeReason>
  }>()
  /** About to stop or start playing; `details.cancel()` keeps it as it was. */
  readonly playingChanged = output<{
    playing: boolean
    details: ChangeDetails<CarouselPlayingChangeReason>
  }>()

  controller!: Carousel
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly destroy = inject(DestroyRef)
  private readonly server = onServer()
  private readonly part = statePart<StateOf<Parts["root"]>>()
  private readonly own = angularSignal<CarouselState>(
    {
      index: 0,
      count: 0,
      atStart: true,
      atEnd: false,
      playing: false,
      canPrevious: false,
      canNext: true,
    },
    { equal: sameProps as unknown as (a: CarouselState, b: CarouselState) => boolean }
  )
  /** The root's state: its `data-*` attributes' and the carousel's own. */
  readonly state = computed(() => ({ ...this.part.state(), ...this.own() }))
  private readonly mount = mounted()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    index: this.index(),
    defaultIndex: this.defaultIndex(),
    count: this.count(),
    orientation: this.orientation(),
    loop: this.loop(),
    autoplay: this.autoplay(),
    playing: this.playing(),
    defaultPlaying: this.defaultPlaying(),
    allowMouseDrag: this.allowMouseDrag(),
    actionsRef: this.actionsRef(),
    labels: this.labels(),
    onIndexChange: (index: number, details: ChangeDetails<CarouselIndexChangeReason>) => {
      this.indexChanged.emit({ index, details })
      // Written back only to a caller who holds it.
      if (!details.canceled && this.index() !== undefined) {
        this.index.set(index)
        this.props.sync()
      }
    },
    onPlayingChange: (playing: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) => {
      this.playingChanged.emit({ playing, details })
      if (!details.canceled && this.playing() !== undefined) {
        this.playing.set(playing)
        this.props.sync()
      }
    },
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createCarousel(this.props(), { direction: this.around?.direction })
    this.part(this.controller.root)
    const { state } = this.controller
    if (this.server) this.own.set(state.peek())
    else
      this.destroy.onDestroy(
        effect(() => {
          const next = state.get()
          untracked(() => this.own.set(next))
        })
      )
    this.mount(this.controller)
  }
}

function part(name: "viewport" | "previous" | "next") {
  const root = inject(KpCarousel)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpCarouselViewport]" })
export class KpCarouselViewport implements OnInit {
  private readonly init = part("viewport")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpCarouselPrevious]" })
export class KpCarouselPrevious implements OnInit {
  private readonly init = part("previous")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpCarouselNext]" })
export class KpCarouselNext implements OnInit {
  private readonly init = part("next")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpCarouselItem]" })
export class KpCarouselItem implements OnInit {
  /**
   * Its place among the slides, from 0. Left out, its place in the page, once it is there:
   * give it on a page a server draws, which cannot count them.
   */
  readonly index = input<number | undefined, unknown>(undefined, {
    transform: (given: unknown) => (given == null ? undefined : numberAttribute(given)),
  })
  private readonly root = inject(KpCarousel)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.item(this.index()))
  }
}

@Directive({ selector: "[kpCarouselIndicator]" })
export class KpCarouselIndicator implements OnInit {
  readonly index = input.required<number, unknown>({ transform: numberAttribute })
  private readonly root = inject(KpCarousel)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.indicator(this.index()))
  }
}
