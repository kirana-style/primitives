import type { DirectionAround } from "./direction.ts"
import { bindable } from "./bindable.ts"
import type { Field, FieldMembership } from "./field.ts"
import { defaultId, details, flag } from "./part.ts"
import type { ChangeDetails, Part } from "./part.ts"
import type { RadioGroupValueChangeReason } from "./reasons.ts"
import { computed, effect, keyed, signal } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import { createFormControl } from "./services/form-control.ts"
import { labelledBy } from "./services/labels.ts"
import { createPresence } from "./services/presence.ts"
import { createRoving } from "./services/roving.ts"

export interface RadioGroupProps<Value = unknown> {
  id: string
  /** The chosen value; `null` is "none". */
  value?: Value | null | undefined
  /** The value it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: Value | null | undefined
  /** `null` only when a form's reset takes the group back to "none". */
  onValueChange?:
    | ((value: Value | null, details: ChangeDetails<RadioGroupValueChangeReason>) => void)
    | undefined
  /** Disables every item of the group. */
  disabled?: boolean | undefined
  /** Shown as it is, focusable, not changeable. */
  readOnly?: boolean | undefined
  /** Needed: in a `Field`, choosing none is then invalid. */
  required?: boolean | undefined
  /** With a name, the chosen value is submitted with the form around the group. */
  name?: string | undefined
  /** The id of the form the control belongs to, when it is not inside it. */
  form?: string | undefined
}

export interface RadioItemOptions {
  /** Disables this item: it cannot be chosen. */
  disabled?: boolean | undefined
  /** The id of the item's native radio, unique in the page: a `<label for>` names it. */
  id?: string | undefined
}

/** An item's mark: in the page while the item is the chosen one, and through its exit. */
export interface RadioIndicator {
  readonly mounted: ReadonlySignal<boolean>
  readonly part: Part
  mount(): () => void
}

export interface RadioGroup<Value = unknown> {
  readonly value: ReadonlySignal<Value | null>
  setValue(value: Value, details: ChangeDetails): void
  mount(): () => void
  readonly root: Part
  item(value: Value, options?: () => RadioItemOptions): Part
  /** The native radio inside an item, hidden: it is what a form and a label know. */
  itemInput(value: Value, options?: () => RadioItemOptions): Part
  indicator(value: Value): RadioIndicator
}

const NOTHING = () => {}
const NONE = Symbol("none")

/**
 * Choices of which one is chosen at most: one stop for Tab, and the arrows choose as they move, as
 * native radios do. Each item holds a native radio, hidden, which a form submits and a label
 * reaches. In a field (`around.field`) it says the field's state, and takes the field's name when
 * it has none of its own.
 */
export function createRadioGroup<Value = unknown>(
  props: ReadonlySignal<RadioGroupProps<Value>>,
  around: {
    field?: Field | undefined
    /**
     * Whether the arrows go round from the last item to the first, asked at each key: a
     * component made on the group (a segmented control) says. Native radios do.
     */
    loop?: (() => boolean) | undefined
  } & DirectionAround = {}
): RadioGroup<Value> {
  const { field } = around
  let member: FieldMembership | undefined
  const value = bindable<Value | null, RadioGroupValueChangeReason>({
    value: () => props.get().value,
    defaultValue: props.peek().defaultValue ?? null,
    onChange: (next, by) => props.peek().onValueChange?.(next, by),
  })
  const isChecked = keyed(value as ReadonlySignal<Value | null>)
  // The item focus was last on. Until there is one, and while nothing is chosen, every item can
  // take focus, so Tab enters at the first and Shift+Tab at the last, as native radios do.
  const focused = signal<Value | typeof NONE>(NONE)
  const readOnly = computed(() => Boolean(props.get().readOnly))

  const roving = createRoving()
  const values = new WeakMap<Element, Value>()
  const inputs = new Map<Value, HTMLInputElement>()
  // The press on an item that is pressing its input now.
  let pressing: Event | undefined
  // The labels of an item's hidden radio, which name the item: a label reaches the input, and
  // focus lands on the item.
  const names = new Map<Value, Signal<string | undefined>>()
  const nameOf = (item: Value) => {
    let made = names.get(item)
    if (!made) names.set(item, (made = signal<string | undefined>(undefined)))
    return made
  }
  const radios = new Map<Value, Element>()
  // Asked as each of the two comes into the page: which is first is its framework's business.
  const name = (item: Value) => {
    const input = inputs.get(item)
    const radio = radios.get(item)
    if (input && radio) nameOf(item).set(labelledBy(input, radio, nameOf(item).peek()))
  }
  // What a form's reset goes back to: the value the group began with.
  const initial = value.peek()
  const inForm = createFormControl(
    (event) => {
      const by = details("form-reset", event)
      value.set(initial, by)
      // What was asked for, not what is read back: a caller who holds the value gives it back
      // in their framework's time.
      const next = by.canceled ? value.peek() : initial
      // The browser resets the inputs next, to what their attributes say.
      for (const [each, input] of inputs) input.defaultChecked = Object.is(next, each)
      member?.reset(next === null ? "" : String(next))
    },
    // A caller who holds the value and did not take the reset keeps the inputs with it.
    () => {
      for (const [each, input] of inputs) input.checked = Object.is(value.peek(), each)
    }
  )
  const disabled = computed(
    () => Boolean(props.get().disabled) || Boolean(field?.disabled.get()) || inForm.disabled.get()
  )

  function setValue(next: Value, by: ChangeDetails<RadioGroupValueChangeReason>) {
    if (disabled.peek() || readOnly.peek()) return
    value.set(next, by)
    if (!by.canceled) member?.changed(String(next))
  }

  function press(item: Value, off: boolean, event: Event) {
    if (off || disabled.peek() || readOnly.peek()) return
    const input = inputs.get(item)
    // Through the native input when it is in the page, so its `change` is the one path. The
    // change is told as made by this press: the input's own event says nothing of a pointer.
    if (input) {
      pressing = event
      try {
        input.click()
      } finally {
        pressing = undefined
      }
    } else setValue(item, details("press", event))
  }

  const state = () => ({
    ...field?.state(),
    "data-disabled": flag(disabled.get()),
    "data-readonly": flag(readOnly.get()),
    "data-required": flag(props.get().required),
  })

  return {
    value,
    setValue,
    mount: () => NOTHING,
    root: {
      props: computed(() => ({
        role: "radiogroup",
        // In a field, the id its label is `for`.
        ...defaultId(field?.controlId),
        "aria-disabled": disabled.get() ? "true" : undefined,
        "aria-readonly": readOnly.get() ? "true" : undefined,
        "aria-required": props.get().required ? "true" : undefined,
        ...field?.aria(),
        ...state(),
        onKeyDown(event: KeyboardEvent) {
          const next = roving.move(event, {
            orientation: "both",
            loop: around.loop?.() ?? true,
            direction: around.direction,
          })
          // Arrows choose as they move, as native radios do.
          if (next) press(values.get(next)!, false, event)
        },
        onFocus: () => member?.focused(true),
        onBlur(event: FocusEvent) {
          // From one item to another, focus has not left the group.
          const to = event.relatedTarget as Node | null
          if (!(event.currentTarget as HTMLElement).contains(to)) member?.focused(false)
        },
      })),
      attach(element) {
        const chosen = value.peek()
        member = field?.join({
          element,
          focus() {
            const items = roving.enabled()
            ;(items.find((each) => each.tabIndex === 0) ?? items[0])?.focus()
          },
          kind: "radio",
          required: () => Boolean(props.peek().required),
          value: chosen === null ? "" : String(chosen),
        })
        return () => {
          member?.leave()
          member = undefined
        }
      },
    },
    item(item, options = () => ({})) {
      const checked = isChecked.is(item)
      return {
        props: computed(() => {
          const off = Boolean(options().disabled) || disabled.get()
          const last = focused.get()
          const stop = checked.get() || (value.get() === null && (last === NONE || last === item))
          return {
            role: "radio",
            tabindex: !off && stop ? "0" : "-1",
            "aria-checked": String(checked.get()),
            "aria-disabled": off ? "true" : undefined,
            "aria-labelledby": nameOf(item).get(),
            "data-checked": flag(checked.get()),
            "data-unchecked": flag(!checked.get()),
            ...state(),
            "data-disabled": flag(off),
            onClick(event: Event) {
              if (event.target === inputs.get(item)) return
              event.preventDefault()
              press(item, off, event)
            },
            onKeyDown(event: KeyboardEvent) {
              if (event.key === " ") {
                event.preventDefault()
                press(item, off, event)
              } else if (event.key === "Enter") {
                event.preventDefault()
              }
            },
            onFocus() {
              name(item)
              focused.set(item)
            },
          }
        }),
        attach(element) {
          values.set(element, item)
          radios.set(item, element)
          name(item)
          const leave = roving.register(element)
          return () => {
            leave()
            if (radios.get(item) === element) radios.delete(item)
          }
        },
      }
    },
    itemInput(item, options = () => ({})) {
      const checked = isChecked.is(item)
      return {
        props: computed(() => ({
          type: "radio",
          id: options().id,
          name: props.get().name ?? field?.name.get(),
          form: props.get().form,
          value: String(item),
          checked: flag(checked.get()),
          disabled: flag(Boolean(options().disabled) || disabled.get()),
          hidden: "",
          tabindex: "-1",
          "aria-hidden": "true",
          onChange(event: Event) {
            const element = event.currentTarget as HTMLInputElement
            if (element.checked) setValue(item, details("press", pressing ?? event))
            // A caller who kept the value keeps the inputs with it.
            for (const [each, input] of inputs) input.checked = Object.is(value.peek(), each)
          },
        })),
        attach(element) {
          inputs.set(item, element as HTMLInputElement)
          name(item)
          const leave = inForm.attach(element)
          // The input's live state is the group's to keep, whatever draws the element.
          const follow = effect(() => {
            ;(element as HTMLInputElement).checked = checked.get()
          })
          return () => {
            follow()
            leave()
            if (inputs.get(item) === element) inputs.delete(item)
          }
        },
      }
    },
    indicator(item) {
      const checked = isChecked.is(item)
      const presence = createPresence(checked)
      return {
        mounted: presence.mounted,
        mount: () => presence.start(),
        part: {
          props: computed(() => {
            const status = presence.status.get()
            return {
              "data-checked": flag(checked.get()),
              "data-unchecked": flag(!checked.get()),
              ...state(),
              "data-starting-style": flag(status === "starting"),
              "data-ending-style": flag(status === "ending"),
            }
          }),
          attach: (element) => presence.attach(element),
        },
      }
    },
  }
}
