import { defineComponent } from "./part.ts"
import { DISABLED, state, valued } from "./states.ts"

const HIGHLIGHTED = state(
  "data-highlighted",
  "Present on the cell focus is on, or in, while it is in the grid."
)
const SELECTED = state("data-selected", "Present on a chosen row.")
// A checkbox that chooses: neither checked nor unchecked is written while it is indeterminate.
const BOX = {
  checked: state("data-checked", "Present when it is checked."),
  unchecked: state("data-unchecked", "Present when it is not checked."),
  disabled: state("data-disabled", "Present when it chooses nothing."),
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const dataGridVocabulary = defineComponent({
  root: {
    description:
      "The grid: a table the page draws, its rows given by the caller's own list. It is one stop for Tab: itself until a cell has had focus, that cell after; Tab leaves it past the controls its cells hold. The arrows move one cell at a time (left and right with the reading direction), Home and End to a row's ends and with Ctrl or ⌘ to the grid's, Page Up and Page Down by `pageSize` rows. Space chooses the row focus is in or takes it away, Shift with Space or an arrow up or down chooses a range, Ctrl or ⌘ with A every row.",
    callbacks: {
      onSelectedChange: {
        reasons: ["row-press", "checkbox-press", "select-all-press", "keyboard"],
      },
      onSortChange: { reasons: ["column-press", "keyboard"] },
    },
  },
  header: {
    inside: "root",
    optional: true,
    description: "The rows of column headers: a `thead`.",
  },
  body: {
    inside: "root",
    optional: true,
    description: "The rows of data: a `tbody`.",
  },
  row: {
    inside: ["header", "body"],
    repeated: true,
    description:
      "One row. Given a `value`, unique in the grid, it can be chosen (a header's row is given none): a press chooses it alone, with Ctrl or ⌘ adds or takes it away, with Shift chooses the rows from the last one pressed.",
    states: { selected: SELECTED, disabled: DISABLED },
  },
  columnHeader: {
    inside: "row",
    repeated: true,
    description:
      "A column's header, a cell of a header's row. Given a `column` and `sortable`, a press on it (not on a control it holds), or Enter or Space while it has focus, asks for the rows sorted by it.",
    states: {
      highlighted: HIGHLIGHTED,
      sortable: state("data-sortable", "Present on a header a press sorts by."),
      sortDirection: valued(
        "data-sort-direction",
        ["ascending", "descending"],
        "Which way the rows are sorted by this column, on the column sorted by."
      ),
    },
  },
  cell: {
    inside: "row",
    repeated: true,
    description:
      "One cell of a row. The arrows move between cells; Enter or F2 gives focus to the first control it holds and Escape brings it back.",
    states: { highlighted: HIGHLIGHTED },
  },
  selectAll: {
    inside: "columnHeader",
    description:
      "A checkbox that chooses every row in the page that can be chosen, or takes them all away. Mixed while some are chosen. Chooses nothing unless rows are chosen several at a time. It draws what it is given: the design draws the tick and the dash by its attributes. It is named \"Select all\": the root's `labels` words it in the page's language, and an `aria-label` given to it wins.",
    states: {
      ...BOX,
      indeterminate: state("data-indeterminate", "Present while some rows are chosen and not all."),
    },
    exclusive: [["checked", "unchecked", "indeterminate"]],
  },
  selectRow: {
    inside: "cell",
    description:
      'A checkbox that chooses its row, or takes it away, whatever keys are held. Chooses nothing in a row that cannot be chosen. It draws what it is given, as `SelectAll` does. It is named "Select row", the same in every row: name each after its row, in the page\'s language, with the root\'s `labels` (`selectRow`, told the row\'s value) or an `aria-label` of its own (`aria-label="Select Report.pdf"`), which wins.',
    states: BOX,
    exclusive: [["checked", "unchecked"]],
  },
})
