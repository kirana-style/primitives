<script lang="ts">
  import { Listbox } from "../../src/listbox.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<Listbox.Root aria-label="Fruit" onValueChange={(value) => told(value)}>
  {#each values as value, index (index)}
    <Listbox.Item {value} data-row={index}>
      {named(value)}<Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
    </Listbox.Item>
  {/each}
</Listbox.Root>
