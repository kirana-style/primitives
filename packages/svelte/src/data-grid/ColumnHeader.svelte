<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useDataGrid } from "./context.ts"
  import type { ColumnHeaderProps } from "./types.ts"

  let { column, sortable, ...rest }: ColumnHeaderProps = $props()
  const options = toSignal(() => ({ column, sortable }))
  const part = useDataGrid().columnHeader(() => defined(options.get()))
</script>

<Part of={part} tag="th" {...rest} />
