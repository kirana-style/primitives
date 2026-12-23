<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { HeaderProps } from "./types.ts"

  let props: HeaderProps = $props()
  const item = useItem()
</script>

<Part of={item.current.header} tag="h3" {...props} />
