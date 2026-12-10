<script lang="ts">
  import Part from "../Part.svelte"
  import { useDataGrid } from "./context.ts"
  import type { SelectAllProps } from "./types.ts"

  let props: SelectAllProps = $props()
  const part = useDataGrid().selectAll
</script>

<Part of={part} tag="button" {...props} />
