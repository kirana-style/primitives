import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_VALID, FIELD, state } from "./states.ts"

const READONLY = state("data-readonly", "Present when its value cannot be changed.")
const PART = { disabled: DISABLED, readonly: READONLY, ...FIELD }

const YEAR = {
  selected: state(
    "data-selected",
    "Present on the chosen year, and on every year of a chosen range (or of one being chosen, as far as the pointer or the keys)."
  ),
  today: state("data-today", "Present on the year today is in."),
  disabled: state(
    "data-disabled",
    "Present on a year out of reach: before `min`, after `max`, or every year while it is disabled."
  ),
  unavailable: state(
    "data-unavailable",
    "Present on a year that cannot be chosen (`isYearUnavailable`), though it can be reached."
  ),
  readonly: READONLY,
  rangeStart: state("data-range-start", "Present on the first year of a range."),
  rangeEnd: state("data-range-end", "Present on the last year of a range."),
  // The field's own, but for `disabled`: a year's says whether it can be chosen.
  touched: FIELD.touched,
  dirty: FIELD.dirty,
  filled: FIELD.filled,
  focused: FIELD.focused,
  valid: FIELD.valid,
  invalid: FIELD.invalid,
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const yearPickerVocabulary = defineComponent({
  root: {
    description:
      "A group around its parts. Inside a `Field` it is the field's control: the field's label names it (a press on the label goes to the year that is the stop for Tab), its description and messages describe it, and the field checks it.",
    states: PART,
    exclusive: EITHER_VALID,
    callbacks: {
      onValueChange: { reasons: ["year-press", "year-deselect", "form-reset"] },
      onPageChange: { reasons: ["next", "previous", "keyboard", "year-press", "go-to"] },
    },
  },
  heading: {
    inside: "root",
    description: "Names the years of the page shown (`2020 – 2031`). Read out when they change.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  previous: {
    inside: "root",
    description:
      "Shows the page before. A button is `disabled` when every year of that page is out of reach: before `min`, or the picker disabled.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  next: {
    inside: "root",
    description:
      "Shows the page after. A button is `disabled` when every year of that page is out of reach: after `max`, or the picker disabled.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  grid: {
    inside: "root",
    description:
      "The table of the page's years: a grid the arrows move in, from one page into the next.",
    states: PART,
    exclusive: EITHER_VALID,
  },
  rows: {
    description:
      "The rows of the page shown, `columns` years each: each is given to draw its row of years. It draws no element.",
    inside: "grid",
  },
  cell: {
    inside: "rows",
    repeated: true,
    description: "A year's cell.",
    states: YEAR,
    exclusive: EITHER_VALID,
  },
  year: {
    inside: "cell",
    description: "The button for a year. It writes no text: draw the year's `label` in it.",
    states: YEAR,
    exclusive: EITHER_VALID,
  },
  input: {
    inside: "root",
    description:
      "The hidden input it is submitted by, when it has a name: one more is drawn after it for the last year of a range.",
  },
})
