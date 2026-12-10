<script lang="ts">
  import Part from "../Part.svelte"
  import { useDataGrid } from "./context.ts"
  import type { HeaderProps } from "./types.ts"

  let props: HeaderProps = $props()
  const part = useDataGrid().header
</script>

<Part of={part} tag="thead" {...props} />
