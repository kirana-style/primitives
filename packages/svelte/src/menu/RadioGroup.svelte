<script lang="ts" generics="Value">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { MenuRadioGroupValueChangeReason } from "@kirana-ui/core/reasons"

  import Part from "../Part.svelte"
  import { controller, toldValue } from "../runtime.svelte.ts"
  import { provideRadioGroup, useMenu } from "./context.ts"
  import type { RadioGroupProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    disabled,
    ...rest
  }: RadioGroupProps<Value> = $props()

  // The core is given back the value it told, never Svelte's proxy of it (`toldValue`).
  const given = toldValue(
    () => value,
    (next) => (value = next)
  )

  function change(next: Value, by: ChangeDetails<MenuRadioGroupValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) given.set(next)
  }

  const group = provideRadioGroup(
    controller(useMenu().radioGroup<Value>, () => ({
      value: given.current,
      defaultValue,
      disabled,
      onValueChange: change,
    }))
  )
</script>

<Part of={group.root} tag="div" {...rest} />
