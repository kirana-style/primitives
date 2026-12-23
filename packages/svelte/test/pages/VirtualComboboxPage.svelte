<script lang="ts">
  import { Combobox } from "../../src/combobox.ts"

  const ITEMS = Array.from({ length: 200 }, (_, index) => `Item ${index + 1}`)
  const SEEN = 20

  let { told }: { told: (value: unknown) => void } = $props()
  let query = $state("")
  const shown = $derived(ITEMS.filter((each) => each.includes(query)))
  const virtualized = $derived({
    count: shown.length,
    label: (index: number) => shown[index]!,
    indexOf: (value: unknown) => shown.indexOf(value as string),
    scrollToIndex: () => {},
  })
</script>

<Combobox.Root
  inline
  filter={null}
  {virtualized}
  onInputValueChange={(text) => (query = text)}
  onValueChange={(value) => told(value)}
>
  <Combobox.Input aria-label="Item" />
  <Combobox.Popup>
    <!-- Kept by place, as a virtualizer keeps its rows. -->
    {#each shown.slice(0, SEEN) as value, index (index)}
      <Combobox.Item {value} {index}>{value}</Combobox.Item>
    {/each}
  </Combobox.Popup>
</Combobox.Root>
