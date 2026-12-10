import type { DataGrid, DataGridRow } from "@kirana-ui/core/data-grid"
import { getContext, setContext } from "svelte"

const KEY = Symbol("DataGrid")

export const provide = (controller: DataGrid): DataGrid => setContext(KEY, controller)

export function useDataGrid(): DataGrid {
  const controller = getContext<DataGrid | undefined>(KEY)
  if (!controller) throw new Error("A DataGrid part must be inside <DataGrid.Root>")
  return controller
}

// The row a part is inside, for its cells' box.
const ROW = Symbol("DataGridRow")

export const provideRow = (row: DataGridRow): DataGridRow => setContext(ROW, row)

export function useRow(): DataGridRow {
  const row = getContext<DataGridRow | undefined>(ROW)
  if (!row) throw new Error("<DataGrid.SelectRow> must be inside <DataGrid.Row>")
  return row
}
