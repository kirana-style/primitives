<script lang="ts">
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade } from "../runtime.svelte.ts"
  import { CHIP, useCombobox } from "./context.ts"
  import type { ChipProps } from "./types.ts"

  // With `multiple`: one chosen value. Its `value` is what its remove button takes away.
  let { value, ...rest }: ChipProps = $props()
  const combobox = useCombobox()
  setContext(CHIP, () => value)
  const part = remade(
    () => value,
    (now) => combobox.chip(now)
  )
</script>

<Part of={part.current} tag="span" {...rest} />
