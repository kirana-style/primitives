<script lang="ts">
  import * as Menu from "../../src/menu/index.ts"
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
    <Menu.RadioItem value={row} data-testid={row.value}>{row.label}</Menu.RadioItem>
  {/each}
{/snippet}

<Menu.Root>
  <Menu.Trigger data-testid="trigger">Rows</Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner>
      <Menu.Popup>
        {#if hold === "own"}
          <Menu.RadioGroup onValueChange={told}>{@render content()}</Menu.RadioGroup>
        {:else if hold === "state"}
          <Menu.RadioGroup onValueChange={told} bind:value={deep}>
            {@render content()}
          </Menu.RadioGroup>
        {:else}
          <Menu.RadioGroup onValueChange={told} bind:value={raw}>
            {@render content()}
          </Menu.RadioGroup>
        {/if}
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
