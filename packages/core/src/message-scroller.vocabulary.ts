import { defineComponent } from "./part.ts"
import { state, valued } from "./states.ts"

const AT_BOTTOM = state("data-at-bottom", "Present while the newest message is in view.")
const AT_TOP = state("data-at-top", "Present while the first message is in view.")
const ENDS = {
  atTop: AT_TOP,
  atBottom: AT_BOTTOM,
  hasOverflowY: state(
    "data-has-overflow-y",
    "Present while there is more to scroll to: not both ends are in view."
  ),
}

export const messageScrollerVocabulary = defineComponent({
  root: {
    description: "What holds the conversation and its buttons.",
    states: ENDS,
    callbacks: {
      onAtBottomChange: {
        reasons: [
          "initial",
          "content-change",
          "scroll",
          "button-press",
          "imperative-action",
          "scroll-to-bottom",
          "scroll-to-top",
          "scroll-to-item",
        ],
        cancelable: false,
      },
      onAtTopChange: {
        reasons: [
          "initial",
          "content-change",
          "scroll",
          "button-press",
          "imperative-action",
          "scroll-to-bottom",
          "scroll-to-top",
          "scroll-to-item",
        ],
        cancelable: false,
      },
      onCurrentItemChange: {
        reasons: [
          "content-change",
          "scroll",
          "button-press",
          "imperative-action",
          "scroll-to-bottom",
          "scroll-to-top",
          "scroll-to-item",
        ],
        cancelable: false,
      },
      onItemsInViewChange: {
        reasons: [
          "content-change",
          "scroll",
          "button-press",
          "imperative-action",
          "scroll-to-bottom",
          "scroll-to-top",
          "scroll-to-item",
        ],
        cancelable: false,
      },
    },
  },
  viewport: {
    inside: "root",
    description:
      "What scrolls: a region reached by the keyboard, named \"Messages\" until the root's `labels` word it in the page's language. A `role` or an `aria-label` of the caller's wins.",
    states: ENDS,
  },
  content: {
    inside: "viewport",
    description:
      "The messages, a log: what grows as one is written. A `role` or an `aria-relevant` of the caller's wins.",
  },
  item: {
    inside: "content",
    repeated: true,
    optional: true,
    description:
      "A message or any row, a direct child of the content: named by its `value`, and an anchor when it begins a turn.",
    states: {
      inView: state(
        "data-in-view",
        "Present while it is in view: it reaches below the line a turn rests at (`peek` below the top of the view, past `scrollMargin` and the content's own padding) and above the bottom of the view."
      ),
      current: state(
        "data-current",
        "Present on the turn the reader is in: the last anchor whose top has reached the line a turn rests at, kept after its top has gone above the view."
      ),
    },
  },
  button: {
    inside: "root",
    repeated: true,
    description:
      "Goes to the newest message, or to the first with `direction` `top`. Inert while that end is in view.",
    states: {
      direction: valued("data-direction", ["top", "bottom"], "The end it goes to."),
      active: state("data-active", "Present while there is more to scroll to its way."),
      atTop: AT_TOP,
      atBottom: AT_BOTTOM,
    },
  },
})
