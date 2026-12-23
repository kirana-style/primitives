import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type { SegmentedControlValueChangeReason } from "@kirana-ui/core/reasons"
import { createSegmentedControl } from "@kirana-ui/core/segmented-control"
import type {
  SegmentedControl as Controller,
  SegmentedControlProps,
} from "@kirana-ui/core/segmented-control"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, untrack, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { Part, controller, toSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["segmentedControl"]

const Context = createContext<Controller | null>(null)

function useSegmentedControl(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A SegmentedControl part must be inside <SegmentedControl.Root>")
  return made
}

/** `Value` is what an item's `value` is: the root's `value` holds the chosen one, or `null`. */
export type RootProps<Value = unknown> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<SegmentedControlProps<Value>, "id"> & { id?: string | undefined }
>

function Root<Value = unknown>(props: RootProps<Value>): JSX.Element {
  const [local, rest] = split(props, [
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
    "readOnly",
    "required",
    "name",
    "form",
    "orientation",
    "loopFocus",
    "id",
  ])
  const generated = createUniqueId()
  const field = useContext(FieldContext) ?? undefined
  const made = controller(
    within(createSegmentedControl<Value>, {
      field,
      direction: useContext(DirectionContext) ?? undefined,
    }),
    () => ({
      id: local.id ?? generated,
      value: local.value,
      defaultValue: local.defaultValue,
      disabled: local.disabled,
      readOnly: local.readOnly,
      required: local.required,
      name: local.name,
      form: local.form,
      orientation: local.orientation,
      loopFocus: local.loopFocus,
      onValueChange: (
        value: Value | null,
        details: ChangeDetails<SegmentedControlValueChangeReason>
      ) => local.onValueChange?.(value, details),
    })
  )
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type ItemProps = PartComponentProps<
  "span",
  StateOf<Parts["item"]>,
  {
    value: unknown
    /** Disables this item: it cannot be chosen, and the arrows pass it. */
    disabled?: boolean | undefined
    /** The id of the item's native radio, unique in the page: a `<label for>` names it. */
    id?: string | undefined
  }
>

function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["value", "disabled", "id", "children"])
  // An item is its value for as long as it is in the page.
  const value = untrack(() => local.value)
  const options = toSignal(() => ({ disabled: local.disabled, id: local.id }))
  const read = () => defined(options.get())
  const control = useSegmentedControl()
  // Made once, here: a call written in a prop is read again each time the prop is.
  const item = control.item(value, read)
  const input = control.itemInput(value, read)
  return (
    <Part of={item} tag="span" {...rest}>
      {local.children}
      <Part of={input} tag="input" />
    </Part>
  )
}

export type IndicatorProps = PartComponentProps<"span", StateOf<Parts["indicator"]>>

const Indicator = (props: IndicatorProps) => (
  <Part of={useSegmentedControl().indicator} tag="span" {...props} />
)

export const SegmentedControl = { Root, Item, Indicator }
