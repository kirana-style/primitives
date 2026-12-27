<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    DataGridSelectedChangeReason,
    DataGridSortChangeReason,
  } from "@kirana-ui/core/reasons"
  import { createDataGrid } from "@kirana-ui/core/data-grid"
  import type { DataGrid, DataGridSort } from "@kirana-ui/core/data-grid"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller, toldValue } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    selectionMode,
    selectedValue = $bindable(),
    defaultSelectedValue,
    onSelectedChange,
    sort = $bindable(),
    defaultSort,
    onSortChange,
    pageSize,
    labels,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  // The core is given back the value it told, never Svelte's proxy of it (`toldValue`).
  const chosen = toldValue(
    () => selectedValue,
    (next) => (selectedValue = next)
  )

  function select(next: Value[], by: ChangeDetails<DataGridSelectedChangeReason>) {
    onSelectedChange?.(next, by)
    if (!by.canceled) chosen.set(next)
  }

  function sortBy(next: DataGridSort, by: ChangeDetails<DataGridSortChangeReason>) {
    onSortChange?.(next, by)
    if (!by.canceled) sort = next
  }

  const made = controller(
    within(createDataGrid<Value>, { direction: useDirectionAround() }),
    () => ({
      id: id ?? generated,
      selectionMode,
      selectedValue: chosen.current,
      defaultSelectedValue,
      onSelectedChange: select,
      sort,
      defaultSort,
      onSortChange: sortBy,
      pageSize,
      labels,
    })
  )
  provide(made as DataGrid)
</script>

<Part of={made.root} tag="table" {...rest} />
