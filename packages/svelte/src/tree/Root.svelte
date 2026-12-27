<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { TreeExpandedChangeReason, TreeSelectedChangeReason } from "@kirana-ui/core/reasons"
  import { createTree } from "@kirana-ui/core/tree"
  import type { Tree } from "@kirana-ui/core/tree"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller, toldValue } from "../runtime.svelte.ts"
  import { provide, provideLevel } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    expandedValue = $bindable(),
    defaultExpandedValue,
    onExpandedChange,
    selectionMode,
    selectedValue = $bindable(),
    defaultSelectedValue,
    onSelectedChange,
    expandOnClick,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  // The core is given back each value it told, never Svelte's proxy of it (`toldValue`).
  const open = toldValue(
    () => expandedValue,
    (next) => (expandedValue = next)
  )
  const chosen = toldValue(
    () => selectedValue,
    (next) => (selectedValue = next)
  )

  function expand(next: Value[], by: ChangeDetails<TreeExpandedChangeReason>) {
    onExpandedChange?.(next, by)
    if (!by.canceled) open.set(next)
  }

  function select(next: Value[], by: ChangeDetails<TreeSelectedChangeReason>) {
    onSelectedChange?.(next, by)
    if (!by.canceled) chosen.set(next)
  }

  const made = controller(within(createTree<Value>, { direction: useDirectionAround() }), () => ({
    id: id ?? generated,
    expandedValue: open.current,
    defaultExpandedValue,
    onExpandedChange: expand,
    selectionMode,
    selectedValue: chosen.current,
    defaultSelectedValue,
    onSelectedChange: select,
    expandOnClick,
  }))
  provide(made as Tree)
  provideLevel(0)
</script>

<Part of={made.root} tag="div" {...rest} />
