<script lang="ts" generics="Value">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { ListboxValueChangeReason } from "@kirana-ui/core/reasons"
  import { createListbox } from "@kirana-ui/core/listbox"

  import Part from "../Part.svelte"
  import { controller, toldValue } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple,
    disabled,
    loop,
    name,
    form,
    virtualized,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  // The core is given back the value it told, never Svelte's proxy of it (`toldValue`).
  const given = toldValue(
    () => value,
    (next) => (value = next)
  )

  function change(next: Value[], by: ChangeDetails<ListboxValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) given.set(next)
  }

  const made = provide(
    controller(createListbox, () => ({
      id: id ?? generated,
      value: given.current,
      defaultValue,
      multiple,
      disabled,
      loop,
      name,
      form,
      virtualized,
      onValueChange: change,
    }))
  )
</script>

<Part of={made.root} tag="div" {...rest} />
