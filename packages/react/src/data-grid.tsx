import { defined, within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createDataGrid } from "@kirana-ui/core/data-grid"
import type {
  DataGrid as Controller,
  DataGridColumnOptions,
  DataGridProps,
  DataGridRow,
  DataGridRowOptions,
} from "@kirana-ui/core/data-grid"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useMemo } from "react"
import type { ReactElement } from "react"

import { DirectionContext } from "./direction-context.ts"
import { parts, useController, useOptions, usePart } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["dataGrid"]

const Context = createContext<Controller | null>(null)
// The row a part is inside, for its cells' box.
const RowContext = createContext<DataGridRow | null>(null)

function useDataGrid(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<DataGrid.${part}> must be inside <DataGrid.Root>`)
  return controller
}

/** `Value` is what tells a row from the others: the type of the values' entries. */
export type RootProps<Value = unknown> = PartComponentProps<
  "table",
  StateOf<Parts["root"]>,
  Omit<DataGridProps<Value>, "id"> & { id?: string | undefined }
>

function Root<Value = unknown>({
  selectionMode,
  selectedValue,
  defaultSelectedValue,
  onSelectedChange,
  sort,
  defaultSort,
  onSortChange,
  pageSize,
  labels,
  id,
  ...rest
}: RootProps<Value>): ReactElement {
  const direction = useContext(DirectionContext) ?? undefined
  const create = within(createDataGrid<Value>, { direction })
  const controller: Controller = useController(create, {
    selectionMode,
    selectedValue,
    defaultSelectedValue,
    onSelectedChange,
    sort,
    defaultSort,
    onSortChange,
    pageSize,
    labels,
    id,
  })
  return (
    <Context.Provider value={controller as Controller<unknown>}>
      {usePart(controller.root, "table", rest)}
    </Context.Provider>
  )
}

export type HeaderProps = PartComponentProps<"thead", StateOf<Parts["header"]>>
export type BodyProps = PartComponentProps<"tbody", StateOf<Parts["body"]>>

const Header = (props: HeaderProps) => usePart(useDataGrid("Header").header, "thead", props)
const Body = (props: BodyProps) => usePart(useDataGrid("Body").body, "tbody", props)

export type RowProps = PartComponentProps<
  "tr",
  StateOf<Parts["row"]>,
  DataGridRowOptions & {
    /** What tells this row from the others in the grid: what the values hold. A header's row has none. */
    value?: unknown
  }
>

function Row({ value, disabled, ...props }: RowProps): ReactElement {
  const controller = useDataGrid("Row")
  const options = useOptions({ disabled })
  const row = useMemo(
    () => controller.row(value, () => defined(options.get())),
    [controller, value, options]
  )
  return <RowContext.Provider value={row}>{usePart(row.root, "tr", props)}</RowContext.Provider>
}

export type ColumnHeaderProps = PartComponentProps<
  "th",
  StateOf<Parts["columnHeader"]>,
  DataGridColumnOptions
>

function ColumnHeader({ column, sortable, ...props }: ColumnHeaderProps): ReactElement {
  const controller = useDataGrid("ColumnHeader")
  const options = useOptions({ column, sortable })
  const part = useMemo(
    () => controller.columnHeader(() => defined(options.get())),
    [controller, options]
  )
  return usePart(part, "th", props)
}

export type CellProps = PartComponentProps<"td", StateOf<Parts["cell"]>>

function Cell(props: CellProps): ReactElement {
  const controller = useDataGrid("Cell")
  const part = useMemo(() => controller.cell(), [controller])
  return usePart(part, "td", props)
}

export type SelectAllProps = PartComponentProps<"button", StateOf<Parts["selectAll"]>>

const SelectAll = (props: SelectAllProps) =>
  usePart(useDataGrid("SelectAll").selectAll, "button", props)

export type SelectRowProps = PartComponentProps<"button", StateOf<Parts["selectRow"]>>

function SelectRow(props: SelectRowProps): ReactElement {
  const row = useContext(RowContext)
  if (!row) throw new Error("<DataGrid.SelectRow> must be inside <DataGrid.Row>")
  return usePart(row.checkbox, "button", props)
}

export const DataGrid = /* @__PURE__ */ parts("DataGrid", {
  Root,
  Header,
  Body,
  Row,
  ColumnHeader,
  Cell,
  SelectAll,
  SelectRow,
})
