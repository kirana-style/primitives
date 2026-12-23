<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { mounting, remade, toSignal } from "../runtime.svelte.ts"
  import { provideItem, provideLevel, useLevel, useTree } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, branch, disabled, loading, label, ...rest }: ItemProps = $props()
  const level = provideLevel(useLevel() + 1)
  const options = toSignal(() => ({ branch, disabled, loading, label, level }))
  const tree = useTree()
  // Made again for another value: a page that keeps its nodes by place gives one another.
  const item = provideItem(
    remade(
      () => value,
      (now) => tree.item(now, () => defined(options.get()))
    )
  )
  mounting(item)
</script>

<Part of={item.current.root} tag="div" {...rest} />
