<script lang="ts">
  import type { ListCollection } from "@kirana-ui/core"

  import * as Listbox from "../../src/listbox/index.ts"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told, asked }: Held = $props()

  let deep = $state<Row[]>([])
  let raw = $state.raw<Row[]>([])

  // svelte-ignore state_referenced_locally
  const virtualized: ListCollection = {
    count: rows.length,
    label: (index) => rows[index]!.label,
    indexOf: (value) => (asked(value), rows.indexOf(value as Row)),
    scrollToIndex: () => {},
  }

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  {#each rows as row, index (row.value)}
    <Listbox.Item value={row} {index} data-testid={row.value}>{row.label}</Listbox.Item>
  {/each}
{/snippet}

{#if hold === "own"}
  <Listbox.Root aria-label="Rows" {virtualized} onValueChange={told} data-testid="list">
    {@render content()}
  </Listbox.Root>
{:else if hold === "state"}
  <Listbox.Root
    aria-label="Rows"
    {virtualized}
    onValueChange={told}
    bind:value={deep}
    data-testid="list"
  >
    {@render content()}
  </Listbox.Root>
{:else}
  <Listbox.Root
    aria-label="Rows"
    {virtualized}
    onValueChange={told}
    bind:value={raw}
    data-testid="list"
  >
    {@render content()}
  </Listbox.Root>
{/if}
<button type="button" data-testid="away">Away</button>
