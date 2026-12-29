<script lang="ts">
  import { Command } from "../../src/command.ts"

  // The same command under "Recent" and among them all: two items of one value.
  const ITEMS = ["copy", "paste", "copy", "cut"]
</script>

<Command.Root>
  <Command.Input aria-label="Command" />
  <Command.List>
    {#each ITEMS as value, index (index)}
      <Command.Item {value} data-row={index}>{value}</Command.Item>
    {/each}
  </Command.List>
</Command.Root>
