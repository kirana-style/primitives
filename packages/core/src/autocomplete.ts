import { createCombobox } from "./combobox.ts"
import type { Combobox, ComboboxActions, ComboboxProps } from "./combobox.ts"
import type { Field } from "./field.ts"
import { handleOf, holdHandle } from "./part.ts"
import type { ChangeDetails, Handle } from "./part.ts"
import type {
  AutocompleteHighlightedValueChangeReason,
  AutocompleteOpenChangeReason,
  AutocompleteValueChangeReason,
} from "./reasons.ts"
import { computed } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import type { ListCollection } from "./services/list.ts"

export interface AutocompleteProps {
  id: string
  /** What the input says: the text is the value. */
  value?: string | undefined
  /** The text it starts with, when the caller does not hold `value`. Read once. */
  defaultValue?: string | undefined
  /**
   * Heard as the text is about to change, typed or chosen: `details.cancel()` keeps it as it was.
   */
  onValueChange?:
    | ((value: string, details: ChangeDetails<AutocompleteValueChangeReason>) => void)
    | undefined
  /** Whether the list is open, when the caller holds it. */
  open?: boolean | undefined
  /** Whether the list starts open, when the caller does not hold `open`. Read once. */
  defaultOpen?: boolean | undefined
  /** Heard as the list is about to open or close: `details.cancel()` keeps it as it was. */
  onOpenChange?:
    | ((open: boolean, details: ChangeDetails<AutocompleteOpenChangeReason>) => void)
    | undefined
  /**
   * Where the autocomplete puts its handle for a caller outside its parts
   * (`AutocompleteActions`): `current` holds it while the autocomplete is in the page, and is
   * `null` once it is gone. React's `useRef`, or a plain `{ current: null }` on every other
   * framework.
   */
  actionsRef?: { current: AutocompleteActions | null } | undefined
  /**
   * `"list"` (the default): the suggestions are filtered by what is typed. `"both"`: they are
   * filtered, and the rest of the first one that begins with what is typed is written after it
   * in the input, selected, so typing on replaces it and Enter or Tab keeps it; the arrows write
   * the suggestion they are on into the input. `"inline"`: written so, and not filtered.
   * `"none"`: neither; the suggestions are as the caller draws them. A completion is not written
   * into a word an input method is composing, nor after a deletion.
   */
  mode?: "list" | "both" | "inline" | "none" | undefined
  /** Whether a suggestion is shown for what was typed; `null` shows every one. */
  filter?: ((label: string, query: string) => boolean) | null | undefined
  /** Whether a press on the input opens the list. Default: it opens when something is typed. */
  openOnInputClick?: boolean | undefined
  /** Disabled: it cannot be changed. */
  disabled?: boolean | undefined
  /**
   * Its text can be read and not changed: nothing typed is taken, no suggestion pressed is
   * written in, and its clear button does nothing. The list still opens (by its button, the
   * arrows, or a press with `openOnInputClick`) and can be gone through. It keeps focus, and
   * its text is still submitted.
   */
  readOnly?: boolean | undefined
  /**
   * The suggestions as data, for a `Collection` to draw: a list of them with their labels,
   * groups of them (`{ value, items }`, `value` the group's name), or the labels by value. The
   * autocomplete filters them by what is typed (not with `mode: "none"`), and the `Collection`
   * draws what is left.
   */
  items?: ComboboxProps<string>["items"]
  /** Needed: in a `Field`, leaving it empty is then invalid. */
  required?: boolean | undefined
  /** The input's name in the form around it. */
  name?: string | undefined
  /** The id of the form the control belongs to, when it is not inside it. */
  form?: string | undefined
  /**
   * Every row, when only some are in the page (a virtualizer draws the ones in view): each item
   * is then given its `index`. The caller filters (the collection is what is left) and draws the
   * rows in view. Leave out `items`: they are for a `Collection`, which draws every suggestion
   * left, not the ones in view.
   */
  virtualized?: ListCollection | undefined
  /**
   * The first suggestion for what was typed is highlighted as one types, so Enter takes it.
   * Off by default: no suggestion is highlighted for having been typed at, and Enter is the
   * form's, with the text as typed, until an arrow or the pointer has gone to one.
   */
  autoHighlight?: boolean | undefined
  /**
   * The highlighted suggestion's value: the one Enter takes, what a page previews as the reader
   * goes through the list. `null`: none is. Given, it is the caller's, shown while the list is
   * open: the keys, the pointer and what is typed only ask for a change, which the caller is
   * told of and writes back.
   */
  highlightedValue?: string | null | undefined
  /**
   * The suggestion the list is on the first time it opens with nothing typed, when the caller
   * does not hold `highlightedValue`; `null` for none. Read once.
   */
  defaultHighlightedValue?: string | null | undefined
  /**
   * Heard as the highlight moves: an arrow (`details.reason` `"list-navigation"`), the pointer
   * (`"item-hover"`), what is typed, which puts it on the first suggestion still shown with
   * `autoHighlight` (`"input-change"`), or anything else, such as the list closing or the
   * highlighted suggestion leaving the page (`"none"`). Told `null` when none is highlighted, as
   * when the list closes. `details.cancel()` keeps a move of the keys or the pointer from
   * happening.
   */
  onHighlightedValueChange?:
    | ((
        value: string | null,
        details: ChangeDetails<AutocompleteHighlightedValueChangeReason>
      ) => void)
    | undefined
}

/** What an autocomplete is now, as its handle's `state()` says it. */
export interface AutocompleteState {
  /** Whether its list is open. */
  readonly open: boolean
  /** What its input says: the text is the value. */
  readonly value: string
}

/**
 * What a caller does to an autocomplete from outside its parts, and how it reads and follows it.
 * Each change is told to `onOpenChange` with `details.reason` `"imperative-action"`, and may be
 * refused there.
 */
export interface AutocompleteActions extends Handle<AutocompleteState> {
  /** Opens its list, with focus in the input. Not when it is disabled. */
  open(): void
  /** Closes its list, with the text as typed. */
  close(): void
}

/** An autocomplete's parts are a combobox's: its input, its list, its items. */
export type Autocomplete = Combobox

/**
 * A text input with suggestions under it. The text is the value: an item chosen is written
 * into the input, nothing stays chosen, and what was typed is kept when the list closes.
 * Until an arrow goes to a suggestion, Enter is the form's, with the text as typed; with
 * `autoHighlight` the first suggestion is highlighted as one types, and Enter takes it.
 */
export function createAutocomplete(
  props: ReadonlySignal<AutocompleteProps>,
  around: { field?: Field | undefined } = {}
): Autocomplete {
  const { field } = around
  // The combobox's own handle, which the autocomplete's moves it by.
  const moved: { current: ComboboxActions | null } = { current: null }
  const given = computed<ComboboxProps>(() => {
    const own = props.get()
    return {
      id: own.id,
      // Nothing is ever chosen: the text is all there is.
      value: null,
      inputValue: own.value,
      defaultInputValue: own.defaultValue,
      // A free combobox never writes its input from a value, and an autocomplete is never shown
      // as a sheet: what the combobox tells it is among an autocomplete's own reasons.
      onInputValueChange: (text, by) =>
        props.peek().onValueChange?.(text, by as ChangeDetails<AutocompleteValueChangeReason>),
      open: own.open,
      defaultOpen: own.defaultOpen,
      onOpenChange: (open, by) =>
        props.peek().onOpenChange?.(open, by as ChangeDetails<AutocompleteOpenChangeReason>),
      actionsRef: moved,
      // Only a mode that filters filters: the others show the suggestions as they are drawn.
      filter: own.mode === "none" || own.mode === "inline" ? null : own.filter,
      disabled: own.disabled,
      readOnly: own.readOnly,
      items: own.items,
      required: own.required,
      form: own.form,
      virtualized: own.virtualized,
      autoHighlight: own.autoHighlight,
      highlightedValue: own.highlightedValue,
      defaultHighlightedValue: own.defaultHighlightedValue,
      onHighlightedValueChange: (value, by) =>
        props.peek().onHighlightedValueChange?.(value as string | null, by),
    }
  })
  const combobox = createCombobox(given, {
    field,
    free: () => Boolean(props.peek().openOnInputClick),
    completion: () => {
      const mode = props.get().mode
      return mode === "both" || mode === "inline" ? mode : "list"
    },
  })
  const state = computed<AutocompleteState>(
    () => ({ open: combobox.open.get(), value: combobox.inputValue.get() }),
    (a, b) => a.open === b.open && a.value === b.value
  )
  const actions: AutocompleteActions = {
    open: () => moved.current?.open(),
    close: () => moved.current?.close(),
    ...handleOf(state),
  }
  return {
    ...combobox,
    mount() {
      const stops = [combobox.mount(), holdHandle(() => props.get().actionsRef, actions)]
      return () => {
        for (const stop of stops.reverse()) stop()
      }
    },
    input: {
      // The input is the form's own control: it carries the name itself.
      props: computed(() => ({
        ...combobox.input.props.get(),
        name: props.get().name ?? field?.name.get(),
        required: props.get().required ? "" : undefined,
      })),
      attach: (element) => combobox.input.attach(element),
    },
  }
}
