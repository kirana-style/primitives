<script lang="ts">
  import Part from "../Part.svelte"
  import { useDataGrid } from "./context.ts"
  import type { BodyProps } from "./types.ts"

  let props: BodyProps = $props()
  const part = useDataGrid().body
</script>

<Part of={part} tag="tbody" {...props} />
