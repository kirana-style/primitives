<script lang="ts">
  import { SegmentedControl } from "../../src/segmented-control.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<SegmentedControl.Root name="fruit" onValueChange={(value) => told(value)}>
  {#each values as value, index (index)}
    <SegmentedControl.Item {value} data-row={index}>{named(value)}</SegmentedControl.Item>
  {/each}
</SegmentedControl.Root>
