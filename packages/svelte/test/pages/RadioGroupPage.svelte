<script lang="ts">
  import { RadioGroup } from "../../src/radio-group.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<RadioGroup.Root name="fruit" onValueChange={(value) => told(value)}>
  {#each values as value, index (index)}
    <RadioGroup.Item {value} data-row={index}>
      {named(value)}<RadioGroup.Indicator>•</RadioGroup.Indicator>
    </RadioGroup.Item>
  {/each}
</RadioGroup.Root>
