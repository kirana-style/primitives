import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type {
  DataGridSelectedChangeReason,
  DataGridSortChangeReason,
} from "@kirana-ui/core/reasons"
import { createDataGrid } from "@kirana-ui/core/data-grid"
import type {
  DataGrid as Controller,
  DataGridColumnOptions,
  DataGridProps,
  DataGridRow,
  DataGridRowOptions,
  DataGridSort,
} from "@kirana-ui/core/data-grid"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, useContext } from "solid-js"
import type { Accessor } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { Part, controller, remade, split, toSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["dataGrid"]

const Context = createContext<Controller | null>(null)
// The row a part is inside, for its cells' box.
// The row as it is now: made again for another value.
const RowContext = createContext<Accessor<DataGridRow> | null>(null)

function useDataGrid(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A DataGrid part must be inside <DataGrid.Root>")
  return made
}

/** `Value` is what tells a row from the others: the type of the values' entries. */
export type RootProps<Value = unknown> = PartComponentProps<
  "table",
  StateOf<Parts["root"]>,
  Omit<DataGridProps<Value>, "id"> & { id?: string | undefined }
>

function Root<Value = unknown>(props: RootProps<Value>): JSX.Element {
  const [local, rest] = split(props, [
    "selectionMode",
    "selectedValue",
    "defaultSelectedValue",
    "onSelectedChange",
    "sort",
    "defaultSort",
    "onSortChange",
    "pageSize",
    "labels",
    "id",
  ])
  const generated = createUniqueId()
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createDataGrid<Value>, { direction }), () => ({
    id: local.id ?? generated,
    selectionMode: local.selectionMode,
    selectedValue: local.selectedValue,
    defaultSelectedValue: local.defaultSelectedValue,
    sort: local.sort,
    defaultSort: local.defaultSort,
    pageSize: local.pageSize,
    labels: local.labels,
    onSelectedChange: (value: Value[], details: ChangeDetails<DataGridSelectedChangeReason>) =>
      local.onSelectedChange?.(value, details),
    onSortChange: (sort: DataGridSort, details: ChangeDetails<DataGridSortChangeReason>) =>
      local.onSortChange?.(sort, details),
  }))
  return (
    <Context value={made as Controller<unknown>}>
      <Part of={made.root} tag="table" {...rest} />
    </Context>
  )
}

export type HeaderProps = PartComponentProps<"thead", StateOf<Parts["header"]>>
export type BodyProps = PartComponentProps<"tbody", StateOf<Parts["body"]>>

const Header = (props: HeaderProps) => <Part of={useDataGrid().header} tag="thead" {...props} />
const Body = (props: BodyProps) => <Part of={useDataGrid().body} tag="tbody" {...props} />

export type RowProps = PartComponentProps<
  "tr",
  StateOf<Parts["row"]>,
  DataGridRowOptions & {
    /** What tells this row from the others in the grid: what the values hold. A header's row has none. */
    value?: unknown
  }
>

function Row(props: RowProps): JSX.Element {
  const [local, rest] = split(props, ["value", "disabled"])
  const options = toSignal(() => ({ disabled: local.disabled }))
  const made = useDataGrid()
  // Made once, and again for another value: a page that keeps its rows by place gives one
  // another.
  const row = remade(
    () => local.value,
    (value) => made.row(value, () => defined(options.get()))
  )
  return (
    <RowContext value={row}>
      <Part of={row().root} tag="tr" {...rest} />
    </RowContext>
  )
}

export type ColumnHeaderProps = PartComponentProps<
  "th",
  StateOf<Parts["columnHeader"]>,
  DataGridColumnOptions
>

function ColumnHeader(props: ColumnHeaderProps): JSX.Element {
  const [local, rest] = split(props, ["column", "sortable"])
  const options = toSignal(() => ({ column: local.column, sortable: local.sortable }))
  const part = useDataGrid().columnHeader(() => defined(options.get()))
  return <Part of={part} tag="th" {...rest} />
}

export type CellProps = PartComponentProps<"td", StateOf<Parts["cell"]>>

function Cell(props: CellProps): JSX.Element {
  const part = useDataGrid().cell()
  return <Part of={part} tag="td" {...props} />
}

export type SelectAllProps = PartComponentProps<"button", StateOf<Parts["selectAll"]>>

const SelectAll = (props: SelectAllProps) => (
  <Part of={useDataGrid().selectAll} tag="button" {...props} />
)

export type SelectRowProps = PartComponentProps<"button", StateOf<Parts["selectRow"]>>

function SelectRow(props: SelectRowProps): JSX.Element {
  const row = useContext(RowContext)
  if (!row) throw new Error("A DataGrid.SelectRow must be inside <DataGrid.Row>")
  return <Part of={row().checkbox} tag="button" {...props} />
}

export const DataGrid = { Root, Header, Body, Row, ColumnHeader, Cell, SelectAll, SelectRow }
