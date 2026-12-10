import { defineComponent } from "./part.ts"
import { DISABLED, state } from "./states.ts"

const STATES = {
  visible: state("data-visible", "Present while the password can be read."),
  disabled: DISABLED,
}
const INPUT = {
  touched: state("data-touched", "Present once focus has left it."),
  dirty: state("data-dirty", "Present once its text differs from what it began with."),
  filled: state("data-filled", "Present while it holds text."),
  focused: state("data-focused", "Present while it has focus."),
  valid: state("data-valid", "In a field: present once the value was checked and found right."),
  invalid: state("data-invalid", "In a field: present while the value is wrong."),
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const passwordInputVocabulary = defineComponent({
  root: {
    description:
      "A password that can be shown while it is typed. It is hidden again as its form is submitted or reset (`details.reason` `form-submit` or `form-reset`).",
    states: STATES,
    callbacks: {
      onVisibleChange: { reasons: ["toggle-press", "form-submit", "form-reset"] },
      onValueChange: { reasons: ["input-change"], cancelable: false },
    },
  },
  input: {
    inside: "root",
    description:
      "The `<input>`: a password, or text while it is shown. In a `Field` it is the field's control.",
    states: { ...STATES, ...INPUT },
    exclusive: [["valid", "invalid"]],
  },
  toggle: {
    inside: "root",
    description:
      'Shows the password, and hides it again. Focus and the caret stay in the input. It is named "Show password" while the password is hidden and "Hide password" while it is shown, and that name is how its state is told: it is a plain button, with no `aria-pressed`. The root\'s `toggleLabels` (`{ show, hide }`) words them in the page\'s language, and an `aria-label` given to the toggle wins over both.',
    states: STATES,
  },
  indicator: {
    inside: "toggle",
    optional: true,
    description:
      "An element hidden from assistive technology (`aria-hidden`) that holds what the design draws to say which of the two it is, an eye open or struck, by its `data-visible`. It has no content of its own.",
    states: STATES,
  },
})
