# Data grid and sortable list

## A data grid

A data grid is a table the page draws (`Root` on a `<table>`, `Header` and `Body` on
`<thead>` and `<tbody>`, `Row`, `ColumnHeader` and `Cell`), its rows the caller's own list:
each body row takes its `value`, a header's row none. It sorts nothing itself: a
`ColumnHeader` given `column` and `sortable` asks with `onSortChange({ column, direction })`
and the caller draws its rows in that order (`sort` holds it).

One cell has focus at a time; a control a cell holds is reached with Enter or F2 and left
with Escape, and Tab leaves the grid past such controls, whatever their `tabindex`. Rows are
chosen with `selectionMode`; `SelectAll` and `SelectRow` are the checkboxes for it.
Every row's checkbox is named "Select row": the root's `labels` names each after its row
(`selectRow`, told the row's `value`) and words `selectAll`, in the page's language.

## A sortable list

A sortable list moves nothing in the page while an item is dragged: each item says how far
to draw itself (`--sortable-list-item-offset-x`, `-y`) and the design draws it there
(`translate: var(--sortable-list-item-offset-x, 0) var(--sortable-list-item-offset-y, 0)`);
the caller holds the order and moves the item in it when the root's `onMove` says
(`move.from`, `move.to`, places from 0).

Draw its `Status` out of sight, never `display: none`: each step is said there. A `Handle`
is named after its item, and what takes the keys describes them (`instructions`): both in
English, so in another language give the root `instructions`, `message` and
`labels` (`handle`, told what the item is called).

## When something is wrong

- **A sortable list's item goes back when it is let go**: its caller did not move it in the
  order it holds; the list says where (`onMove`) and leaves the order to the caller. On a
  touch screen a finger scrolls the page instead of dragging until what is dragged has
  `touch-action: none` (give it to the `Handle`).
- **A data grid's rows stay where they were when a header is pressed**: the grid asks for a
  sort (`onSortChange`) and the caller draws its rows in that order.
