<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { ItemRowProps } from "./types.ts"

  let props: ItemRowProps = $props()
  const item = useItem()
</script>

<Part of={item.current.row} tag="div" {...props} />
