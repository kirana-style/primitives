<script lang="ts">
  import * as Tree from "../../src/tree/index.ts"
  import type { Held, Row } from "./held.ts"

  // Each row is a branch with one leaf: a press on it chooses it and opens it.
  let { rows, hold, told, opened }: Held & { opened: (value: unknown) => void } = $props()

  let deepChosen = $state<Row[]>([])
  let rawChosen = $state.raw<Row[]>([])
  let deepOpen = $state<Row[]>([])
  let rawOpen = $state.raw<Row[]>([])

  export function held() {
    return hold === "state" ? deepChosen : rawChosen
  }

  export function open() {
    return hold === "state" ? deepOpen : rawOpen
  }
</script>

{#snippet content()}
  {#each rows as row (row.value)}
    <Tree.Item value={row} branch data-testid={row.value}>
      <Tree.ItemRow data-testid={`${row.value}-row`}>
        <Tree.ItemText>{row.label}</Tree.ItemText>
      </Tree.ItemRow>
      <Tree.Group>
        <Tree.Item value={`${row.value}-leaf`}>
          <Tree.ItemRow><Tree.ItemText>{row.label} leaf</Tree.ItemText></Tree.ItemRow>
        </Tree.Item>
      </Tree.Group>
    </Tree.Item>
  {/each}
{/snippet}

{#if hold === "own"}
  <Tree.Root aria-label="Rows" onSelectedChange={told} onExpandedChange={opened}>
    {@render content()}
  </Tree.Root>
{:else if hold === "state"}
  <Tree.Root
    aria-label="Rows"
    onSelectedChange={told}
    onExpandedChange={opened}
    bind:selectedValue={deepChosen}
    bind:expandedValue={deepOpen}
  >
    {@render content()}
  </Tree.Root>
{:else}
  <Tree.Root
    aria-label="Rows"
    onSelectedChange={told}
    onExpandedChange={opened}
    bind:selectedValue={rawChosen}
    bind:expandedValue={rawOpen}
  >
    {@render content()}
  </Tree.Root>
{/if}
