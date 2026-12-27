<script lang="ts">
  import * as RadioGroup from "../../src/radio-group/index.ts"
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
    <RadioGroup.Item value={row} data-testid={row.value}>{row.label}</RadioGroup.Item>
  {/each}
{/snippet}

{#if hold === "own"}
  <RadioGroup.Root aria-label="Rows" onValueChange={told}>{@render content()}</RadioGroup.Root>
{:else if hold === "state"}
  <RadioGroup.Root aria-label="Rows" onValueChange={told} bind:value={deep}>
    {@render content()}
  </RadioGroup.Root>
{:else}
  <RadioGroup.Root aria-label="Rows" onValueChange={told} bind:value={raw}>
    {@render content()}
  </RadioGroup.Root>
{/if}
