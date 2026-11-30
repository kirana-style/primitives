<script lang="ts">
  import { createButton } from "@kirana-ui/core/button"

  import Part from "../Part.svelte"
  import { controller } from "../runtime.svelte.ts"
  import type { ButtonProps } from "./types.ts"

  // A `<button>`, or with `child` and `nativeButton={false}` another element that acts as one.
  // A link that navigates stays a link.
  let { disabled, focusableWhenDisabled, nativeButton, ...rest }: ButtonProps = $props()
  const made = controller(createButton, () => ({
    disabled: disabled ?? undefined,
    focusableWhenDisabled,
    nativeButton,
  }))
</script>

<Part of={made.root} tag="button" {...rest} />
