<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { NavigationMenuValueChangeReason } from "@kirana-ui/core/reasons"
  import { createNavigationMenu } from "@kirana-ui/core/navigation-menu"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { outer, provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    delay,
    closeDelay,
    orientation,
    actionsRef,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  function change(next: Value | null, by: ChangeDetails<NavigationMenuValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) value = next
  }

  // Read before this root provides its own: inside another's content, it is nested.
  const parent = outer()
  const made = provide(
    controller(within(createNavigationMenu, { direction: useDirectionAround(), parent }), () => ({
      id: id ?? generated,
      value,
      defaultValue,
      delay,
      closeDelay,
      orientation,
      actionsRef,
      onValueChange: change,
    }))
  )
</script>

<Part of={made.root} tag="nav" {...rest} />
