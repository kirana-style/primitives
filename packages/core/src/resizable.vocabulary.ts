import { defineComponent } from "./part.ts"
import { DISABLED, state, valued } from "./states.ts"

const ORIENTATION = valued(
  "data-orientation",
  ["horizontal", "vertical"],
  "Whether the panels are side by side or one over the other."
)

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const resizableVocabulary = defineComponent({
  group: {
    description:
      "The panels and the bars between them. A design lays it out as a flex box: `display: flex`, and `flex-direction: column` when it is vertical. A group in a panel that is a flex box itself takes `min-width: 0` and `min-height: 0`, or what it holds widens the panel.",
    states: { orientation: ORIENTATION, disabled: DISABLED },
    callbacks: {
      onSizesChange: { reasons: ["drag", "keyboard", "group-resize", "imperative-action"] },
      onLayoutChange: { reasons: ["drag", "keyboard", "group-resize", "imperative-action"] },
    },
  },
  panel: {
    inside: "group",
    repeated: true,
    description:
      "One panel. It carries its share of the group, written as its `flex` with `min-width: 0` and `min-height: 0`, so what it holds cannot keep it past its share (a length not yet measured against the group, as a server draws it, is written as `flex: 0 0 <length>`). Its `overflow` is the design's, and so is how its content is laid out: the panel is a flex item of the group and draws no box of its own around what it holds, so a child that should fill it takes `flex: 1` (or the panel is given `display: grid`), and one that scrolls takes `overflow: auto`.",
    states: {
      orientation: ORIENTATION,
      collapsed: state(
        "data-collapsed",
        "Present while a collapsible panel is folded to its collapsed size."
      ),
    },
    variables: { "--panel-size": "The panel's share, in hundredths of the group." },
    callbacks: {
      onResize: {
        reasons: ["drag", "keyboard", "group-resize", "imperative-action"],
        cancelable: false,
      },
    },
  },
  handle: {
    inside: "group",
    repeated: true,
    description:
      "The bar between two panels: dragged, or moved with the arrows, Home and End; Enter folds the collapsible panel beside it, or opens it again. A design gives it its thickness and `flex-shrink: 0`, so the panels do not squeeze it.",
    states: {
      orientation: ORIENTATION,
      dragging: state("data-dragging", "Present while the bar is dragged."),
      disabled: DISABLED,
    },
  },
})
