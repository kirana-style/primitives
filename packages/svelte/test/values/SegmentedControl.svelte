<script lang="ts">
  import * as SegmentedControl from "../../src/segmented-control/index.ts"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told }: Held = $props()

  let deep = $state<Row | null>(null)
  let raw = $state.raw<Row | null>(null)

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  {#each rows as row (row.value)}
    <SegmentedControl.Item value={row} data-testid={row.value}>{row.label}</SegmentedControl.Item>
  {/each}
{/snippet}

{#if hold === "own"}
  <SegmentedControl.Root aria-label="Rows" onValueChange={told}>
    {@render content()}
  </SegmentedControl.Root>
{:else if hold === "state"}
  <SegmentedControl.Root aria-label="Rows" onValueChange={told} bind:value={deep}>
    {@render content()}
  </SegmentedControl.Root>
{:else}
  <SegmentedControl.Root aria-label="Rows" onValueChange={told} bind:value={raw}>
    {@render content()}
  </SegmentedControl.Root>
{/if}
