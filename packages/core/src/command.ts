import { bindable } from "./bindable.ts"
import { details, flag } from "./part.ts"
import type { ChangeDetails, ChangeNotice, Part } from "./part.ts"
import type {
  CommandHighlightedValueChangeReason,
  CommandInputValueChangeReason,
  CommandItemSelectReason,
  CommandSelectReason,
} from "./reasons.ts"
import { batch, computed, effect, signal, untracked } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { byPlace } from "./services/list-places.ts"
import { createList, pointerMoved } from "./services/list.ts"
import type { ListCollection, ListRow } from "./services/list.ts"
import { stepTo } from "./services/roving.ts"
import { textOf } from "./services/typeahead.ts"

export interface CommandProps {
  id: string
  /** What the input says. */
  inputValue?: string | undefined
  /** The text the input starts with, when the caller does not hold `inputValue`. Read once. */
  defaultInputValue?: string | undefined
  /** Heard as the input's text is about to change: `details.cancel()` keeps it as it was. */
  onInputValueChange?:
    | ((value: string, details: ChangeDetails<CommandInputValueChangeReason>) => void)
    | undefined
  /**
   * An item was chosen: pressed, or Enter while it was highlighted. Told the item's `value`, or
   * when it was given none, its `label`, or its text. Heard after the item's own `onSelect`.
   */
  onSelect?: ((value: string, details: ChangeNotice<CommandSelectReason>) => void) | undefined
  /**
   * The highlighted item's value (its `label`, or its text, when it was given none): the one
   * Enter chooses. `null`: none is. Given, it is the caller's: the keys, the pointer and what
   * is typed only ask for a change, which the caller is told of and writes back.
   */
  highlightedValue?: string | null | undefined
  /**
   * The item highlighted from the start, in place of the first shown, when the caller does not
   * hold `highlightedValue`; `null` for none. Read once.
   */
  defaultHighlightedValue?: string | null | undefined
  /**
   * Heard as the highlight moves: an arrow (`details.reason` `"list-navigation"`), the pointer
   * (`"item-hover"`), focus coming to the input with nothing highlighted (`"input-focus"`), or
   * what is typed, which puts it on the first item still shown (`"input-change"`). Told `null`
   * when no item is highlighted. `details.cancel()` keeps a move of the keys or the pointer
   * from happening.
   */
  onHighlightedValueChange?:
    | ((value: string | null, details: ChangeDetails<CommandHighlightedValueChangeReason>) => void)
    | undefined
  /**
   * Whether an item is shown for what was typed. Default: its label or one of its keywords
   * holds the text, without regard to case. `null`: every item is shown, and the caller draws
   * the ones it wants.
   */
  filter?:
    | ((label: string, query: string, keywords: readonly string[]) => boolean)
    | null
    | undefined
  /** Whether a step past an end of the list goes round to the other. */
  loop?: boolean | undefined
  /** Disabled: nothing can be typed or chosen. */
  disabled?: boolean | undefined
  /**
   * Whether the first item shown is highlighted from the start and again whenever the text
   * changes, so Enter does it with no arrow key first, as a command palette is used. Default:
   * `true`. With `false`, nothing is highlighted until the input has focus or an arrow or the
   * pointer moves to an item.
   */
  autoHighlight?: boolean | undefined
  /**
   * Every row, when only some are in the page (a virtualizer draws the ones in view). The keys
   * then move by place, and each item is given its `index`. The caller filters: the collection
   * is what is left, every item, group and line drawn is shown whatever is typed, and the list
   * is `empty` when the collection's `count` is 0.
   */
  virtualized?: ListCollection | undefined
}

export interface CommandItemOptions {
  /** The item's id: the input names the highlighted item by it. */
  id: string
  /** Disables this item: it cannot be chosen, and the arrows pass over it. */
  disabled?: boolean | undefined
  /** What is filtered; the item's text when left out. */
  label?: string | undefined
  /** Other words the item answers to. */
  keywords?: readonly string[] | undefined
  /**
   * Shown whatever is typed: the filter does not hide it. It is not a match, so the list is
   * still `empty` while it is the only item shown.
   */
  alwaysRender?: boolean | undefined
  /** Its place among all the rows, in a virtualized list. */
  index?: number | undefined
  /**
   * This item was chosen: pressed, or Enter while it was highlighted. Told what the root's
   * `onSelect` is told, and heard before it.
   */
  onSelect?: ((value: string, details: ChangeNotice<CommandItemSelectReason>) => void) | undefined
}

/** Items under a heading: in the page while one of them is shown. */
export interface CommandGroup {
  readonly part: Part
  readonly heading: Part
}

export interface Command {
  readonly inputValue: ReadonlySignal<string>
  /** The highlighted item's value, or `null`: the caller's while it holds one. */
  readonly highlightedValue: ReadonlySignal<string | null>
  /** Whether no item is shown for what was typed. */
  readonly empty: ReadonlySignal<boolean>
  mount(): () => void
  readonly root: Part
  /**
   * The text input: what is typed filters the list. Focus stays in it. The keys (the arrows,
   * Enter) and the combobox's ARIA are its own: the root has none of them.
   */
  readonly input: Part
  readonly list: Part
  /** What is shown when no item is. */
  readonly emptyPart: Part
  /** A group, shown whatever is typed when `always` says so; its items are still filtered. */
  group(id: string, always?: () => boolean | undefined): CommandGroup
  /** A heading with no group around it: a line of text, and nothing more. */
  readonly heading: Part
  /**
   * An item: `value` is what `onSelect` is told, and when it is `undefined` the item's `label`
   * stands for it, or its text, read from the page when it is chosen.
   */
  item(value: string | undefined, options: () => CommandItemOptions, group?: CommandGroup): Part
  /** A line between groups: gone while something is typed, unless `always` says to stay. */
  separator(always?: () => boolean | undefined): Part
}

const NOTHING = () => {}
const EMPTY = computed(() => ({}))
const STATUS = computed(() => ({ role: "status", "aria-live": "polite", "aria-atomic": "true" }))
const holds = (label: string, query: string, keywords: readonly string[]) => {
  const text = query.toLowerCase()
  return (
    label.toLowerCase().includes(text) || keywords.some((each) => each.toLowerCase().includes(text))
  )
}

// The first place a highlight can go, among every row of a collection; -1 when there is none.
function firstPlace(every: ListCollection): number {
  for (let index = 0; index < every.count; index++) if (!every.disabled?.(index)) return index
  return -1
}

interface Shown {
  readonly shown: ReadonlySignal<boolean>
}

interface Made extends Shown {
  readonly value: string | undefined
  readonly row: ListRow
  readonly options: () => CommandItemOptions
}

interface Members extends CommandGroup {
  readonly members: Set<Shown>
  readonly joined: ReturnType<typeof signal<number>>
}

/**
 * A list of commands with a text input over it: what is typed filters the list, the arrows move
 * a highlight the input names, and Enter chooses. Nothing stays chosen: an item is a thing to
 * do. Focus stays in the input.
 */
export function createCommand(props: ReadonlySignal<CommandProps>): Command {
  const id = props.peek().id
  const listId = `${id}-list`
  const inputValue = bindable<string, CommandInputValueChangeReason>({
    value: () => props.get().inputValue,
    defaultValue: props.peek().defaultInputValue ?? "",
    onChange: (next, by) => props.peek().onInputValueChange?.(next, by),
  })
  const disabled = computed(() => Boolean(props.get().disabled))
  const list = createList({
    selector: '[role="option"]',
    virtual: true,
    loop: () => Boolean(props.peek().loop),
    places: byPlace(() => props.get().virtualized),
  })
  // Every row, when a virtualizer draws only some: the caller has filtered it.
  const collection = computed(() => props.get().virtualized)
  // Whether the list holds a place whose row is not in the page: one the keys asked the
  // virtualizer for, or the highlighted row scrolled away. Nothing else is highlighted then.
  const awaiting = signal(false)
  const hold = () => awaiting.set(list.holding())
  const shown = new Set<Shown>()
  const registered = signal(0)
  // Whether the list is in a page: a server draws a list before its items, and cannot say
  // whether there are any.
  const listed = signal(false)
  const empty = computed(() => {
    if (!listed.get()) return false
    const every = collection.get()
    if (every) return every.count === 0
    registered.get()
    for (const each of shown) if (each.shown.get()) return false
    return true
  })

  let input: HTMLInputElement | undefined
  // The text the list was last filtered by.
  let asked = inputValue.peek()

  // Every item, in the order it was made: a server's order, and the page's until it is drawn.
  const made = new Set<Made>()
  const byRow = new Map<ListRow, Made>()
  const auto = () => props.get().autoHighlight ?? true
  // With `autoHighlight`, the item highlighted while no other is: the first shown. Derived, not
  // set, so it is the first of what the page holds now, whenever the rows the text leaves come
  // in, and a server draws it as the page then does.
  const first = computed((): Made | undefined => {
    if (!auto() || disabled.get() || list.highlighted.get() || awaiting.get()) return undefined
    registered.get()
    const every = collection.get()
    if (every) {
      // By place: the item at the first place, while it is drawn.
      const at = firstPlace(every)
      const there = (record: Made | undefined) =>
        record?.options().index === at && !record.options().disabled
      // In a page, among the rows drawn: an item made and never drawn is no row.
      const among = listed.get() ? list.rows().map((row) => byRow.get(row)) : [...made]
      return among.find(there)
    }
    // Every item's `shown` is read, so a change to any of them comes back here.
    let found: Made | undefined
    for (const each of made) if (each.shown.get() && !each.options().disabled) found ??= each
    if (!listed.get()) return found
    // In a page: the first in the page's order, which a caller's own list may set.
    const row = list.rows()[0]
    return row ? byRow.get(row) : undefined
  })
  // What an item is told and named by: its value, or its label, or its text once it is drawn.
  const named = (record: Made | undefined): string | null => {
    if (!record) return null
    const element = record.row.element()
    return record.value ?? record.options().label ?? (element ? textOf(element) : null)
  }
  // Whether an item is the one a value names, while it is shown and can be highlighted.
  const names = (record: Made, value: string | null | undefined) =>
    value != null &&
    !disabled.get() &&
    record.shown.get() &&
    !record.options().disabled &&
    named(record) === value
  // The item a value names.
  const byValue = (value: string | null | undefined): Made | undefined => {
    registered.get()
    for (const each of made) if (names(each, value)) return each
    return undefined
  }
  const given = () => props.get().highlightedValue
  const held = () => given() !== undefined
  // The item asked for at the start, until the highlight first moves or something is typed.
  const opening = signal<string | null | undefined>(props.peek().defaultHighlightedValue)
  // The highlight as the list keeps it by itself: the row the keys or the pointer are on, or
  // with none, the item asked for at the start, or the first shown.
  const kept = computed((): Made | undefined => {
    const row = list.highlighted.get()
    if (row) return byRow.get(row)
    const start = held() ? undefined : opening.get()
    if (start !== undefined) return byValue(start)
    return first.get()
  })
  // The highlight shown: the caller's while it holds one.
  const current = computed(() => (held() ? byValue(given()) : kept.get()))
  // Whether an item is the one shown, asked of the item itself: a server makes the items one
  // by one with no signal changing, so a value looked for among them before the item it names
  // was made would be kept as none.
  const shownAs = (record: Made) => {
    if (held()) return names(record, given())
    const row = list.highlighted.get()
    if (row) return row === record.row
    const start = opening.get()
    return start !== undefined ? names(record, start) : first.get() === record
  }
  const highlightedValue = computed(() => {
    const value = given()
    return value !== undefined ? value : named(current.get())
  })
  // The value the caller was last told, or that came from it: a change the list makes to
  // follow the caller is not told back.
  let told: string | null = null
  let quiet = false
  // A key's move to a row the virtualizer has yet to draw: told as that row arrives.
  let late: ChangeDetails<CommandHighlightedValueChangeReason> | undefined
  // Puts the list's own highlight on the row shown, or the caller's: no one moved it, so the
  // caller is not told. What the list then keeps by itself is where it is now.
  const follow = (row: ListRow | undefined, focus = false) => {
    if (list.highlighted.peek() === row) return focus && row ? list.highlight(row, true) : undefined
    quiet = true
    try {
      list.highlight(row, focus)
    } finally {
      quiet = false
    }
    told = named(kept.peek())
  }
  // Moves the highlight to a row, or to none, as a person asked: told first, and refused there.
  const moveTo = (
    row: ListRow | undefined,
    by: ChangeDetails<CommandHighlightedValueChangeReason>,
    focus = false
  ) => {
    const next = named(row ? byRow.get(row) : undefined)
    if (next !== highlightedValue.peek()) {
      props.peek().onHighlightedValueChange?.(next, by)
      if (by.canceled) return
    }
    told = next
    late = undefined
    opening.set(undefined)
    list.highlight(row, focus)
  }
  // The caller's highlight as the keys asked for a row that is not drawn yet.
  let asking: string | null | undefined
  // A move by place, in a collection: the row may not be drawn yet. One that is drawn is told at
  // once, and put back where refused. One that is not is asked of the virtualizer: nothing is
  // highlighted while it comes, and the move is told as it arrives.
  const placed = (by: ChangeDetails<CommandHighlightedValueChangeReason>, move: () => void) => {
    const before = list.highlighted.peek()
    const was = highlightedValue.peek()
    quiet = true
    try {
      batch(() => {
        opening.set(undefined)
        move()
        hold()
        late = awaiting.peek() ? by : undefined
        asking = was
        const after = list.highlighted.peek()
        if (!after || after === before) return
        const next = named(byRow.get(after))
        if (next === was) return
        props.peek().onHighlightedValueChange?.(next, by)
        // Decided by what was asked, not by reading the value back.
        if (by.canceled) list.highlight(before)
      })
    } finally {
      quiet = false
    }
  }
  // Whether focus is in the input: the item shown highlighted is named to a reader then. At
  // rest it is not, so the input a server draws, before any item is made, says the same.
  const focused = signal(false)
  // The item the input names: the one shown highlighted while focus is in it, and otherwise
  // the row a person moved to, while it is the one shown. At rest neither, so the page says what
  // a server said.
  const activeId = () => {
    // Asked in this order: a server draws the input before any item is made, and the first
    // shown, read then, would be kept as none.
    const row = list.highlighted.get()
    if (!focused.get() && !row) return undefined
    const lit = current.get()
    return lit && (focused.get() || row === lit.row) ? lit.options().id : undefined
  }
  const loop = () => Boolean(props.peek().loop)
  // A key that acts on the highlight acts on the one shown, and steps from the caller's. An arrow
  // steps on from a place whose row is on its way, until the caller gives another highlight.
  const settle = (step: boolean) => {
    if (step && held() && awaiting.peek() && given() === asking) return
    const lit = current.peek()
    if (held() || lit?.row.element()) follow(lit?.row)
  }

  return {
    inputValue,
    highlightedValue,
    empty,
    mount: () => NOTHING,
    root: {
      props: computed(() => ({ "data-disabled": flag(disabled.get()) })),
      attach: () => NOTHING,
    },
    input: {
      props: computed(() => ({
        role: "combobox",
        // What it says, so a server draws it. In a page the core writes it too.
        value: inputValue.get(),
        autocomplete: "off",
        spellcheck: "false",
        "aria-autocomplete": "list",
        "aria-expanded": "true",
        "aria-controls": listId,
        "aria-activedescendant": activeId(),
        disabled: flag(disabled.get()),
        "data-disabled": flag(disabled.get()),
        // The first command is the one Enter does, once the palette is being used.
        onFocus(event: FocusEvent) {
          focused.set(true)
          if (list.highlighted.peek() || awaiting.peek()) return
          const lit = current.peek()
          const by = details("input-focus", event)
          if (lit) follow(lit.row, true)
          else if (list.collection()) placed(by, () => list.move("first"))
          else moveTo(list.rows()[0], by, true)
        },
        onBlur: () => focused.set(false),
        onInput(event: Event) {
          inputValue.set(
            (event.currentTarget as HTMLInputElement).value,
            details("input-change", event)
          )
        },
        onKeyDown(event: KeyboardEvent) {
          const arrow = event.key === "ArrowDown" || event.key === "ArrowUp"
          if (arrow || event.key === "Enter") settle(arrow)
          if (arrow) {
            event.preventDefault()
            const step = event.key === "ArrowDown" ? 1 : -1
            const by = details("list-navigation", event)
            // Among every row, by place: the next may not be drawn yet.
            if (list.collection()) return placed(by, () => list.move(step))
            const all = list.rows()
            if (all.length === 0) return
            const at = all.indexOf(list.highlighted.peek()!)
            // With no row highlighted, a step back starts from the end.
            const index = stepTo(all.length, at, at < 0 && step === -1 ? "last" : step, loop())
            return moveTo(all[index], by, true)
          }
          if (event.key === "Enter" && !event.isComposing) {
            // The highlighted item's own press, which a caller's handler on it hears too.
            event.preventDefault()
            const row = current.peek()?.row
            if (row && list.rows().includes(row)) row.element()?.click()
          }
        },
      })),
      attach(element) {
        input = element as HTMLInputElement
        // The input's text is the core's to write: a framework that held it would write it in
        // its own time, after what was typed since.
        const stop = effect(() => {
          const text = inputValue.get()
          if (input && input.value !== text) input.value = text
        })
        return () => {
          stop()
          if (input === element) input = undefined
        }
      },
    },
    list: {
      props: computed(() => ({
        id: listId,
        role: "listbox",
        "data-empty": flag(empty.get()),
        // A press in the list does not take focus from the input.
        onMouseDown: (event: Event) => event.preventDefault(),
      })),
      attach(element) {
        // The list first: once it is in the page, the first item is read from it.
        const stops = [
          list.attach(element),
          // Out of the page, the list holds no place.
          () => batch(() => (listed.set(false), awaiting.set(false))),
        ]
        listed.set(true)
        // What the list holds as it is first drawn is where it starts, not a change: the rows a
        // framework attaches in the same task are not told.
        let begun = false
        queueMicrotask(() => (begun = true))
        told = highlightedValue.peek()
        stops.push(
          // Once the highlight has moved, the item asked for at the start is not asked for, and
          // the place that was held has its row.
          effect(() => {
            if (list.highlighted.get())
              untracked(() => batch(() => (opening.set(undefined), hold())))
          }),
          // A highlight that moves with no one moving it (what is typed puts it on the first
          // item shown, a row that leaves takes it away, a row the keys asked for arrives) is
          // told as it moves. Not while a place is held: its row is told as it comes.
          effect(() => {
            const next = named(kept.get())
            const waiting = awaiting.get()
            untracked(() => {
              if (waiting || next === told) return
              told = next
              const by = late ?? details("input-change")
              late = undefined
              if (quiet || !begun || (held() && next === given())) return
              props.peek().onHighlightedValueChange?.(next, by)
            })
          }),
          // A collection given again: a highlight kept to the first goes to its first place, if
          // that is another (the collection before had no rows).
          effect(() => {
            collection.get()
            untracked(() => batch(() => (list.given(), hold())))
          }),
          // As what is typed changes, the highlight is on the first item still shown. Followed
          // here, not done where the key is heard: a caller who holds the text gives it back
          // later, and the list is filtered by what the caller has given.
          effect(() => {
            const text = inputValue.get()
            untracked(() => {
              if (text === asked) return
              asked = text
              opening.set(undefined)
              late = undefined
              // In a collection, the first place of what the caller leaves, brought into the
              // page if it is not there: the caller filters, and draws the rows later. Kept
              // there, whichever row the filter puts there, until a person moves it: the row
              // that was first may stay, behind others.
              if (list.collection()) batch(() => (list.first(), hold()))
              // With `autoHighlight`, the first shown is highlighted by itself once the page
              // holds what is left: a caller drawing the rows from data draws them later.
              else if (auto()) list.highlight(undefined)
              else list.highlight(list.rows()[0], true)
              // A caller who holds the highlight is asked for the first shown, even where the
              // list had it there already.
              const next = named(kept.peek())
              if (held() && !awaiting.peek() && next !== given() && next === told)
                props.peek().onHighlightedValueChange?.(next, details("input-change"))
            })
          })
        )
        return () => {
          for (const stop of stops.reverse()) stop()
        }
      },
    },
    // Said when it comes into the page, where a reader's software follows a status.
    emptyPart: { props: STATUS, attach: () => NOTHING },
    heading: { props: EMPTY, attach: () => NOTHING },
    group(groupId, always = () => false) {
      const members = new Set<Shown>()
      const joined = signal(0)
      const headed = signal(false)
      const any = computed(() => {
        if (always()) return true
        joined.get()
        // Before any item is known (a server draws the group first), it is not hidden.
        if (members.size === 0) return true
        for (const each of members) if (each.shown.get()) return true
        return false
      })
      const group: Members = {
        members,
        joined,
        part: {
          props: computed(() => ({
            role: "group",
            "aria-labelledby": headed.get() ? `${groupId}-heading` : undefined,
            hidden: flag(!any.get()),
          })),
          attach: () => NOTHING,
        },
        heading: {
          props: computed(() => ({ id: `${groupId}-heading`, "aria-hidden": "true" })),
          attach() {
            headed.set(true)
            return () => headed.set(false)
          },
        },
      }
      return group
    },
    separator(always = () => false) {
      return {
        props: computed(() => ({
          role: "separator",
          // What the caller of a collection draws is what is left.
          hidden: flag(inputValue.get() !== "" && !always() && !collection.get()),
        })),
        attach: () => NOTHING,
      }
    },
    item(value, options, group) {
      // Its text is known once it is in the page.
      const drawn = signal(0)
      const row: ListRow = list.row(() => ({
        disabled: options().disabled,
        label: options().label,
        hidden: !visible.peek(),
        index: options().index,
      }))
      // Whether it answers what is typed.
      const matched: ReadonlySignal<boolean> = computed(() => {
        drawn.get()
        const text = inputValue.get()
        const filter = props.get().filter
        // In a collection the caller has filtered: every row drawn is shown.
        if (filter === null || text === "" || collection.get()) return true
        const element = row.element()
        return (filter ?? holds)(
          options().label ?? (element ? textOf(element) : (value ?? "")),
          text,
          options().keywords ?? []
        )
      })
      const visible = computed(() => Boolean(options().alwaysRender) || matched.get())
      const record: Made = { shown: visible, value, row, options }
      // What counts for `empty`: an item that is always there is not a match.
      const counted: Shown = { shown: matched }
      made.add(record)
      byRow.set(row, record)
      const lit = computed(() => shownAs(record))
      const within = group as Members | undefined
      // Counted from when it is made: a server attaches nothing, and must not say "empty".
      shown.add(counted)
      within?.members.add(record)
      return {
        props: computed(() => {
          const off = Boolean(options().disabled) || disabled.get()
          return {
            id: options().id,
            role: "option",
            // Nothing stays chosen: "selected" is the one the keys are on.
            "aria-selected": String(lit.get()),
            "aria-disabled": off ? "true" : undefined,
            // Its place among them all, said again when the collection changes.
            ...(collection.get() ? list.place(options().index) : undefined),
            hidden: flag(!visible.get()),
            "data-highlighted": flag(lit.get()),
            "data-disabled": flag(off),
            onPointerMove(event: PointerEvent) {
              if (pointerMoved(event) && !off && !row.active.peek())
                moveTo(row, details("item-hover", event))
            },
            onClick(event: Event) {
              if (off) return
              // An item given no value is named by its label, or by its text, as it reads now.
              const name = value ?? options().label ?? textOf(event.currentTarget as Element)
              const by = details("item-press", event)
              options().onSelect?.(name, by)
              props.peek().onSelect?.(name, by)
            },
          }
        }),
        attach(element) {
          const detach = row.attach(element)
          made.add(record)
          byRow.set(row, record)
          shown.add(counted)
          within?.members.add(record)
          within?.joined.set(within.joined.peek() + 1)
          registered.set(registered.peek() + 1)
          drawn.set(drawn.peek() + 1)
          // A framework may write the text after the element attaches: read it a moment later.
          queueMicrotask(() => {
            if (element.isConnected) drawn.set(drawn.peek() + 1)
          })
          return () => {
            // The highlighted row leaving a collection's page keeps its place: nothing else is
            // highlighted while it is away.
            batch(() => (detach(), hold()))
            made.delete(record)
            byRow.delete(row)
            shown.delete(counted)
            within?.members.delete(record)
            within?.joined.set(within.joined.peek() + 1)
            registered.set(registered.peek() + 1)
          }
        },
      }
    },
  }
}
