<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { ItemIndicatorProps } from "./types.ts"

  let props: ItemIndicatorProps = $props()
  const item = useItem()
</script>

<Part of={item.current.indicator} tag="span" {...props} />
