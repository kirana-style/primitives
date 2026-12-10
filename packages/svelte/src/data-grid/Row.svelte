<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { provideRow, useDataGrid } from "./context.ts"
  import type { RowProps } from "./types.ts"

  let { value, disabled, ...rest }: RowProps = $props()
  const options = toSignal(() => ({ disabled }))
  // A row is its value for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const row = provideRow(useDataGrid().row(value, () => defined(options.get())))
</script>

<Part of={row.root} tag="tr" {...rest} />
