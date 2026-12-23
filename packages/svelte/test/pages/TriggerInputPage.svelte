<script lang="ts">
  import { TriggerMenu } from "../../src/trigger-menu.ts"

  let { told }: { told: (value: unknown) => void } = $props()
</script>

<!-- A field no one holds: its `value` is the component's own, and changes as one types. -->
<TriggerMenu.Root onSelect={(value: string) => told(value)}>
  <TriggerMenu.Input aria-label="Assignee" data-testid="field" />
  <TriggerMenu.Portal>
    <TriggerMenu.Positioner>
      <TriggerMenu.Popup aria-label="People">
        <TriggerMenu.Item value="hollis" data-testid="hollis">Hollis Grant</TriggerMenu.Item>
        <TriggerMenu.Item value="kofi" data-testid="kofi">Kofi Mensah</TriggerMenu.Item>
      </TriggerMenu.Popup>
    </TriggerMenu.Positioner>
  </TriggerMenu.Portal>
</TriggerMenu.Root>
