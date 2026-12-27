<script lang="ts">
  import type { ListCollection } from "@kirana-ui/core"

  import * as Combobox from "../../src/combobox/index.ts"
  import type { Held, Row } from "./held.ts"

  // With `multiple`, the chosen rows are held in `value`, or in the older `values` (`several`).
  let {
    rows,
    hold,
    told,
    asked,
    multiple = false,
    several = false,
  }: Held & {
    multiple?: boolean
    several?: boolean
  } = $props()

  // What the caller holds: in deep state (Svelte's proxy of what it is told), or as it is told.
  // svelte-ignore state_referenced_locally
  let deep = $state<Row | Row[] | null>(multiple ? [] : null)
  // svelte-ignore state_referenced_locally
  let raw = $state.raw<Row | Row[] | null>(multiple ? [] : null)
  let deepRows = $state<Row[]>([])
  let rawRows = $state.raw<Row[]>([])
  // The highlight, held the same way.
  let deepLit = $state<Row | null>(null)
  let rawLit = $state.raw<Row | null>(null)

  // Every row is drawn; the collection is what is looked at: what its `indexOf` is asked for.
  // svelte-ignore state_referenced_locally
  const virtualized: ListCollection = {
    count: rows.length,
    label: (index) => rows[index]!.label,
    indexOf: (value) => (asked(value), rows.indexOf(value as Row)),
    scrollToIndex: () => {},
  }
  const label = (row: Row) => row.label

  export function held() {
    if (several) return hold === "state" ? deepRows : rawRows
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  {#if multiple}
    <!-- A chip for each row chosen, drawn from what the combobox shows. -->
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children({ values })}
          {#each values as Row[] as row (row.value)}
            <Combobox.Chip value={row}>
              {row.label}
              <Combobox.ChipRemove data-testid={`remove-${row.value}`}>×</Combobox.ChipRemove>
            </Combobox.Chip>
          {/each}
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  {/if}
  <Combobox.Input aria-label="Row" />
  <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
  <Combobox.Portal>
    <Combobox.Positioner>
      <Combobox.Popup aria-label="Rows">
        {#each rows as row, index (row.value)}
          <Combobox.Item value={row} {index} data-testid={row.value}>{row.label}</Combobox.Item>
        {/each}
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
{/snippet}

{#if hold === "own"}
  <Combobox.Root {multiple} {virtualized} itemToStringLabel={label} onValueChange={told}>
    {@render content()}
  </Combobox.Root>
{:else if several && hold === "state"}
  <Combobox.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValuesChange={told}
    bind:values={deepRows}
    bind:highlightedValue={deepLit}
  >
    {@render content()}
  </Combobox.Root>
{:else if several}
  <Combobox.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValuesChange={told}
    bind:values={rawRows}
    bind:highlightedValue={rawLit}
  >
    {@render content()}
  </Combobox.Root>
{:else if hold === "state"}
  <Combobox.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValueChange={told}
    bind:value={deep}
    bind:highlightedValue={deepLit}
  >
    {@render content()}
  </Combobox.Root>
{:else}
  <Combobox.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValueChange={told}
    bind:value={raw}
    bind:highlightedValue={rawLit}
  >
    {@render content()}
  </Combobox.Root>
{/if}
