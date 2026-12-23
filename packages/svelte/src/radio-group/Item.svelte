<script lang="ts">
  import { defined } from "@kirana-ui/core"
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { ITEM, useRadioGroup } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, disabled, id, children, ...rest }: ItemProps = $props()
  const options = toSignal(() => ({ disabled, id }))
  const read = () => defined(options.get())
  const group = useRadioGroup()
  // Made again for another value: a page that keeps its items by place gives one another.
  const made = remade(
    () => value,
    (now) => ({ part: group.item(now, read), input: group.itemInput(now, read) })
  )
  setContext(ITEM, () => value)
</script>

<!-- The native input is the part's own, not its content: with `child` the caller's element is
     the caller's to draw, so the snippet is given `input` to render inside it, last, where
     every other adapter keeps it. A snippet that leaves it out draws a control no form reads. -->
{#snippet held()}<Part of={made.current.input} tag="input" />{/snippet}

<Part of={made.current.part} tag="span" {...rest} held={{ input: held }}>
  {@render children?.()}<Part of={made.current.input} tag="input" />
</Part>
