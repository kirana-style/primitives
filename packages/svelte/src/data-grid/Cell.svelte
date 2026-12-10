<script lang="ts">
  import Part from "../Part.svelte"
  import { useDataGrid } from "./context.ts"
  import type { CellProps } from "./types.ts"

  let props: CellProps = $props()
  const part = useDataGrid().cell()
</script>

<Part of={part} tag="td" {...props} />
