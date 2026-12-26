import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type {
  DataGridSelectedChangeReason,
  DataGridSortChangeReason,
} from "@kirana-ui/core/reasons"
import { createDataGrid } from "@kirana-ui/core/data-grid"
import type {
  DataGrid as Controller,
  DataGridProps,
  DataGridRow,
  DataGridSort,
} from "@kirana-ui/core/data-grid"
import { computed, defineComponent, h, inject, provide, useId } from "vue"
import type { InjectionKey, PropType, PublicProps, Ref } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { context, controller, optional, ownValue, partComponent, toSignal } from "./runtime.ts"
import type {
  PartComponent,
  PartComponentProps,
  PartGiven,
  PartInstance,
  StatesOf,
} from "./runtime.ts"

type State = StatesOf<"dataGrid">

const scope = context<Controller>("DataGrid")
// The row a part is inside, for its cells' box.
// The row as it is now: made again for another value.
const ROW: InjectionKey<Readonly<Ref<DataGridRow>>> = Symbol("DataGridRow")
const ANY = null as unknown as PropType<unknown>

const RootElement = partComponent("DataGridRootElement", "table", () => scope.use().root)

/** `Value` is what tells a row from the others: the type of the values' entries. */
export type RootProps<Value = unknown> = Omit<
  DataGridProps<Value>,
  "id" | "onSelectedChange" | "onSortChange"
> & { id?: string | undefined } & PartComponentProps

export type RootEmits<Value = unknown> = {
  "update:selectedValue": (value: Value[]) => void
  selectedChange: (value: Value[], details: ChangeDetails<DataGridSelectedChangeReason>) => void
  "update:sort": (sort: DataGridSort) => void
  sortChange: (sort: DataGridSort, details: ChangeDetails<DataGridSortChangeReason>) => void
}

/**
 * `v-model:selected-value` and `v-model:sort`, or each with its
 * `@selected-change` / `@sort-change="(value, details) => …"`.
 */
const Root = defineComponent({
  name: "DataGridRoot",
  inheritAttrs: false,
  props: {
    selectionMode: String as PropType<DataGridProps["selectionMode"]>,
    selectedValue: optional(Array as PropType<readonly unknown[]>),
    defaultSelectedValue: Array as PropType<readonly unknown[]>,
    sort: optional(Object as PropType<DataGridSort | null>),
    defaultSort: optional(Object as PropType<DataGridSort | null>),
    pageSize: Number,
    labels: Object as PropType<DataGridProps["labels"]>,
    id: String,
  },
  emits: ["update:selectedValue", "selectedChange", "update:sort", "sortChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    // Each value is handed on as the caller's object, never Vue's proxy of it (`ownValue`).
    scope.provide(
      controller(within(createDataGrid, { direction: useDirectionAround() }), () => ({
        id: props.id ?? generated,
        selectionMode: props.selectionMode,
        selectedValue: ownValue(props.selectedValue),
        defaultSelectedValue: ownValue(props.defaultSelectedValue),
        sort: props.sort,
        defaultSort: props.defaultSort,
        pageSize: props.pageSize,
        labels: props.labels as DataGridProps["labels"],
        onSelectedChange(value: unknown[], details: ChangeDetails<DataGridSelectedChangeReason>) {
          emit("selectedChange", value, details)
          if (!details.canceled) emit("update:selectedValue", value)
        },
        onSortChange(sort: DataGridSort, details: ChangeDetails<DataGridSortChangeReason>) {
          emit("sortChange", sort, details)
          if (!details.canceled) emit("update:sort", sort)
        },
      }))
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as new <Value = unknown, As extends string = "table">(
  props: PartGiven<As, RootProps<Value>, RootEmits<Value>> & PublicProps
) => PartInstance<As, RootProps<Value>, RootEmits<Value>, { state: State["root"] }>

export interface RowProps extends PartComponentProps {
  /** What tells this row from the others in the grid: what the values hold. A header's row has none. */
  value?: unknown
  /** Disables the row: it cannot be chosen or taken away. Its cells are still reached. */
  disabled?: boolean | undefined
}

/** `value` tells this row from the others; a header's row is given none. */
const Row = defineComponent({
  name: "DataGridRow",
  inheritAttrs: false,
  props: {
    value: { type: ANY, default: undefined as unknown },
    disabled: Boolean,
  },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ disabled: props.disabled }))
    // The caller's object, never Vue's proxy of it (`ownValue`), followed as the prop changes.
    const value = computed(() => ownValue(props.value))
    const made = scope.use()
    // Made again for another value: a page that keeps its rows by place gives one another.
    const row = computed(() => made.row(value.value, () => defined(options.get())))
    provide(ROW, row)
    const Element = partComponent("DataGridRowElement", "tr", () => computed(() => row.value.root))
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"tr", State["row"], RowProps>

export interface ColumnHeaderProps extends PartComponentProps {
  /** What names the column in the sort: given, its header can be sortable. */
  column?: string | undefined
  /** A press on the header (or Enter or Space on it) sorts the rows by this column. */
  sortable?: boolean | undefined
}

/** A column's header; `column` and `sortable` let a press sort by it. */
const ColumnHeader = defineComponent({
  name: "DataGridColumnHeader",
  inheritAttrs: false,
  props: { column: String, sortable: optional(Boolean) },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ column: props.column, sortable: props.sortable }))
    const part = scope.use().columnHeader(() => defined(options.get()))
    const Element = partComponent("DataGridColumnHeaderElement", "th", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"th", State["columnHeader"], ColumnHeaderProps>

function useRow(): Readonly<Ref<DataGridRow>> {
  const row = inject(ROW, undefined)
  if (!row) throw new Error("<DataGrid.SelectRow> must be inside <DataGrid.Row>")
  return row
}

export type HeaderProps = PartComponentProps
export type BodyProps = PartComponentProps
export type CellProps = PartComponentProps
export type SelectAllProps = PartComponentProps
export type SelectRowProps = PartComponentProps
export const DataGrid = {
  Root,
  Header: partComponent<"thead", State["header"]>(
    "DataGridHeader",
    "thead",
    () => scope.use().header
  ),
  Body: partComponent<"tbody", State["body"]>("DataGridBody", "tbody", () => scope.use().body),
  Row,
  ColumnHeader,
  Cell: partComponent<"td", State["cell"]>("DataGridCell", "td", () => scope.use().cell()),
  SelectAll: partComponent<"button", State["selectAll"]>(
    "DataGridSelectAll",
    "button",
    () => scope.use().selectAll
  ),
  SelectRow: partComponent<"button", State["selectRow"]>("DataGridSelectRow", "button", () => {
    const row = useRow()
    return computed(() => row.value.checkbox)
  }),
}
