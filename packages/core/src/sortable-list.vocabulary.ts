import { defineComponent } from "./part.ts"
import { DISABLED, state, valued } from "./states.ts"

const ORIENTATION = valued(
  "data-orientation",
  ["vertical", "horizontal"],
  "Whether the items lie one under the other or side by side."
)

/** How far to draw an item from where it lies, `way` being across or down. */
const offset = (way: string) =>
  `How far ${way} to draw the item from where it lies: the dragged one as far as the pointer has taken it, or to its new place where the keys move it; another as far as it makes room. Absent while it is drawn where it lies. The design moves it: \`translate: var(--sortable-list-item-offset-x, 0) var(--sortable-list-item-offset-y, 0)\`.`

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const sortableListVocabulary = defineComponent({
  root: {
    description:
      "Holds the list: its order is the caller's, told through `onMove`. It draws no element.",
    callbacks: {
      onMove: { reasons: ["drag", "keyboard"] },
    },
  },
  list: {
    inside: "root",
    description:
      "What holds the items: a list. Nothing in it is moved while an item is dragged; the items say where to draw themselves.",
    states: {
      orientation: ORIENTATION,
      dragging: state("data-dragging", "Present while one of its items is picked up."),
      disabled: DISABLED,
    },
  },
  item: {
    inside: "list",
    repeated: true,
    description:
      "An item. Without `handle` on the root it is what is dragged: a stop for Tab, picked up by Space or Enter, moved by the arrows, dropped by Space or Enter and put back by Escape.",
    states: {
      orientation: ORIENTATION,
      dragging: state(
        "data-dragging",
        "Present while it is picked up, by a pointer or a key, and until the page holds the order it was dropped in."
      ),
      dropTarget: state(
        "data-drop-target",
        "Present on the item whose place the dragged one would take if let go now."
      ),
      disabled: state(
        "data-disabled",
        "Present when it cannot be picked up: it, or the list, is disabled."
      ),
    },
    exclusive: [["dragging", "dropTarget"]],
    variables: {
      "--sortable-list-item-offset-x": offset("across"),
      "--sortable-list-item-offset-y": offset("down"),
    },
  },
  handle: {
    inside: "item",
    optional: true,
    description:
      "The button that drags its item, where the root says `handle`: the stop for Tab and the keys, in the item's place. It is named after its item (\"Move Write the post\"): the root's `labels` words it in the page's language, and an `aria-label` given to it wins.",
    states: {
      orientation: ORIENTATION,
      dragging: state("data-dragging", "Present while its item is picked up."),
      disabled: state("data-disabled", "Present when its item cannot be picked up."),
    },
  },
  status: {
    inside: "root",
    description:
      "The live region each step is said in, politely: picked up, moved to a place, dropped, put back. Its text is the core's (`message` on the root words it); the design hides it from sight and leaves it in the page.",
  },
})
