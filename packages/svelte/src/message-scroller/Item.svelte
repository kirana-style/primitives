<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useScroller } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, anchor, ...props }: ItemProps = $props()
  const options = toSignal(() => ({ value, anchor }))
  const part = useScroller().item(() => options.get())
</script>

<Part of={part} tag="div" {...props} />
