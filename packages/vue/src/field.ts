import type { ReadonlySignal } from "@kirana-ui/core"
import { createField } from "@kirana-ui/core/field"
import type { FieldActions, FieldProps, FieldValidity, ValidityKey } from "@kirana-ui/core/field"
import { defineComponent, h, onBeforeUnmount, onMounted, useId } from "vue"
import type { PropType } from "vue"

import { provideField, useField } from "./field-context.ts"
import { useFieldset } from "./fieldset.ts"
import { useForm } from "./form.ts"
import { written } from "./element.ts"
import { controller, fromSignal, optional, partComponent, toSignal } from "./runtime.ts"
import type { PartComponent, PartComponentProps, PlainComponent, StatesOf } from "./runtime.ts"

type State = StatesOf<"field">

const scope = { provide: provideField, use: useField }

const RootElement = partComponent("FieldRootElement", "div", () => scope.use().root)

export type RootProps = Omit<FieldProps, "id"> & {
  /**
   * What the ids of its parts are made from, not the root's own: the label is `<id>-label`, the
   * control `<id>-control`, the description `<id>-description`, the errors `<id>-error…`. A control
   * given an id of its own keeps it.
   */
  id?: string | undefined
} & PartComponentProps

const Root = defineComponent({
  name: "FieldRoot",
  inheritAttrs: false,
  props: {
    name: String,
    disabled: Boolean,
    invalid: Boolean,
    validate: Function as PropType<FieldProps["validate"]>,
    validationMode: String as PropType<FieldProps["validationMode"]>,
    validationDebounceTime: Number,
    actionsRef: {
      type: Object as PropType<{ current: FieldActions | null }>,
      default: undefined as unknown,
    },
    id: String,
  },
  setup(props, { attrs, slots }) {
    const generated = useId()
    const around = { form: useForm(), fieldset: useFieldset() }
    scope.provide(
      controller(
        (source: ReadonlySignal<FieldProps>) => createField(source, around),
        () => ({
          ...props,
          actionsRef: props.actionsRef as FieldProps["actionsRef"],
          id: props.id ?? generated,
        })
      )
    )
    return () => h(RootElement, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["root"], RootProps>

export interface ErrorProps extends PartComponentProps {
  /** One of the browser's findings (`"valueMissing"`) to show for only that; `true` to show always. */
  match?: ValidityKey | boolean | undefined
}

/**
 * What is wrong, or its slot in its place. In the page while it applies. `match` is one of the
 * browser's findings (`"valueMissing"`) to show for only that, or `true` to show always.
 */
const FieldError = defineComponent({
  name: "FieldError",
  inheritAttrs: false,
  props: { match: optional([String, Boolean] as PropType<ValidityKey | boolean>) },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ match: props.match }))
    const error = scope.use().error(() => options.get().match)
    let stop: (() => void) | undefined
    onMounted(() => {
      stop = error.mount()
    })
    onBeforeUnmount(() => stop?.())
    const mounted = fromSignal(error.mounted)
    const text = fromSignal(error.text)
    // With `as-child` the caller's element holds the text, unless it writes its own.
    const Element = partComponent(
      "FieldErrorElement",
      "div",
      () => error.part,
      written(() => text.value)
    )
    return () =>
      mounted.value
        ? h(Element, attrs, { default: (given: object) => slots.default?.(given) ?? text.value })
        : null
  },
}) as unknown as PartComponent<"div", State["error"], ErrorProps>

export type ValidityProps = Record<never, never>

/** Draws nothing itself: its slot is given the field's validity (`v-slot="{ validity }"`). */
const Validity = defineComponent({
  name: "FieldValidity",
  setup(_props, { slots }) {
    const validity = fromSignal(scope.use().validity)
    return () => slots.default?.({ validity: validity.value })
  },
}) as unknown as PlainComponent<ValidityProps, {}, { validity: FieldValidity }>

export type LabelProps = PartComponentProps
export type ControlProps = PartComponentProps
export type DescriptionProps = PartComponentProps
export const Field = {
  Root,
  Label: partComponent<"label", State["label"]>("FieldLabel", "label", () => scope.use().label),
  /** An `<input>`; `as="textarea"` or `as="select"` for another. */
  Control: partComponent<"input", State["control"]>(
    "FieldControl",
    "input",
    () => scope.use().control
  ),
  Description: partComponent<"p", State["description"]>(
    "FieldDescription",
    "p",
    () => scope.use().description
  ),
  Error: FieldError,
  Validity,
}
