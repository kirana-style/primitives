<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade } from "../runtime.svelte.ts"
  import { CHIP, useCombobox } from "./context.ts"
  import type { ChipRemoveProps } from "./types.ts"

  let props: ChipRemoveProps = $props()
  const combobox = useCombobox()
  const value = getContext<(() => unknown) | undefined>(CHIP)
  const part = remade(
    () => value?.(),
    (now) => combobox.chipRemove(now)
  )
</script>

<Part of={part.current} tag="button" {...props} />
