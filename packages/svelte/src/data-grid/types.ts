import type {
  DataGridColumnOptions,
  DataGridProps,
  DataGridRowOptions,
} from "@kirana-ui/core/data-grid"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

/**
 * `bind:selectedValue` is the values of the chosen rows, `bind:sort` the column sorted by and
 * which way. `Value` is what tells a row from the others: the type of the values' entries.
 */
export type RootProps<Value = unknown> = PartAttributes<
  "table",
  StateFor<"dataGrid", "root">,
  Controlled<DataGridProps<Value>>
>

export type HeaderProps = PartAttributes<"thead", StateFor<"dataGrid", "header">>

export type BodyProps = PartAttributes<"tbody", StateFor<"dataGrid", "body">>

export type RowProps = PartAttributes<
  "tr",
  StateFor<"dataGrid", "row">,
  DataGridRowOptions & {
    /** What tells this row from the others in the grid: what the values hold. A header's row has none. */
    value?: unknown
  }
>

export type ColumnHeaderProps = PartAttributes<
  "th",
  StateFor<"dataGrid", "columnHeader">,
  DataGridColumnOptions
>

export type CellProps = PartAttributes<"td", StateFor<"dataGrid", "cell">>

export type SelectAllProps = PartAttributes<"button", StateFor<"dataGrid", "selectAll">>

export type SelectRowProps = PartAttributes<"button", StateFor<"dataGrid", "selectRow">>
