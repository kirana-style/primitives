<script lang="ts">
  import type { ListCollection } from "@kirana-ui/core"

  import * as Select from "../../src/select/index.ts"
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

  // svelte-ignore state_referenced_locally
  let deep = $state<Row | Row[] | null>(multiple ? [] : null)
  // svelte-ignore state_referenced_locally
  let raw = $state.raw<Row | Row[] | null>(multiple ? [] : null)
  let deepRows = $state<Row[]>([])
  let rawRows = $state.raw<Row[]>([])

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
  <Select.Trigger data-testid="trigger"><Select.Value placeholder="Pick" /></Select.Trigger>
  <Select.Portal>
    <Select.Positioner>
      <Select.Popup>
        {#each rows as row, index (row.value)}
          <Select.Item value={row} {index} data-testid={row.value}>
            <Select.ItemText>{row.label}</Select.ItemText>
          </Select.Item>
        {/each}
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
{/snippet}

{#if hold === "own"}
  <Select.Root {multiple} {virtualized} itemToStringLabel={label} onValueChange={told}>
    {@render content()}
  </Select.Root>
{:else if several && hold === "state"}
  <Select.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValuesChange={told}
    bind:values={deepRows}
  >
    {@render content()}
  </Select.Root>
{:else if several}
  <Select.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValuesChange={told}
    bind:values={rawRows}
  >
    {@render content()}
  </Select.Root>
{:else if hold === "state"}
  <Select.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValueChange={told}
    bind:value={deep}
  >
    {@render content()}
  </Select.Root>
{:else}
  <Select.Root
    {multiple}
    {virtualized}
    itemToStringLabel={label}
    onValueChange={told}
    bind:value={raw}
  >
    {@render content()}
  </Select.Root>
{/if}
