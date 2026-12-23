import { defined, within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createSegmentedControl } from "@kirana-ui/core/segmented-control"
import type {
  SegmentedControl as Controller,
  SegmentedControlProps,
} from "@kirana-ui/core/segmented-control"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useMemo } from "react"
import type { ReactElement } from "react"

import { DirectionContext } from "./direction-context.ts"
import { FieldContext } from "./field-context.ts"
import { PartElement, parts, useController, useOptions, usePart } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["segmentedControl"]

const Context = createContext<Controller | null>(null)

function useSegmentedControl(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) {
    throw new Error(`<SegmentedControl.${part}> must be inside <SegmentedControl.Root>`)
  }
  return controller
}

/** `Value` is what tells an item from the others: the type of `value`. */
export type RootProps<Value = unknown> = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  Omit<SegmentedControlProps<Value>, "id"> & { id?: string | undefined }
>

function Root<Value = unknown>({
  value,
  defaultValue,
  onValueChange,
  disabled,
  readOnly,
  required,
  name,
  form,
  orientation,
  loopFocus,
  id,
  ...rest
}: RootProps<Value>): ReactElement {
  const field = useContext(FieldContext) ?? undefined
  const direction = useContext(DirectionContext) ?? undefined
  const create = within(createSegmentedControl<Value>, { field, direction })
  const controller: Controller = useController(create, {
    value,
    defaultValue,
    onValueChange,
    disabled,
    readOnly,
    required,
    name,
    form,
    orientation,
    loopFocus,
    id,
  })
  return (
    <Context.Provider value={controller}>
      <PartElement of={controller.root} tag="div" {...rest} />
    </Context.Provider>
  )
}

export type ItemProps = PartComponentProps<
  "span",
  StateOf<Parts["item"]>,
  {
    /** What the control's value is while this item is the chosen one. */
    value: unknown
    /** Disables this item: it cannot be chosen, and the arrows pass it. */
    disabled?: boolean | undefined
    /** The id of the item's native radio, unique in the page: a `<label htmlFor>` names it. */
    id?: string | undefined
  }
>

function Item({ value, disabled, id, ...rest }: ItemProps): ReactElement {
  const controller = useSegmentedControl("Item")
  const options = useOptions({ disabled, id })
  const made = useMemo(() => {
    const read = () => defined(options.get())
    return { item: controller.item(value, read), input: controller.itemInput(value, read) }
  }, [controller, value, options])
  return usePart(made.item, "span", rest, undefined, (content) => (
    // Its native input is the element's last child, whatever element the caller asked for.
    <>
      {content}
      <PartElement of={made.input} tag="input" />
    </>
  ))
}

export type IndicatorProps = PartComponentProps<"span", StateOf<Parts["indicator"]>>

const Indicator = (props: IndicatorProps): ReactElement =>
  usePart(useSegmentedControl("Indicator").indicator, "span", props)

export const SegmentedControl = /* @__PURE__ */ parts("SegmentedControl", {
  Root,
  Item,
  Indicator,
})
