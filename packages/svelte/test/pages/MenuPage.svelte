<script lang="ts">
  import { Menu } from "../../src/menu.ts"
  import { named } from "../held.svelte.ts"

  let { values, told }: { values: string[]; told: (value: unknown) => void } = $props()
</script>

<Menu.Root>
  <Menu.Trigger data-testid="trigger">View</Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner>
      <Menu.Popup>
        <Menu.RadioGroup onValueChange={(value) => told(value)}>
          {#each values as value, index (index)}
            <Menu.RadioItem {value} closeOnClick={false} data-row={index}>
              {named(value)}<Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
            </Menu.RadioItem>
          {/each}
        </Menu.RadioGroup>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
