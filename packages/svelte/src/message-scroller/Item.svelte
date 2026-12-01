<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useScroller } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, anchor, ...props }: ItemProps = $props()
  const options = toSignal(() => ({ anchor }))
  // An item is its value for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const part = useScroller().item(value, () => options.get())
</script>

<Part of={part} tag="div" {...props} />
