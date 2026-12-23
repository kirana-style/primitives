<script lang="ts">
  import { defined } from "@kirana-ui/core"
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { RADIO_ITEM, useRadioGroup } from "./context.ts"
  import type { RadioItemProps } from "./types.ts"

  let { value, disabled, label, closeOnSelect, closeOnClick, ...rest }: RadioItemProps = $props()
  const options = toSignal(() => ({ disabled, label, closeOnSelect, closeOnClick }))
  const group = useRadioGroup()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => group.item(now, () => defined(options.get()))
  )
  setContext(RADIO_ITEM, () => value)
</script>

<Part of={part.current} tag="div" {...rest} />
