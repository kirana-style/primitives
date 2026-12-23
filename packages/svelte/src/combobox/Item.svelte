<script lang="ts">
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { ITEM, useCombobox, useGroup } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `label` is what is filtered and what the input shows; the item's text when left out.
  let { value, disabled, label, id, index, ...rest }: ItemProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({ disabled, label, index, id: id ?? generated }))
  const combobox = useCombobox()
  const group = useGroup()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => combobox.item(now, () => options.get(), group)
  )
  setContext(ITEM, () => value)
</script>

<Part of={part.current} tag="div" {...rest} />
