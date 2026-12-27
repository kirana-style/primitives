<script lang="ts">
  import type { ChangeNotice } from "@kirana-ui/core"
  import type { FormSubmitReason } from "@kirana-ui/core/reasons"
  import { createForm } from "@kirana-ui/core/form"
  import type { FormErrors, FormValues } from "@kirana-ui/core/form"

  import Part from "../Part.svelte"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { FormProps } from "./types.ts"

  // A `<form>` whose fields say what is wrong; `onFormSubmit` takes the values once all are valid.
  let { errors, onClearErrors, onFormSubmit, validationMode, actionsRef, ...rest }: FormProps =
    $props()

  const made = provide(
    controller(createForm, () => ({
      errors,
      validationMode,
      actionsRef,
      // Only when the caller takes the values: without it the form submits as a form does.
      onFormSubmit: onFormSubmit
        ? (values: FormValues, details: ChangeNotice<FormSubmitReason>) =>
            onFormSubmit?.(values, details)
        : undefined,
      onClearErrors: (left: FormErrors) => onClearErrors?.(left),
    }))
  )
</script>

<Part of={made.root} tag="form" {...rest} />
