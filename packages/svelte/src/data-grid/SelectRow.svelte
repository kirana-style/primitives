<script lang="ts">
  import Part from "../Part.svelte"
  import { useRow } from "./context.ts"
  import type { SelectRowProps } from "./types.ts"

  let props: SelectRowProps = $props()
  const row = useRow()
</script>

<Part of={row.current.checkbox} tag="button" {...props} />
