import { computed } from "@kirana-ui/core"
import type { Part } from "@kirana-ui/core"
import { createCarousel } from "@kirana-ui/core/carousel"
import type { Carousel, CarouselProps } from "@kirana-ui/core/carousel"

import { once } from "./around.ts"
import { defineElement } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

const indexOf = (element: HTMLElement) => Number(element.getAttribute("kui-index") ?? 0)
const slides = new WeakMap<HTMLElement, Part>()

/** `autoplay` as an attribute: present is `true`, a number is the delay; an object as a property. */
function toAutoplay(given: unknown): CarouselProps["autoplay"] {
  if (given === "" || given === "true" || given === true) return true
  if (given == null || given === "false" || given === false) return undefined
  if (typeof given === "string") return Number(given)
  return given as CarouselProps["autoplay"]
}

/**
 * `<kui-carousel>` around `kui-part="root"`, a `viewport` with an `item` for each slide
 * (`kui-index`, from 0, or its place in the page when it has none), `previous` and `next` buttons,
 * and an `indicator` button for a slide (`kui-index`). `index`, `default-index`, `count` (the
 * slides in the page, once they are counted, when it is left out), `orientation`, `loop`,
 * `autoplay` (present, or a delay in milliseconds; `{ delay, stopOnInteraction }` as a property),
 * `playing`, `default-playing`, `allow-mouse-drag`, and as properties `actionsRef` and `labels`
 * (`{ roleDescription, itemRoleDescription }`, the words it writes); it tells `index-change` and
 * `playing-change`. Its `controller` has the rest: `controller.state` (`index`, `count`,
 * `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`), and `goTo(index)`, `goToNext()`,
 * `goToPrevious()`, `play()` and `stop()` to move it from outside.
 */
export const tag = defineElement<CarouselProps, Carousel>({
  tag: "kui-carousel",
  props: {
    index: "number",
    "default-index": "number",
    count: "number",
    orientation: "string",
    loop: "boolean",
    autoplay: "string",
    playing: "boolean",
    "default-playing": "boolean",
    "allow-mouse-drag": "boolean",
  },
  properties: ["actionsRef", "labels"],
  create: (props) =>
    createCarousel(
      computed(() => {
        const own = props.get()
        return { ...own, autoplay: toAutoplay(own.autoplay) }
      })
    ),
  changes: {
    onIndexChange: { event: "index-change", prop: "index" },
    onPlayingChange: { event: "playing-change", prop: "playing" },
  },
  parts: {
    root: (controller) => controller.root,
    viewport: (controller) => controller.viewport,
    // A slide with no `kui-index` is counted from the page, and made once for its element.
    item: (controller, element) =>
      once(slides, element, () =>
        controller.item(element.hasAttribute("kui-index") ? indexOf(element) : undefined)
      ),
    previous: (controller) => controller.previous,
    next: (controller) => controller.next,
    indicator: (controller, element) => controller.indicator(indexOf(element)),
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-carousel": ElementOf<
      typeof tag,
      {
        "index-change": ["onIndexChange", "index"]
        "playing-change": ["onPlayingChange", "playing"]
      }
    >
  }
}
