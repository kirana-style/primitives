<script lang="ts">
  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { useCommand, useGroup } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `label` is what is filtered, the item's text when left out; `keywords` are other words for it.
  let {
    value,
    disabled,
    label,
    keywords,
    alwaysRender,
    onSelect,
    id,
    index,
    ...rest
  }: ItemProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({
    disabled,
    label,
    keywords,
    alwaysRender,
    onSelect,
    index,
    id: id ?? generated,
  }))
  const controller = useCommand()
  const group = useGroup()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => controller.item(now, () => options.get(), group)
  )
</script>

<Part of={part.current} tag="div" {...rest} />
