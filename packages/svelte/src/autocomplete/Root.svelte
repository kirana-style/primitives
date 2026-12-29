<script lang="ts">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    AutocompleteHighlightedValueChangeReason,
    AutocompleteOpenChangeReason,
    AutocompleteValueChangeReason,
  } from "@kirana-ui/core/reasons"
  import { createAutocomplete } from "@kirana-ui/core/autocomplete"

  import { provide } from "../combobox/context.ts"
  import { useFieldAround } from "../field/context.ts"
  import { controller, givenValue } from "../runtime.svelte.ts"
  import type { RootProps } from "./types.ts"

  // A combobox whose text is the value: `bind:value` is the text, and `bind:highlightedValue` the
  // suggestion the reader is on. The list only suggests.
  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    actionsRef,
    mode,
    filter,
    openOnInputClick,
    disabled,
    readOnly,
    items,
    required,
    name,
    form,
    virtualized,
    autoHighlight,
    highlightedValue = $bindable(),
    defaultHighlightedValue,
    onHighlightedValueChange,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  const lit = givenValue(
    () => highlightedValue,
    (next) => (highlightedValue = next)
  )

  function changeValue(next: string, by: ChangeDetails<AutocompleteValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) value = next
  }

  function changeOpen(next: boolean, by: ChangeDetails<AutocompleteOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  function changeHighlight(
    next: string | null,
    by: ChangeDetails<AutocompleteHighlightedValueChangeReason>
  ) {
    onHighlightedValueChange?.(next, by)
    if (!by.canceled) lit.set(next)
  }

  provide(
    controller(within(createAutocomplete, { field: useFieldAround() }), () => ({
      id: id ?? generated,
      value,
      defaultValue,
      open,
      defaultOpen,
      actionsRef,
      mode,
      filter,
      openOnInputClick,
      disabled,
      readOnly,
      items,
      required,
      name,
      form,
      virtualized,
      autoHighlight,
      highlightedValue: lit.current,
      defaultHighlightedValue,
      onValueChange: changeValue,
      onOpenChange: changeOpen,
      onHighlightedValueChange: changeHighlight,
    }))
  )
</script>

{@render children?.()}
