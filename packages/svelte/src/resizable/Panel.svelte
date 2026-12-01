<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useResizable } from "./context.ts"
  import type { PanelProps } from "./types.ts"

  let {
    id,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize,
    onResize,
    ...rest
  }: PanelProps = $props()
  const options = toSignal(() => ({
    id,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize,
    onResize,
  }))
  const part = useResizable().panel(() => defined(options.get()))
</script>

<Part of={part} tag="div" {...rest} />
