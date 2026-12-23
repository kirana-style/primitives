<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { fromSignal, mounting, remade } from "../runtime.svelte.ts"
  import { ITEM, useCombobox } from "./context.ts"
  import type { ItemIndicatorProps } from "./types.ts"

  let { keepMounted = false, ...rest }: ItemIndicatorProps = $props()
  const controller = useCombobox()
  const value = getContext<(() => unknown) | undefined>(ITEM)
  const part = remade(
    () => value?.(),
    (now) => controller.itemIndicator(now)
  )
  // In the page while chosen, and through its exit.
  mounting(part)
  const mounted = $derived(fromSignal(part.current.mounted))
</script>

{#if mounted.current || keepMounted}
  <Part of={part.current} tag="span" {...rest} />
{/if}
