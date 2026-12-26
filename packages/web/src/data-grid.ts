import { computed } from "@kirana-ui/core"
import { createDataGrid } from "@kirana-ui/core/data-grid"
import type {
  DataGrid,
  DataGridColumnOptions,
  DataGridProps,
  DataGridRow,
  DataGridSort,
} from "@kirana-ui/core/data-grid"

import { list, once } from "./around.ts"
import { defineElement, partAround, partProps } from "./runtime.ts"
import type { ElementOf } from "./runtime.ts"

// A row's parts share the row: made once for its element, when the first of them is met.
const rows = new WeakMap<HTMLElement, { row: DataGridRow; mount(): () => void }>()

function rowOf(controller: DataGrid<string>, element: HTMLElement) {
  return once(rows, partAround(element, "row"), (around) => {
    const own = partProps<{ disabled?: boolean }>(around, { disabled: "boolean" }, {})
    // A header's row is given no value, and is never chosen.
    const value = around.getAttribute("kui-value") ?? undefined
    return { row: controller.row(value, () => own.props.get()), mount: own.mount }
  })
}

/** A sort as an attribute writes it: `name ascending`, or nothing for none. */
function sortOf(given: unknown): DataGridSort | null | undefined {
  if (typeof given !== "string") return given as DataGridSort | null | undefined
  const [column, direction] = given.trim().split(/\s+/)
  if (!column) return null
  return { column, direction: direction === "descending" ? "descending" : "ascending" }
}

type Props = Omit<
  DataGridProps<string>,
  "selectedValue" | "defaultSelectedValue" | "sort" | "defaultSort"
> & {
  selectedValue?: string | readonly string[]
  defaultSelectedValue?: string | readonly string[]
  sort?: string | DataGridSort | null
  defaultSort?: string | DataGridSort | null
}

/**
 * `<kui-data-grid>` around a `<table kui-part="root">`: a `header` (`<thead>`) and a `body`
 * (`<tbody>`) of `row`s (`<tr>`, each body row with its `kui-value`, and `kui-disabled` as it
 * needs; a header's row has none), each holding `column-header`s (`<th>`, with `kui-column` and
 * `kui-sortable` for a sortable one) or `cell`s (`<td>`). A column's header may hold a
 * `select-all` box, a row's cell a `select-row` box. `selection-mode`, `selected-value` and
 * `default-selected-value` (with commas between), `sort` and `default-sort` (`name ascending`),
 * `page-size`; `labels` (`{ selectAll, selectRow }`, the words it writes) as a property; it tells
 * `selected-change` and `sort-change`, and the page draws its rows in the order asked for.
 */
export const tag = defineElement<Props & { id: string }, DataGrid<string>>({
  tag: "kui-data-grid",
  props: {
    "selection-mode": "string",
    "selected-value": "string",
    "default-selected-value": "string",
    sort: "string",
    "default-sort": "string",
    "page-size": "number",
  },
  properties: ["labels"],
  create: (props) =>
    createDataGrid<string>(
      computed(() => {
        const own = props.get()
        return {
          ...own,
          selectedValue: list(own.selectedValue),
          defaultSelectedValue: list(own.defaultSelectedValue),
          sort: sortOf(own.sort),
          defaultSort: sortOf(own.defaultSort),
        }
      })
    ),
  changes: {
    onSelectedChange: { event: "selected-change", prop: "selectedValue" },
    onSortChange: { event: "sort-change", prop: "sort" },
  },
  parts: {
    root: (controller) => controller.root,
    header: (controller) => controller.header,
    body: (controller) => controller.body,
    row(controller, element) {
      const made = rowOf(controller, element)
      return made && { part: made.row.root, mount: made.mount }
    },
    "column-header"(controller, element) {
      const own = partProps<DataGridColumnOptions>(
        element,
        { column: "string", sortable: "boolean" },
        {}
      )
      return { part: controller.columnHeader(() => own.props.get()), mount: own.mount }
    },
    cell: (controller) => controller.cell(),
    "select-all": (controller) => controller.selectAll,
    "select-row": (controller, element) => rowOf(controller, element)?.row.checkbox,
  },
})

declare global {
  interface HTMLElementTagNameMap {
    "kui-data-grid": ElementOf<
      typeof tag,
      {
        "selected-change": ["onSelectedChange", "selectedValue"]
        "sort-change": ["onSortChange", "sort"]
      }
    >
  }
}
