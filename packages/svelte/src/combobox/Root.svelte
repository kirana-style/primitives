<script lang="ts" generics="Value, Multiple extends boolean | undefined = false">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    ComboboxHighlightedValueChangeReason,
    ComboboxInputValueChangeReason,
    ComboboxOpenChangeReason,
    ComboboxValueChangeReason,
    ComboboxValuesChangeReason,
  } from "@kirana-ui/core/reasons"
  import { createCombobox } from "@kirana-ui/core/combobox"

  import { useDirectionAround } from "../direction/context.ts"
  import { useFieldAround } from "../field/context.ts"

  import Part from "../Part.svelte"
  import { controller, fromSignal, givenValue, toldValue } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    inputValue = $bindable(),
    defaultInputValue,
    onInputValueChange,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    actionsRef,
    disabled,
    readOnly,
    name,
    form,
    items,
    filter,
    required,
    multiple,
    values = $bindable(),
    defaultValues,
    onValuesChange,
    inline,
    virtualized,
    presentation,
    sheetBelow,
    autoHighlight,
    highlightedValue = $bindable(),
    defaultHighlightedValue,
    onHighlightedValueChange,
    itemToStringLabel,
    itemToStringValue,
    id,
    children,
  }: RootProps<Value, Multiple> = $props()
  const generated = $props.id()

  type Given = RootProps<Value, Multiple>

  // The core is given back each value it told, never Svelte's proxy of it (`toldValue`).
  const chosen = toldValue(
    () => value,
    (next) => (value = next)
  )
  const several = toldValue(
    () => values,
    (next) => (values = next)
  )
  const toldLit = toldValue(
    () => highlightedValue,
    (next) => (highlightedValue = next)
  )
  const lit = givenValue(
    () => toldLit.current,
    (next) => toldLit.set(next)
  )

  function changeValue(next: Value | Value[] | null, by: ChangeDetails<ComboboxValueChangeReason>) {
    // With `multiple` the core tells the list here, as Base UI's `onValueChange` is told it,
    // with the list's own details.
    if (multiple && Array.isArray(next))
      return changeValues(next, by as ChangeDetails<ComboboxValuesChangeReason>)
    onValueChange?.(next as Parameters<NonNullable<Given["onValueChange"]>>[0], by)
    if (!by.canceled) chosen.set(next as Given["value"])
  }

  function changeInput(next: string, by: ChangeDetails<ComboboxInputValueChangeReason>) {
    onInputValueChange?.(next, by)
    if (!by.canceled) inputValue = next
  }

  function changeValues(next: Value[], by: ChangeDetails<ComboboxValuesChangeReason>) {
    // Base UI's callback first, the one called when both are given; then the older one.
    if (onValueChange) onValueChange(next as Parameters<NonNullable<Given["onValueChange"]>>[0], by)
    else onValuesChange?.(next, by)
    if (by.canceled) return
    // Written back to what the caller holds: the older `values` only when it holds that alone.
    if (values !== undefined && value === undefined) several.set(next)
    else chosen.set(next as Given["value"])
  }

  function changeOpen(next: boolean, by: ChangeDetails<ComboboxOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  function changeHighlight(
    next: Value | null,
    by: ChangeDetails<ComboboxHighlightedValueChangeReason>
  ) {
    onHighlightedValueChange?.(next, by)
    if (!by.canceled) lit.set(next)
  }

  const made = provide(
    controller(
      within(createCombobox, { field: useFieldAround(), direction: useDirectionAround() }),
      () => ({
        id: id ?? generated,
        value: chosen.current,
        defaultValue,
        inputValue,
        defaultInputValue,
        open,
        defaultOpen,
        actionsRef,
        disabled,
        readOnly,
        name,
        form,
        items,
        filter,
        required,
        multiple,
        values: several.current,
        defaultValues,
        onValuesChange: changeValues,
        inline,
        virtualized,
        presentation,
        sheetBelow,
        autoHighlight,
        highlightedValue: lit.current,
        defaultHighlightedValue,
        onHighlightedValueChange: changeHighlight,
        itemToStringLabel,
        itemToStringValue,
        onValueChange: changeValue,
        onInputValueChange: changeInput,
        onOpenChange: changeOpen,
      })
    )
  )
  const named = fromSignal(made.named)
</script>

{@render children?.()}
{#if named.current}
  <Part of={made.hidden} tag="input" />
{/if}
