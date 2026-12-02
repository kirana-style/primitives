<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useScroller } from "./context.ts"
  import type { ButtonProps } from "./types.ts"

  let { direction, behavior, ...props }: ButtonProps = $props()
  const options = toSignal(() => ({ direction, behavior }))
  const part = useScroller().buttonPart(() => options.get())
</script>

<Part of={part} tag="button" {...props} />
