import type { FieldState } from "./field.ts"
import { details, handleOf, holdHandle, sameProps } from "./part.ts"
import type { ChangeNotice, Handle, Part } from "./part.ts"
import type { FormSubmitReason } from "./reasons.ts"
import { batch, computed, signal } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"

/** When a field checks its value. Once it is found invalid, it checks on every change. */
export type ValidationMode = "onSubmit" | "onBlur" | "onChange"

/** A form's errors as a server sends them: each field's name with its message, or messages. */
export type FormErrors = Record<string, string | readonly string[]>
/**
 * A form's values by field name, as `FormData` holds them: a list where a name is there more
 * than once.
 */
export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>

export interface FormProps {
  /** Errors from outside the page (a server's), by field name. A field shows its own until its value changes. */
  errors?: FormErrors | undefined
  /** A field's value changed while it showed an error from `errors`: what is left of them. */
  onClearErrors?: ((errors: FormErrors) => void) | undefined
  /**
   * Every field is valid. Given this, the page is not left: the values come as an object.
   * Without it, the form submits as a form does.
   */
  onFormSubmit?: ((values: FormValues, details: ChangeNotice<FormSubmitReason>) => void) | undefined
  /** When the form's fields check their values, unless a field says otherwise. Default `"onSubmit"`. */
  validationMode?: ValidationMode | undefined
  /**
   * Where the form puts its handle for a caller outside its fields (`FormActions`): `current`
   * holds it while the form is in the page, and is `null` once it is gone. React's `useRef`, or
   * a plain `{ current: null }` on every other framework.
   */
  actionsRef?: { current: FormActions | null } | undefined
}

/** What a form is now, its disabled fields left out, as its handle's `state()` says it. */
export interface FormState {
  /**
   * Whether every field is right: `false` once one is wrong, `true` once all have been checked
   * and none is, `null` until then.
   */
  readonly valid: boolean | null
  /** What is wrong, by the field's name. A field that is right is left out, as is one with no name. */
  readonly errors: Readonly<Record<string, readonly string[]>>
  /** Whether a field's control has had focus and lost it. */
  readonly touched: boolean
  /** Whether a field's value is not the one it began with: there is something to save. */
  readonly dirty: boolean
}

/** What a caller does to a form from outside its fields, and how it reads and follows it. */
export interface FormActions extends Handle<FormState> {
  /**
   * Checks every field now, or only those of this `name`, and shows what is wrong. Gives whether
   * they are right, or a promise of it while a field's own `validate` is yet to answer. Unlike a
   * submit, it sends nothing and moves focus nowhere.
   */
  validate(name?: string): boolean | Promise<boolean>
}

/** What a field gives the form it is in. */
export interface FormField {
  readonly element: HTMLElement
  focus(): void
  /** Checks the value now, and says whether it is valid. */
  validate(): boolean | Promise<boolean>
  /** Its name in the form, if it has one. */
  name(): string | undefined
  /** What it is now. */
  readonly state: ReadonlySignal<FieldState>
}

export interface Form {
  readonly validationMode: ReadonlySignal<ValidationMode>
  /** The errors from outside for a field's name, until its value changes. */
  errorsFor(name: () => string | undefined): ReadonlySignal<readonly string[]>
  /** A field's value changed: its errors from outside are over. */
  clear(name: string): void
  register(field: FormField): () => void
  mount(): () => void
  readonly root: Part
}

const NOTHING = () => {}
const NONE: readonly string[] = []

function values(form: HTMLFormElement): FormValues {
  const out: FormValues = {}
  for (const [name, value] of new FormData(form)) {
    const held = out[name]
    if (held === undefined) out[name] = value
    else if (Array.isArray(held)) held.push(value)
    else out[name] = [held, value]
  }
  return out
}

/**
 * A form whose fields say what is wrong themselves: the browser's own bubbles are off
 * (`novalidate`), a submit checks every field and stops at the first that is invalid, with focus
 * on it.
 */
export function createForm(props: ReadonlySignal<FormProps>): Form {
  const fields = signal<readonly FormField[]>([])
  // The names whose errors a change of value dismissed, for the `errors` they were dismissed from.
  const cleared = signal<{ of: FormErrors | undefined; names: readonly string[] }>({
    of: undefined,
    names: [],
  })

  const wrong = computed<FormState["errors"]>(
    () => {
      const found: Record<string, readonly string[]> = {}
      for (const each of fields.get()) {
        const name = each.name()
        const { disabled, errors } = each.state.get()
        if (name && !disabled && errors.length > 0) found[name] = errors
      }
      return found
    },
    (a, b) => sameProps(a, b)
  )
  const state = computed<FormState>(
    () => {
      const all = fields
        .get()
        .map((each) => each.state.get())
        .filter((each) => !each.disabled)
      return {
        valid: all.some((each) => each.valid === false)
          ? false
          : all.length > 0 && all.every((each) => each.valid)
            ? true
            : null,
        errors: wrong.get(),
        touched: all.some((each) => each.touched),
        dirty: all.some((each) => each.dirty),
      }
    },
    (a, b) => sameProps({ ...a }, { ...b })
  )

  /** Checks each field now: whether each is right, or a promise of it while one is to answer. */
  function check(list: readonly FormField[]): boolean[] | Promise<boolean[]> {
    // Told once, of all of them, to who follows the form.
    const results = batch(() => list.map((each) => each.validate()))
    return results.some((each) => typeof each !== "boolean")
      ? Promise.all(results.map((each) => Promise.resolve(each)))
      : (results as boolean[])
  }

  const actions: FormActions = {
    validate(name) {
      const all = fields.peek()
      const found = check(name === undefined ? all : all.filter((each) => each.name() === name))
      return Array.isArray(found)
        ? found.every(Boolean)
        : found.then((settled) => settled.every(Boolean))
    },
    ...handleOf(state),
  }

  function firstInvalid(results: boolean[], list: readonly FormField[]) {
    list
      .filter((_each, index) => !results[index])
      .sort((a, b) =>
        a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      )[0]
      ?.focus()
  }

  function send(form: HTMLFormElement, event: Event) {
    const { onFormSubmit } = props.peek()
    if (onFormSubmit) onFormSubmit(values(form), details("submit", event))
    // A check that had to wait stopped the event: the form goes now, as it would have.
    else if (event.defaultPrevented) form.submit()
  }

  return {
    validationMode: computed(() => props.get().validationMode ?? "onSubmit"),
    errorsFor(name) {
      return computed(
        () => {
          const key = name()
          const errors = props.get().errors
          const dismissed = cleared.get()
          if (!key || !errors || (dismissed.of === errors && dismissed.names.includes(key)))
            return NONE
          const given = errors[key]
          if (given === undefined) return NONE
          return typeof given === "string" ? [given] : given
        },
        (a, b) => a.length === b.length && a.every((each, index) => each === b[index])
      )
    },
    clear(name) {
      const errors = props.peek().errors
      if (!errors || !(name in errors)) return
      const dismissed = cleared.peek()
      const names = dismissed.of === errors ? dismissed.names : []
      if (names.includes(name)) return
      cleared.set({ of: errors, names: [...names, name] })
      const left: FormErrors = {}
      for (const key in errors) if (key !== name && !names.includes(key)) left[key] = errors[key]!
      props.peek().onClearErrors?.(left)
    },
    register(field) {
      fields.set([...fields.peek(), field])
      return () => fields.set(fields.peek().filter((each) => each !== field))
    },
    mount: () => holdHandle(() => props.get().actionsRef, actions),
    root: {
      props: computed(() => ({
        // The fields say what is wrong: the browser's bubbles would say it twice.
        novalidate: "",
        onSubmit(event: Event) {
          const form = event.currentTarget as HTMLFormElement
          const list = fields.peek()
          const results = check(list)
          if (!Array.isArray(results)) {
            event.preventDefault()
            void results.then((settled) => {
              if (settled.every(Boolean)) send(form, event)
              else firstInvalid(settled, list)
            })
            return
          }
          if (!results.every(Boolean)) {
            event.preventDefault()
            firstInvalid(results, list)
            return
          }
          if (props.peek().onFormSubmit) event.preventDefault()
          send(form, event)
        },
      })),
      attach: () => NOTHING,
    },
  }
}
