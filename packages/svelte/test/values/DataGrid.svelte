<script lang="ts">
  import * as DataGrid from "../../src/data-grid/index.ts"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told }: Held = $props()

  let deep = $state<Row[]>([])
  let raw = $state.raw<Row[]>([])

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  <DataGrid.Header>
    <DataGrid.Row>
      <DataGrid.ColumnHeader>Name</DataGrid.ColumnHeader>
    </DataGrid.Row>
  </DataGrid.Header>
  <DataGrid.Body>
    {#each rows as row (row.value)}
      <DataGrid.Row value={row} data-testid={row.value}>
        <DataGrid.Cell data-testid={`${row.value}-cell`}>{row.label}</DataGrid.Cell>
      </DataGrid.Row>
    {/each}
  </DataGrid.Body>
{/snippet}

{#if hold === "own"}
  <DataGrid.Root aria-label="Rows" selectionMode="single" onSelectedChange={told}>
    {@render content()}
  </DataGrid.Root>
{:else if hold === "state"}
  <DataGrid.Root
    aria-label="Rows"
    selectionMode="single"
    onSelectedChange={told}
    bind:selectedValue={deep}
  >
    {@render content()}
  </DataGrid.Root>
{:else}
  <DataGrid.Root
    aria-label="Rows"
    selectionMode="single"
    onSelectedChange={told}
    bind:selectedValue={raw}
  >
    {@render content()}
  </DataGrid.Root>
{/if}
