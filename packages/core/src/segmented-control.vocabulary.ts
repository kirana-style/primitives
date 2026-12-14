import { defineComponent } from "./part.ts"
import { CHECKED, CONTROL, EITHER_CHECKED, EITHER_VALID, FIELD, valued } from "./states.ts"

const ORIENTATION = valued(
  "data-orientation",
  ["horizontal", "vertical"],
  "Whether its items are in a row or a column."
)

const DIRECTION = valued(
  "data-activation-direction",
  ["left", "right", "up", "down", "none"],
  "Where the newly chosen item is on the screen from the one before, for an indicator that slides: `none` until the choice first moves from one item to another, so a design leaves its transition off then."
)

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const segmentedControlVocabulary = defineComponent({
  root: {
    description:
      "The control, a radio group: one of its items is chosen at most. What the indicator is placed against: give it `position: relative`.",
    states: { ...CONTROL, ...FIELD, orientation: ORIENTATION, activationDirection: DIRECTION },
    exclusive: EITHER_VALID,
    callbacks: {
      onValueChange: { reasons: ["press", "form-reset"] },
    },
  },
  indicator: {
    inside: "root",
    optional: true,
    description:
      "The mark behind the chosen item: it carries that item's place and size, measured from the root's padding box, for a design to place it `absolute` by them and slide it. The browser paints what is placed so over the items' text: give each item `position: relative`, and it is painted over the indicator. With nothing chosen, and on a page a server drew until it is measured, the variables are unset, so an indicator sized by them draws nothing.",
    states: { orientation: ORIENTATION, activationDirection: DIRECTION },
    variables: {
      "--checked-item-left": "The chosen item's distance from the root's left edge.",
      "--checked-item-right": "The chosen item's distance from the root's right edge.",
      "--checked-item-top": "The chosen item's distance from the root's top edge.",
      "--checked-item-bottom": "The chosen item's distance from the root's bottom edge.",
      "--checked-item-width": "The chosen item's width.",
      "--checked-item-height": "The chosen item's height.",
    },
  },
  item: {
    inside: "root",
    repeated: true,
    description:
      "One choice, one of the joined buttons. It holds a hidden native radio, which a form and a label reach: the item's `id` (`kpId` on Angular, `kui-id` on a custom element) is the radio's, which a `<label for>` names.",
    states: { ...CHECKED, ...CONTROL, ...FIELD, orientation: ORIENTATION },
    exclusive: [...EITHER_CHECKED, ...EITHER_VALID],
  },
})
