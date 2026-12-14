import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_VALID, FIELD, state } from "./states.ts"

const READONLY = state("data-readonly", "Present when its value cannot be changed.")
const PART = { disabled: DISABLED, readonly: READONLY, ...FIELD }

const MONTH = {
  selected: state(
    "data-selected",
    "Present on the chosen month, and on every month of a chosen range (or of one being chosen, as far as the pointer or the keys)."
  ),
  today: state("data-today", "Present on the month today is in."),
  disabled: state(
    "data-disabled",
    "Present on a month out of reach: before `min`, after `max`, or every month while it is disabled."
  ),
  unavailable: state(
    "data-unavailable",
    "Present on a month that cannot be chosen (`isMonthUnavailable`), though it can be reached."
  ),
  readonly: READONLY,
  rangeStart: state("data-range-start", "Present on the first month of a range."),
  rangeEnd: state("data-range-end", "Present on the last month of a range."),
  // The field's own, but for `disabled`: a month's says whether it can be chosen.
  touched: FIELD.touched,
  dirty: FIELD.dirty,
  filled: FIELD.filled,
  focused: FIELD.focused,
  valid: FIELD.valid,
  invalid: FIELD.invalid,
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const monthPickerVocabulary = defineComponent({
  root: {
    description:
      "A group around its parts. Inside a `Field` it is the field's control: the field's label names it (a press on the label goes to the month that is the stop for Tab), its description and messages describe it, and the field checks it.",
    states: PART,
    exclusive: EITHER_VALID,
    callbacks: {
      onValueChange: { reasons: ["month-press", "month-deselect", "form-reset"] },
      onYearChange: { reasons: ["next", "previous", "keyboard", "month-press", "go-to"] },
    },
  },
  heading: {
    inside: "root",
    description: "Names the year shown. Read out when it changes.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  previous: {
    inside: "root",
    description:
      "Shows the year before. A button is `disabled` when every month of that year is out of reach: before `min`, or the picker disabled.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  next: {
    inside: "root",
    description:
      "Shows the year after. A button is `disabled` when every month of that year is out of reach: after `max`, or the picker disabled.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  grid: {
    inside: "root",
    description:
      "The table of the year's months: a grid the arrows move in, from one year into the next.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  rows: {
    description:
      "The rows of the year shown, `columns` months each: each is given to draw its row of months. It draws no element.",
    inside: "grid",
  },
  cell: {
    inside: "rows",
    repeated: true,
    description: "A month's cell.",
    states: MONTH,
    exclusive: EITHER_VALID,
  },
  month: {
    inside: "cell",
    description: "The button for a month. It writes no text: draw the month's `label` in it.",
    states: MONTH,
    exclusive: EITHER_VALID,
  },
  input: {
    inside: "root",
    description:
      "The hidden input it is submitted by, when it has a name: one more is drawn after it for the last month of a range.",
  },
})
