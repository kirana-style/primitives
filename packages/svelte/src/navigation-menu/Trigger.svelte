<script lang="ts">
  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { useItem } from "./context.ts"
  import type { TriggerProps } from "./types.ts"

  let { disabled, ...rest }: TriggerProps = $props()
  const options = toSignal(() => ({ disabled: disabled ?? undefined }))
  const item = useItem()
  const part = remade(
    () => item.current,
    (now) => now.triggerPart(() => options.get())
  )
</script>

<Part of={part.current} tag="button" {...rest} />
