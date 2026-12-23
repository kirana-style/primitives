import { within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type { CheckboxCheckedChangeReason } from "@kirana-ui/core/reasons"
import { createCheckbox } from "@kirana-ui/core/checkbox"
import type { Checkbox as Controller } from "@kirana-ui/core/checkbox"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { Show, createContext, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { CheckboxGroupContext } from "./checkbox-group-context.ts"
import { FieldContext } from "./field-context.ts"
import { Part, controller, fromSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["checkbox"]

const Context = createContext<Controller | null>(null)

function useCheckbox(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Checkbox part must be inside <Checkbox.Root>")
  return made
}

export type RootProps = PartComponentProps<
  "span",
  StateOf<Parts["root"]>,
  {
    checked?: boolean | undefined
    defaultChecked?: boolean | undefined
    onCheckedChange?:
      | ((checked: boolean, details: ChangeDetails<CheckboxCheckedChangeReason>) => void)
      | undefined
    indeterminate?: boolean | undefined
    parent?: boolean | undefined
    disabled?: boolean | undefined
    readOnly?: boolean | undefined
    required?: boolean | undefined
    name?: string | undefined
    form?: string | undefined
    value?: string | undefined
    id?: string | undefined
  }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, [
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "indeterminate",
    "parent",
    "disabled",
    "readOnly",
    "required",
    "name",
    "form",
    "value",
    "id",
    "children",
  ])
  const generated = createUniqueId()
  const field = useContext(FieldContext) ?? undefined
  const group = useContext(CheckboxGroupContext) ?? undefined
  const made = controller(within(createCheckbox, { field, group }), () => ({
    id: local.id ?? generated,
    checked: local.checked,
    defaultChecked: local.defaultChecked,
    indeterminate: local.indeterminate,
    parent: local.parent,
    disabled: local.disabled,
    readOnly: local.readOnly,
    required: local.required,
    name: local.name,
    form: local.form,
    value: local.value,
    onCheckedChange: (checked: boolean, details: ChangeDetails<CheckboxCheckedChangeReason>) =>
      local.onCheckedChange?.(checked, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="span" {...rest}>
        {local.children}
        <Part of={made.input} tag="input" />
      </Part>
    </Context>
  )
}

/**
 * A dash while mixed and a tick while checked, from the part's state: `<Checkbox.Indicator
 * render={(props, state) => <span {...props()}>{state().indeterminate ? "–" : "✓"}</span>} />`.
 */
export type IndicatorProps = PartComponentProps<
  "span",
  StateOf<Parts["indicator"]>,
  { keepMounted?: boolean | undefined }
>

/** `keepMounted` keeps the mark in the page while the box is unchecked. */
function Indicator(props: IndicatorProps): JSX.Element {
  const [local, rest] = split(props, ["keepMounted"])
  const made = useCheckbox()
  const mounted = fromSignal(made.indicatorMounted)
  return (
    <Show when={mounted() || local.keepMounted}>
      <Part of={made.indicator} tag="span" {...rest} />
    </Show>
  )
}

export const Checkbox = { Root, Indicator }
