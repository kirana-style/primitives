<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { provideWithin, useToolbar } from "./context.ts"
  import type { GroupProps } from "./types.ts"

  let { disabled, ...rest }: GroupProps = $props()
  const options = toSignal(() => ({ disabled }))
  const part = useToolbar().group(() => defined(options.get()))
  provideWithin(part.toolbar)
</script>

<Part of={part} tag="div" {...rest} />
