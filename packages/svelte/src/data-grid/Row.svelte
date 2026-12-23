<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { provideRow, useDataGrid } from "./context.ts"
  import type { RowProps } from "./types.ts"

  let { value, disabled, ...rest }: RowProps = $props()
  const options = toSignal(() => ({ disabled }))
  const grid = useDataGrid()
  // Made again for another value: a page that keeps its rows by place gives one another.
  const row = provideRow(
    remade(
      () => value,
      (now) => grid.row(now, () => defined(options.get()))
    )
  )
</script>

<Part of={row.current.root} tag="tr" {...rest} />
