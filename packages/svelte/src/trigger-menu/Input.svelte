<script lang="ts">
  import Part from "../Part.svelte"
  import { useTriggerMenu } from "./context.ts"
  import type { InputProps } from "./types.ts"

  // The field on an `<input>`. It takes what an `<input>` takes, and `bind:value`: what the menu
  // writes in it is typed through the field's own editing, so the value follows.
  let { value = $bindable(), oninput, ...rest }: InputProps = $props()
  const controller = useTriggerMenu()
  const typed = (event: Event) => {
    value = (event.currentTarget as HTMLInputElement).value
    ;(oninput as ((event: Event) => void) | undefined)?.(event)
  }
</script>

<Part
  of={controller.input}
  tag="input"
  {...rest}
  {...value === undefined ? {} : { value }}
  oninput={typed}
/>
