<script lang="ts">
  import Part from "../Part.svelte"
  import { useSortableList } from "./context.ts"
  import type { ListProps } from "./types.ts"

  let props: ListProps = $props()
  const part = useSortableList().list
</script>

<Part of={part} tag="div" {...props} />
