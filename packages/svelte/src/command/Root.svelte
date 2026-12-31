<script lang="ts">
  import type { ChangeDetails, ChangeNotice } from "@kirana-ui/core"
  import type {
    CommandHighlightedValueChangeReason,
    CommandInputValueChangeReason,
    CommandItemSelectReason,
  } from "@kirana-ui/core/reasons"
  import { createCommand } from "@kirana-ui/core/command"

  import Part from "../Part.svelte"
  import { controller, givenValue } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    inputValue = $bindable(),
    defaultInputValue,
    onInputValueChange,
    highlightedValue = $bindable(),
    defaultHighlightedValue,
    onHighlightedValueChange,
    onSelect,
    filter,
    loop,
    autoHighlight,
    disabled,
    virtualized,
    id,
    ...rest
  }: RootProps = $props()
  const generated = $props.id()

  const lit = givenValue(
    () => highlightedValue,
    (next) => (highlightedValue = next)
  )

  function changeInput(next: string, by: ChangeDetails<CommandInputValueChangeReason>) {
    onInputValueChange?.(next, by)
    if (!by.canceled) inputValue = next
  }

  function changeHighlight(
    next: string | null,
    by: ChangeDetails<CommandHighlightedValueChangeReason>
  ) {
    onHighlightedValueChange?.(next, by)
    if (!by.canceled) lit.set(next)
  }

  const made = provide(
    controller(createCommand, () => ({
      id: id ?? generated,
      inputValue,
      defaultInputValue,
      highlightedValue: lit.current,
      defaultHighlightedValue,
      filter,
      loop,
      autoHighlight,
      disabled,
      virtualized,
      onInputValueChange: changeInput,
      onHighlightedValueChange: changeHighlight,
      onSelect: (value: string, by: ChangeNotice<CommandItemSelectReason>) => onSelect?.(value, by),
    }))
  )
</script>

<Part of={made.root} tag="div" {...rest} />
