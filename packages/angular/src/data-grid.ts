import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { computed, defined } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type {
  DataGridSelectedChangeReason,
  DataGridSortChangeReason,
} from "@kirana-ui/core/reasons"
import { createDataGrid } from "@kirana-ui/core/data-grid"
import type {
  DataGrid,
  DataGridProps,
  DataGridRow,
  DataGridSelectionMode,
  DataGridSort,
} from "@kirana-ui/core/data-grid"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"

import { KP_DIRECTION } from "./direction-token"
import {
  KpIds,
  hostPart,
  inputsSignal,
  mounted,
  optionalBoolean,
  remade,
  statePart,
} from "./runtime"

type Parts = Vocabulary["dataGrid"]

/**
 * On the `<table>` that is the grid. `[(selectedValue)]` are the chosen rows' values and
 * `[(sort)]` the column sorted by and which way, which the page sorts its rows by.
 */
@Directive({ selector: "[kpDataGrid]", exportAs: "kpDataGrid" })
export class KpDataGrid<Value = unknown> implements OnInit {
  readonly selectionMode = input<DataGridSelectionMode>()
  readonly selectedValue = model<readonly Value[] | undefined>(undefined)
  readonly defaultSelectedValue = input<readonly Value[]>()
  readonly sort = model<DataGridSort | null | undefined>(undefined)
  readonly defaultSort = input<DataGridSort | null>()
  /** How many rows Page Up and Page Down move focus by. Default 10. */
  readonly pageSize = input<number>()
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `selectAll`, the checkbox that chooses every row (`"Select all"`), and
   * `selectRow`, a row's checkbox, told the row's value (`"Select row"`, the same for each: name
   * it after its row). An `aria-label` given to the checkbox itself wins.
   */
  readonly labels = input<DataGridProps<Value>["labels"]>()
  readonly kpId = input<string>()
  /** Rows about to be chosen or taken away; `details.cancel()` keeps them. */
  readonly selectedChanged = output<{
    value: Value[]
    details: ChangeDetails<DataGridSelectedChangeReason>
  }>()
  /** A sortable header pressed, with the sort asked for; `details.cancel()` keeps the sort. */
  readonly sortChanged = output<{
    value: DataGridSort
    details: ChangeDetails<DataGridSortChangeReason>
  }>()

  controller!: DataGrid<Value>
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    selectionMode: this.selectionMode(),
    selectedValue: this.selectedValue(),
    defaultSelectedValue: this.defaultSelectedValue(),
    sort: this.sort(),
    defaultSort: this.defaultSort(),
    pageSize: this.pageSize(),
    labels: this.labels(),
    onSelectedChange: (value: Value[], details: ChangeDetails<DataGridSelectedChangeReason>) => {
      this.selectedChanged.emit({ value, details })
      if (!details.canceled) {
        this.selectedValue.set(value)
        this.props.sync()
      }
    },
    onSortChange: (value: DataGridSort, details: ChangeDetails<DataGridSortChangeReason>) => {
      this.sortChanged.emit({ value, details })
      if (!details.canceled) {
        this.sort.set(value)
        this.props.sync()
      }
    },
  }))
  private readonly part = hostPart()
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createDataGrid(this.props(), { direction: this.around?.direction })
    this.part(this.controller.root)
    this.mount(this.controller)
  }
}

/** On the `<thead>` that holds the header's rows. */
@Directive({ selector: "[kpDataGridHeader]" })
export class KpDataGridHeader implements OnInit {
  private readonly root = inject(KpDataGrid)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.header)
  }
}

/** On the `<tbody>` that holds the rows of data. */
@Directive({ selector: "[kpDataGridBody]" })
export class KpDataGridBody implements OnInit {
  private readonly root = inject(KpDataGrid)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.body)
  }
}

/**
 * One row. `value` tells it from the others in the grid; a header's row is given none.
 * `state()` is its state, for the template (`#row="kpDataGridRow"`).
 */
@Directive({ selector: "[kpDataGridRow]", exportAs: "kpDataGridRow" })
export class KpDataGridRow implements OnInit {
  readonly value = input<unknown>()
  /** Disables the row: it cannot be chosen or taken away. Its cells are still reached. */
  readonly disabled = input(false, { transform: booleanAttribute })
  private readonly root = inject(KpDataGrid)
  private readonly part = statePart<StateOf<Parts["row"]>>()
  /** The part's state, as its `data-*` attributes say it, for the template. */
  readonly state = this.part.state
  private readonly options = inputsSignal(this, () => ({ disabled: this.disabled() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  /**
   * The row as it is now, which its parts follow: made for the directive, since the controller
   * makes a new row each time it is asked, and again for another value.
   */
  readonly current = remade(this.value, (value) => {
    const options = this.options()
    return this.root.controller.row(value, () => defined(options.get()))
  })

  /** The row as it is now. */
  get row(): DataGridRow {
    return this.current.peek()
  }

  ngOnInit(): void {
    const { current } = this
    this.part(computed(() => current.get().root))
  }
}

/**
 * A column's header. Given a `column` and `sortable`, a press sorts by it. `state()` is its
 * state, for the template: `#head="kpDataGridColumnHeader"`, then
 * `@if (head.state().sortDirection === "ascending") { … }`.
 */
@Directive({ selector: "[kpDataGridColumnHeader]", exportAs: "kpDataGridColumnHeader" })
export class KpDataGridColumnHeader implements OnInit {
  /** What names the column in the sort: given, its header can be sortable. */
  readonly column = input<string>()
  /** A press on the header (or Enter or Space on it) sorts the rows by this column. */
  readonly sortable = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  private readonly root = inject(KpDataGrid)
  private readonly part = statePart<StateOf<Parts["columnHeader"]>>()
  /** The part's state, as its `data-*` attributes say it, for the template. */
  readonly state = this.part.state
  private readonly options = inputsSignal(this, () => ({
    column: this.column(),
    sortable: this.sortable(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.part(this.root.controller.columnHeader(() => defined(options.get())))
  }
}

/** One cell of a row. */
@Directive({ selector: "[kpDataGridCell]" })
export class KpDataGridCell implements OnInit {
  private readonly root = inject(KpDataGrid)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.cell())
  }
}

/**
 * A checkbox that chooses every row, or takes them all away. `state()` is its state, for the
 * template (`#all="kpDataGridSelectAll"`, `all.state().indeterminate`).
 */
@Directive({ selector: "[kpDataGridSelectAll]", exportAs: "kpDataGridSelectAll" })
export class KpDataGridSelectAll implements OnInit {
  private readonly root = inject(KpDataGrid)
  private readonly put = statePart<StateOf<Parts["selectAll"]>>()
  /** The part's state, as its `data-*` attributes say it, for the template. */
  readonly state = this.put.state

  ngOnInit(): void {
    this.put(this.root.controller.selectAll)
  }
}

/**
 * A checkbox that chooses its row, or takes it away. `state()` is its state, for the template
 * (`#box="kpDataGridSelectRow"`, `box.state().checked`).
 */
@Directive({ selector: "[kpDataGridSelectRow]", exportAs: "kpDataGridSelectRow" })
export class KpDataGridSelectRow implements OnInit {
  private readonly owner = inject(KpDataGridRow)
  private readonly put = statePart<StateOf<Parts["selectRow"]>>()
  /** The part's state, as its `data-*` attributes say it, for the template. */
  readonly state = this.put.state

  ngOnInit(): void {
    const { current } = this.owner
    this.put(computed(() => current.get().checkbox))
  }
}
