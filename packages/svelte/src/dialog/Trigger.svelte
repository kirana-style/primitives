<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { useDialog } from "./context.ts"
  import type { TriggerProps } from "./types.ts"

  let { disabled, ...rest }: TriggerProps = $props()
  const options = toSignal(() => ({ disabled: disabled ?? undefined }))
  const part = useDialog().triggerPart(() => options.get())
</script>

<Part of={part} tag="button" {...rest} />
