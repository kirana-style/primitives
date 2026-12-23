<script lang="ts">
  import * as Accordion from "../../src/accordion/index.ts"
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
    <Accordion.Item value={row}>
      <Accordion.Header>
        <Accordion.Trigger data-testid={row.value}>{row.label}</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{row.label}</Accordion.Panel>
    </Accordion.Item>
  {/each}
{/snippet}

{#if hold === "own"}
  <Accordion.Root onValueChange={told}>{@render content()}</Accordion.Root>
{:else if hold === "state"}
  <Accordion.Root onValueChange={told} bind:value={deep}>{@render content()}</Accordion.Root>
{:else}
  <Accordion.Root onValueChange={told} bind:value={raw}>{@render content()}</Accordion.Root>
{/if}
