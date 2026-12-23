<script lang="ts">
  import { Command } from "../../src/command.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<Command.Root onSelect={(value) => told(value)}>
  <Command.Input aria-label="Fruit" />
  <Command.List>
    {#each values as value, index (index)}
      <Command.Item {value} data-row={index}>{named(value)}</Command.Item>
    {/each}
  </Command.List>
</Command.Root>
