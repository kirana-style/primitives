<script lang="ts">
  import Toggle from "../../src/toggle/Toggle.svelte"
  import ToggleGroup from "../../src/toggle-group/ToggleGroup.svelte"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told }: Held = $props()

  let deep = $state<Row[]>([])
  let raw = $state.raw<Row[]>([])

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  {#each rows as row (row.value)}
    <Toggle value={row} data-testid={row.value}>{row.label}</Toggle>
  {/each}
{/snippet}

{#if hold === "own"}
  <ToggleGroup aria-label="Rows" onValueChange={told}>{@render content()}</ToggleGroup>
{:else if hold === "state"}
  <ToggleGroup aria-label="Rows" onValueChange={told} bind:value={deep}>
    {@render content()}
  </ToggleGroup>
{:else}
  <ToggleGroup aria-label="Rows" onValueChange={told} bind:value={raw}>
    {@render content()}
  </ToggleGroup>
{/if}
