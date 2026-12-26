import { defineComponent } from "./part.ts"
import { DISABLED, state, valued } from "./states.ts"

const ORIENTATION = valued(
  "data-orientation",
  ["horizontal", "vertical"],
  "Whether the slides go across or down."
)
const CURRENT = state("data-current", "Present on the slide the view is at, and on its button.")
const PLAYING = state(
  "data-playing",
  "Present while it plays by itself (`autoplay`, and `playing`): a pause for the pointer, focus, a hidden page or reduced motion leaves it."
)
const DRAGGING = state(
  "data-dragging",
  "Present while a mouse drags the slides: the design's `cursor: grabbing`, say."
)

export const carouselVocabulary = defineComponent({
  root: {
    description:
      'The carousel: a region, named by the caller. A screen reader calls it a "carousel", or what `labels` says; an `aria-roledescription` given to it wins.',
    states: { orientation: ORIENTATION, playing: PLAYING },
    callbacks: {
      onIndexChange: {
        reasons: [
          "next",
          "previous",
          "indicator",
          "keyboard",
          "drag",
          "scroll",
          "autoplay",
          "imperative-action",
        ],
      },
      onPlayingChange: {
        reasons: [
          "next",
          "previous",
          "indicator",
          "keyboard",
          "drag",
          "scroll",
          "end",
          "imperative-action",
        ],
      },
    },
  },
  viewport: {
    inside: "root",
    description:
      'What scrolls. The slides are its children; the design snaps them (`scroll-snap-type`) and says whether a step glides (`scroll-behavior`). A mouse drags it: while it does, and until the view is at rest, its `style` holds `scroll-snap-type: none`. It is a tab stop (`tabindex="0"`), so the keyboard reaches it: the arrows, Home and End go a slide (the carousel takes them, with `preventDefault`), and Page Up, Page Down and Space scroll it as the browser does. Previous, Next and each indicator name it with `aria-controls`. Give it a `:focus-visible` style: the library draws none.',
    states: { orientation: ORIENTATION, dragging: DRAGGING },
  },
  item: {
    inside: "viewport",
    repeated: true,
    description:
      "One slide. The design says where it rests in the view with `scroll-snap-align`: `start`, `center` or `end` (`none` is read as `start`), its `scroll-margin` and the view's `scroll-padding` counted, as the browser counts them. The carousel goes to that place, and the slide resting there is the current one; one that cannot reach it because the run ends there (the first slides centred or at the end, the last centred or at the start) rests where the run ends. A screen reader calls it a \"slide\", or what the root's `labels` says for every slide; an `aria-roledescription` given to one wins.",
    states: { orientation: ORIENTATION, current: CURRENT },
  },
  previous: { inside: "root", description: "Goes back a slide.", states: { disabled: DISABLED } },
  next: { inside: "root", description: "Goes on a slide.", states: { disabled: DISABLED } },
  indicator: {
    inside: "root",
    repeated: true,
    description: "A button for one slide.",
    states: { current: CURRENT },
  },
})
