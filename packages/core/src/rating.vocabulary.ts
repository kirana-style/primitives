import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_VALID, FIELD, state } from "./states.ts"

const SHARED = {
  disabled: DISABLED,
  readonly: state("data-readonly", "Present when it is shown and cannot be changed."),
  required: state("data-required", "Present when a value is needed."),
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const ratingVocabulary = defineComponent({
  root: {
    description: "The items, as one choice: a radio group. It holds the hidden input a form reads.",
    states: {
      ...SHARED,
      hovering: state("data-hovering", "Present while a pointer is over an item."),
      ...FIELD,
    },
    exclusive: EITHER_VALID,
    callbacks: {
      onValueChange: { reasons: ["item-press", "keyboard", "form-reset"] },
    },
  },
  items: {
    description: "The items, from 1 to `count`: each place is given to draw. It draws no element.",
    inside: "root",
  },
  item: {
    inside: "items",
    repeated: true,
    description:
      "One item (a star): pressed, the value is its place, or half of it. It is named by its place and the count (\"3 of 5\"): the root's `labels` words it in the page's language, and an `aria-label` given to it wins.",
    states: {
      checked: state("data-checked", "Present on the item that holds the value."),
      filled: state(
        "data-filled",
        "Present on every item up to the value drawn: the one a pointer is over, or the one held. Inside a Field it says this too, not whether the field has a value."
      ),
      half: state(
        "data-half",
        "Present on the item the value drawn fills by half, which has `data-filled` too. No variable says how much is filled: a design draws the half, an element of its own in the item (a filled star over an empty one) clipped to its first half: `[data-half] .star-fill { clip-path: inset(0 50% 0 0) }`, `inset(0 0 0 50%)` where the text runs right to left."
      ),
      ...SHARED,
      // The field's own, but for `filled`: an item's says what is drawn, not the field's.
      touched: FIELD.touched,
      dirty: FIELD.dirty,
      focused: FIELD.focused,
      valid: FIELD.valid,
      invalid: FIELD.invalid,
    },
    exclusive: EITHER_VALID,
  },
})
