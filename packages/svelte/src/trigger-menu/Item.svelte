<script lang="ts">
  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { useGroup, useTriggerMenu } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `label` is what is filtered and written, the item's text when left out.
  let {
    value,
    disabled,
    label,
    keywords,
    trigger,
    onSelect,
    id,
    ...rest
  }: ItemProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({
    disabled,
    label,
    keywords,
    trigger,
    onSelect,
    id: id ?? generated,
  }))
  const controller = useTriggerMenu()
  const group = useGroup()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => controller.item(now, () => options.get(), group)
  )
</script>

<Part of={part.current} tag="div" {...rest} />
