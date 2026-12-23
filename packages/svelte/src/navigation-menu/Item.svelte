<script lang="ts">
  import Part from "../Part.svelte"
  import { mounting, remade } from "../runtime.svelte.ts"
  import { provideItem, useNavigation } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `value` tells this item from the others; an item that is given none makes its own.
  let { value, ...rest }: ItemProps = $props()
  const generated = $props.id()
  const controller = useNavigation()
  // Made again for another value: a page that keeps its items by place gives one another.
  const item = provideItem(
    remade(
      () => (value === undefined ? generated : value),
      (now) => controller.item(now)
    )
  )
  mounting(item)
</script>

<Part of={controller.itemPart} tag="li" {...rest} />
