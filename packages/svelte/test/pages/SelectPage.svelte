<script lang="ts">
  import { Select } from "../../src/select.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<Select.Root onValueChange={(value) => told(value)}>
  <Select.Trigger data-testid="trigger"><Select.Value /></Select.Trigger>
  <Select.Portal>
    <Select.Positioner>
      <Select.Popup>
        {#each values as value, index (index)}
          <Select.Item {value} data-row={index}>
            <Select.ItemText>{named(value)}</Select.ItemText><Select.ItemIndicator>
              ✓
            </Select.ItemIndicator>
          </Select.Item>
        {/each}
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>
