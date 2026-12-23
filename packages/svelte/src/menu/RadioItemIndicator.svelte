<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { fromSignal, mounting, remade } from "../runtime.svelte.ts"
  import { RADIO_ITEM, useRadioGroup } from "./context.ts"
  import type { RadioItemIndicatorProps } from "./types.ts"

  let { keepMounted = false, ...rest }: RadioItemIndicatorProps = $props()
  const group = useRadioGroup()
  const value = getContext<(() => unknown) | undefined>(RADIO_ITEM)
  const part = remade(
    () => value?.(),
    (now) => group.indicator(now)
  )
  // In the page while chosen, and through its exit.
  mounting(part)
  const mounted = $derived(fromSignal(part.current.mounted))
</script>

{#if mounted.current || keepMounted}
  <Part of={part.current} tag="span" {...rest} />
{/if}
