import { defineComponent } from "./part.ts"
import { DISABLED, state } from "./states.ts"

const STATES = {
  disabled: DISABLED,
  readonly: state("data-readonly", "Present when the number cannot be changed."),
  required: state("data-required", "Present when a number must be given."),
  touched: state("data-touched", "Present once focus has left the input."),
  dirty: state("data-dirty", "Present while the number is not the one it started with."),
  filled: state("data-filled", "Present while there is a number."),
  focused: state("data-focused", "Present while the input has focus."),
  scrubbing: state("data-scrubbing", "Present while the number is dragged from its scrub area."),
  valid: state("data-valid", "In a field: present once the number was checked and found right."),
  invalid: state("data-invalid", "In a field: present while the number is wrong."),
}
const ONE_OF = [["valid", "invalid"]] as const

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const numberFieldVocabulary = defineComponent({
  root: {
    description: "Groups the number field's parts.",
    states: STATES,
    exclusive: ONE_OF,
    callbacks: {
      onValueChange: {
        reasons: [
          "input-change",
          "input-clear",
          "input-blur",
          "keyboard",
          "increment-press",
          "decrement-press",
          "wheel",
          "scrub",
          "form-reset",
        ],
      },
      onValueCommitted: {
        reasons: ["input-blur", "keyboard", "increment-press", "decrement-press", "wheel", "scrub"],
        cancelable: false,
      },
    },
  },
  group: {
    inside: "root",
    description: "What holds the input and its buttons, as one control.",
    states: STATES,
    exclusive: ONE_OF,
  },
  input: {
    inside: "group",
    description:
      "The text input: it takes what its locale writes a number with. It is named `<root id>-input`, or in a `Field` by the field's id; an `id` given to it is kept, so a `<label for>` and the buttons' `aria-controls` name it. A screen reader calls it a \"Number field\", or what the root's `labels` says; an `aria-roledescription` given to it wins.",
    states: STATES,
    exclusive: ONE_OF,
  },
  increment: {
    inside: "group",
    description: "A button that steps the number up. Held, it goes on.",
    states: STATES,
    exclusive: ONE_OF,
  },
  decrement: {
    inside: "group",
    description: "A button that steps the number down. Held, it goes on.",
    states: STATES,
    exclusive: ONE_OF,
  },
  scrubArea: {
    inside: "root",
    description:
      "An area that is pressed and dragged to change the number: the field's label, as a rule. It takes `direction`, `pixelSensitivity` and `teleportDistance`. A mouse's pointer is locked for the drag where the browser has that (not in Safari); a finger drags as it is.",
    states: STATES,
    exclusive: ONE_OF,
  },
  scrubAreaCursor: {
    inside: "scrubArea",
    description:
      "What is drawn in place of the pointer while it is locked for a drag: in the page only then, at the end of `<body>`, placed by the component.",
    states: STATES,
    exclusive: ONE_OF,
  },
})
