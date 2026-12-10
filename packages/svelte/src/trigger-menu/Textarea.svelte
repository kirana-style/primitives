<script lang="ts">
  import { partProps } from "../runtime.svelte.ts"
  import { useTriggerMenu } from "./context.ts"
  import type { TextareaProps } from "./types.ts"

  // The field on a `<textarea>`. It takes what a `<textarea>` takes, and `bind:value`: what the
  // menu writes in it is typed through the field's own editing, so the value follows.
  let { value = $bindable(), oninput, child, ...rest }: TextareaProps = $props()
  const controller = useTriggerMenu()
  const typed = (event: Event) => {
    value = (event.currentTarget as HTMLTextAreaElement).value
    ;(oninput as ((event: Event) => void) | undefined)?.(event)
  }
  // Its own element, not the shared one: a text area's content is its text, and what a
  // framework leaves between an element's tags would be read as that.
  const merged = partProps(
    () => controller.textarea,
    () => ({ ...rest, ...(value === undefined ? {} : { value }), oninput: typed }),
    () => (child ? undefined : "textarea")
  )
</script>

{#if child}
  {@render child({ props: merged.current, state: merged.state })}
{:else}
  <textarea {...merged.current}></textarea>
{/if}
