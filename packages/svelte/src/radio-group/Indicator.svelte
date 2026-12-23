<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { fromSignal, mounting, remade } from "../runtime.svelte.ts"
  import { ITEM, useRadioGroup } from "./context.ts"
  import type { IndicatorProps } from "./types.ts"

  // `keepMounted` keeps the mark in the page while its item is not the chosen one.
  let { keepMounted = false, ...rest }: IndicatorProps = $props()
  const group = useRadioGroup()
  const value = getContext<(() => unknown) | undefined>(ITEM)
  const indicator = remade(
    () => value?.(),
    (now) => group.indicator(now)
  )
  mounting(indicator)
  const mounted = $derived(fromSignal(indicator.current.mounted))
</script>

{#if mounted.current || keepMounted}
  <Part of={indicator.current.part} tag="span" {...rest} />
{/if}
