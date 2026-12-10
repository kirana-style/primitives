<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { AccordionValueChangeReason } from "@kirana-ui/core/reasons"
  import { createAccordion } from "@kirana-ui/core/accordion"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple,
    disabled,
    orientation,
    loop,
    loopFocus,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  function change(next: Value[], by: ChangeDetails<AccordionValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) value = next
  }

  const made = provide(
    controller(within(createAccordion, { direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      value,
      defaultValue,
      multiple,
      disabled,
      orientation,
      loop,
      loopFocus,
      onValueChange: change,
    }))
  )
</script>

<Part of={made.root} tag="div" {...rest} />
