<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { HandleProps } from "./types.ts"

  let props: HandleProps = $props()
  const part = useItem().handle
</script>

<Part of={part} tag="button" {...props} />
