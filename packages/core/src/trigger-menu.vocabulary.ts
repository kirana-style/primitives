import { defineComponent } from "./part.ts"
import {
  ANCHORED,
  ANCHOR_HIDDEN,
  DISABLED,
  EITHER_FRAME,
  EITHER_OPEN,
  OPEN,
  PLACEMENT,
  TRANSITION,
  state,
} from "./states.ts"

const EMPTY = state(
  "data-empty",
  "Present when no item is shown for what was typed after the trigger."
)
const TRIGGER = state(
  "data-trigger",
  "The trigger that was typed (`@`, `/`): a design gives each trigger's list its own look."
)

/** What both kinds of field say of the menu. */
const FIELD = {
  popupOpen: state("data-popup-open", "Present while the menu is open."),
  trigger: state("data-trigger", "While the menu is open: the trigger that was typed (`@`, `/`)."),
  triggers: state(
    "data-triggers",
    "The triggers that open the menu, with a space between them (`@ /`): what an agent reads to know what to type."
  ),
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const triggerMenuVocabulary = defineComponent({
  root: {
    description:
      "Holds the trigger menu: its triggers, whether it is open, and what was typed after the trigger. It draws no element.",
    callbacks: {
      onOpenChange: {
        reasons: [
          "input-change",
          "caret-move",
          "item-press",
          "escape-key",
          "outside-press",
          "focus-out",
        ],
      },
      onQueryChange: { reasons: ["input-change"], cancelable: false },
      onSelect: { reasons: ["item-press"] },
    },
  },
  input: {
    inside: "root",
    description:
      "The field on an `<input>`, a combobox: a trigger typed in it opens the menu, what is typed after the trigger filters it, and the arrows move its highlight while focus stays here. Use `textarea` for text of several lines.",
    states: FIELD,
  },
  textarea: {
    inside: "root",
    description:
      "The field on a `<textarea>`: the same as `input`, but a text box, the one role a text area may take, that names the list while it is open.",
    states: FIELD,
  },
  portal: {
    description:
      "Draws what it holds at the end of `<body>`, or in the container a `PortalProvider` names. It draws no element.",
    inside: "root",
  },
  positioner: {
    inside: "portal",
    description:
      "Places the list under the trigger that was typed, where the caret stood before it: it stays there as the query grows, and goes above the line where there is no room below. It carries the geometry.",
    states: {
      ...OPEN,
      ...PLACEMENT,
      anchorHidden: ANCHOR_HIDDEN,
      empty: EMPTY,
      trigger: TRIGGER,
    },
    exclusive: EITHER_OPEN,
    variables: ANCHORED,
  },
  popup: {
    inside: "positioner",
    description:
      "The list of items, a listbox. A press in it keeps focus and the caret in the field.",
    states: { ...TRANSITION, ...PLACEMENT, empty: EMPTY, trigger: TRIGGER },
    exclusive: EITHER_FRAME,
  },
  empty: {
    inside: "popup",
    description:
      "What is shown when no item is. While it is shown the menu stays open, until a space is typed or the line ends.",
  },
  group: {
    inside: "popup",
    optional: true,
    repeated: true,
    description:
      "Items that belong together, named by their label; given a `trigger`, its items answer that trigger only. Hidden while none of them is shown.",
  },
  groupLabel: {
    inside: "group",
    description: "The name of a group. Outside a group it is plain text, and names nothing.",
  },
  item: {
    inside: "group",
    repeated: true,
    description:
      "One suggestion. Hidden while it does not match what was typed, or answers another trigger than the one typed.",
    states: {
      highlighted: state(
        "data-highlighted",
        "Present on the item the pointer or the keyboard is on: the one Enter or Tab chooses."
      ),
      disabled: DISABLED,
    },
    callbacks: {
      onSelect: { reasons: ["item-press"] },
    },
  },
})
