<script lang="ts">
  import Part from "../Part.svelte"
  import { remade } from "../runtime.svelte.ts"
  import { useDatePicker } from "./context.ts"
  import type { PresetProps } from "./types.ts"

  // Makes the value the one it is given: pressed while it is.
  let { value, ...rest }: PresetProps = $props()
  const picker = useDatePicker()
  // The value it gives is the one it has now.
  const part = remade(
    () => value,
    (now) => picker.preset(now)
  )
</script>

<Part of={part.current} tag="button" {...rest} />
