<script lang="ts">
  import * as Tabs from "../../src/tabs/index.ts"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told }: Held = $props()

  let deep = $state<Row | null>(null)
  let raw = $state.raw<Row | null>(null)

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  <Tabs.List aria-label="Rows">
    {#each rows as row (row.value)}
      <Tabs.Tab value={row} data-testid={row.value}>{row.label}</Tabs.Tab>
    {/each}
  </Tabs.List>
  {#each rows as row (row.value)}
    <Tabs.Panel value={row}>{row.label}</Tabs.Panel>
  {/each}
{/snippet}

{#if hold === "own"}
  <Tabs.Root onValueChange={told}>{@render content()}</Tabs.Root>
{:else if hold === "state"}
  <Tabs.Root onValueChange={told} bind:value={deep}>{@render content()}</Tabs.Root>
{:else}
  <Tabs.Root onValueChange={told} bind:value={raw}>{@render content()}</Tabs.Root>
{/if}
