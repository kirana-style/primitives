<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { ItemTextProps } from "./types.ts"

  let props: ItemTextProps = $props()
  const item = useItem()
</script>

<Part of={item.current.text} tag="span" {...props} />
