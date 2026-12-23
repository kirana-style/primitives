<script lang="ts">
  import Part from "../Part.svelte"
  import { useItem } from "./context.ts"
  import type { TriggerProps } from "./types.ts"

  let props: TriggerProps = $props()
  const item = useItem()
</script>

<Part of={item.current.trigger} tag="button" {...props} />
