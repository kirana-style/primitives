<script lang="ts">
  import Part from "../Part.svelte"
  import { useRow } from "./context.ts"
  import type { SelectRowProps } from "./types.ts"

  let props: SelectRowProps = $props()
  const part = useRow().checkbox
</script>

<Part of={part} tag="button" {...props} />
