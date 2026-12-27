<script lang="ts">
  import * as NavigationMenu from "../../src/navigation-menu/index.ts"
  import type { Held, Row } from "./held.ts"

  let { rows, hold, told }: Held = $props()

  let deep = $state<Row | null>(null)
  let raw = $state.raw<Row | null>(null)

  export function held() {
    return hold === "state" ? deep : raw
  }
</script>

{#snippet content()}
  <!-- In a row: the popup opens below the triggers, over none of them. -->
  <NavigationMenu.List style="display: flex; gap: 8px; list-style: none">
    {#each rows as row (row.value)}
      <NavigationMenu.Item value={row}>
        <NavigationMenu.Trigger data-testid={row.value}>{row.label}</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href={`#${row.value}`}>{row.label}</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    {/each}
  </NavigationMenu.List>
  <NavigationMenu.Portal>
    <NavigationMenu.Positioner>
      <NavigationMenu.Popup>
        <NavigationMenu.Viewport />
      </NavigationMenu.Popup>
    </NavigationMenu.Positioner>
  </NavigationMenu.Portal>
{/snippet}

{#if hold === "own"}
  <NavigationMenu.Root aria-label="Rows" onValueChange={told}>
    {@render content()}
  </NavigationMenu.Root>
{:else if hold === "state"}
  <NavigationMenu.Root aria-label="Rows" onValueChange={told} bind:value={deep}>
    {@render content()}
  </NavigationMenu.Root>
{:else}
  <NavigationMenu.Root aria-label="Rows" onValueChange={told} bind:value={raw}>
    {@render content()}
  </NavigationMenu.Root>
{/if}
