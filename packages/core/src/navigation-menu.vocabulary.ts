import { defineComponent } from "./part.ts"
import {
  ANCHORED,
  ANCHOR_HIDDEN,
  DISABLED,
  EITHER_FRAME,
  EITHER_OPEN,
  OPEN,
  PLACEMENT,
  PRESSED,
  TRANSITION,
  state,
  valued,
} from "./states.ts"

const ORIENTATION = valued(
  "data-orientation",
  ["horizontal", "vertical"],
  "Whether the list is a row or a column."
)
const POPUP_OPEN = state("data-popup-open", "Present while the item's content is shown.")
const MENU_OPEN = state("data-open", "Present while an item's content is shown.")

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const navigationMenuVocabulary = defineComponent({
  root: {
    description: "The navigation.",
    states: {
      orientation: ORIENTATION,
      open: MENU_OPEN,
      nested: state(
        "data-nested",
        "Present on a navigation menu inside another's content: a submenu of it."
      ),
    },
    callbacks: {
      onValueChange: {
        reasons: [
          "trigger-press",
          "trigger-hover",
          "list-navigation",
          "link-press",
          "focus-out",
          "escape-key",
          "outside-press",
          "imperative-action",
        ],
      },
    },
  },
  list: {
    inside: "root",
    description: "The row of items.",
    states: { orientation: ORIENTATION, open: MENU_OPEN },
  },
  item: {
    inside: "list",
    repeated: true,
    description:
      "One item of the list: a link, or a trigger with its content. Its `value` tells it from the others; an item that is given none makes its own.",
  },
  trigger: {
    inside: "item",
    description: "The button that shows an item's content.",
    states: { popupOpen: POPUP_OPEN, pressed: PRESSED, disabled: DISABLED },
  },
  icon: {
    inside: "trigger",
    description: "A mark on a trigger that shows whether its content is open.",
    states: { popupOpen: POPUP_OPEN },
  },
  content: {
    inside: "item",
    description: "What an item shows. It is drawn in the viewport every item shares.",
    states: {
      ...TRANSITION,
      activationDirection: valued(
        "data-activation-direction",
        ["left", "right", "up", "down"],
        "Which way it came from: the item before it, or after; `up` and `down` when the list is a column."
      ),
    },
    exclusive: EITHER_FRAME,
  },
  link: {
    inside: ["content", "item", "list"],
    repeated: true,
    description: "A link, in the list or in an item's content.",
    states: { active: state("data-active", "Present on the link of the page the reader is on.") },
  },
  portal: {
    description:
      "Draws what it holds at the end of `<body>`, or in the container a `PortalProvider` names. It draws no element.",
    inside: "root",
  },
  positioner: {
    inside: "portal",
    description: "Places the popup against the open item's trigger. It carries the geometry.",
    states: {
      ...OPEN,
      ...PLACEMENT,
      anchorHidden: ANCHOR_HIDDEN,
      instant: state(
        "data-instant",
        "Present while it should move at once: as it is first drawn, and while the window is resized."
      ),
    },
    exclusive: EITHER_OPEN,
    variables: {
      ...ANCHORED,
      "--positioner-width": "The open content's width, measured as the popup's is.",
      "--positioner-height": "The open content's height, measured as the popup's is.",
    },
  },
  popup: {
    inside: "positioner",
    description: "The panel every item's content is shown in.",
    states: { ...TRANSITION, ...PLACEMENT, anchorHidden: ANCHOR_HIDDEN },
    exclusive: EITHER_FRAME,
    variables: {
      "--popup-width":
        "The open content's width, measured by what it holds, not by the popup it lies in: a content that fills the popup (`width: auto`, `height: 100%`) gives its own. One with no width of its own is measured at its widest (`max-content`).",
      "--popup-height":
        "The open content's height, measured by what it holds at that width, not by the popup it lies in.",
    },
  },
  viewport: {
    inside: "popup",
    description:
      "Where the contents are drawn, inside the popup. For the moment a content is measured, it is laid out as a column at its widest, each content at its own size, and put back before anything is drawn.",
  },
  arrow: {
    inside: "popup",
    description: "An element that points at the open item's trigger.",
    exclusive: EITHER_OPEN,
    states: {
      ...OPEN,
      ...PLACEMENT,
      uncentered: state(
        "data-uncentered",
        "Present when the arrow cannot sit at the trigger's centre."
      ),
    },
  },
  backdrop: {
    inside: "portal",
    description: "An element behind the popup, for a design that dims the page.",
    states: TRANSITION,
    exclusive: EITHER_FRAME,
  },
})
