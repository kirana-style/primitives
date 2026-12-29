<script lang="ts">
  import { Autocomplete } from "../../src/autocomplete.ts"
  import { Combobox } from "../../src/combobox.ts"
  import { Command } from "../../src/command.ts"

  const ITEMS = Array.from({ length: 300 }, (_, index) => `Item ${index + 1}`)
  const SEEN = 10

  interface Props {
    kind: "autocomplete" | "combobox" | "command"
    /** Whether the page binds the highlight, starting with none of its own. */
    bound?: boolean
    lit?: string | null | undefined
  }
  let { kind, bound = false, lit = $bindable() }: Props = $props()

  // Rows as a virtualizer draws them: moved with the page's next frame, not with the key.
  let start = $state(0)
  let wanted = 0
  let frame = 0
  const virtualized = {
    count: ITEMS.length,
    label: (index: number) => ITEMS[index]!,
    indexOf: (value: unknown) => ITEMS.indexOf(value as string),
    scrollToIndex(index: number) {
      wanted = index
      frame ||= requestAnimationFrame(() => {
        frame = 0
        if (wanted < start || wanted >= start + SEEN) start = Math.max(0, wanted - 2)
      })
    },
  }
  const rows = $derived(
    ITEMS.slice(start, start + SEEN).map((value, at) => ({ value, index: start + at }))
  )
</script>

{#snippet options(Item: typeof Combobox.Item | typeof Command.Item)}
  {#each rows as { value, index } (value)}
    <Item {value} {index}>{value}</Item>
  {/each}
{/snippet}

{#if kind === "combobox"}
  {#snippet parts()}
    <Combobox.Input aria-label="Item" />
    <Combobox.Popup>{@render options(Combobox.Item)}</Combobox.Popup>
  {/snippet}
  {#if bound}
    <Combobox.Root inline {virtualized} bind:highlightedValue={lit}>
      {@render parts()}
    </Combobox.Root>
  {:else}
    <Combobox.Root inline {virtualized}>{@render parts()}</Combobox.Root>
  {/if}
{:else if kind === "command"}
  {#snippet parts()}
    <Command.Input aria-label="Item" />
    <Command.List>{@render options(Command.Item)}</Command.List>
  {/snippet}
  {#if bound}
    <Command.Root {virtualized} bind:highlightedValue={lit}>{@render parts()}</Command.Root>
  {:else}
    <Command.Root {virtualized}>{@render parts()}</Command.Root>
  {/if}
{:else}
  {#snippet parts()}
    <Autocomplete.Input aria-label="Item" />
    <Autocomplete.Popup>{@render options(Autocomplete.Item)}</Autocomplete.Popup>
  {/snippet}
  {#if bound}
    <Autocomplete.Root open {virtualized} bind:highlightedValue={lit}>
      {@render parts()}
    </Autocomplete.Root>
  {:else}
    <Autocomplete.Root open {virtualized}>{@render parts()}</Autocomplete.Root>
  {/if}
{/if}
