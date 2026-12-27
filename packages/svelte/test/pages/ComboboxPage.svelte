<script lang="ts">
  import { Combobox } from "../../src/combobox.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<Combobox.Root inline onValueChange={(value) => told(value)}>
  <Combobox.Input aria-label="Fruit" />
  <Combobox.Popup>
    {#each values as value, index (index)}
      <Combobox.Item {value} data-row={index}>
        {named(value)}<Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
      </Combobox.Item>
    {/each}
  </Combobox.Popup>
</Combobox.Root>
