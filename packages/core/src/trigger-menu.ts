import { bindable } from "./bindable.ts"
import type { Bindable } from "./bindable.ts"
import type { DirectionAround } from "./direction.ts"
import { details, flag } from "./part.ts"
import type { ChangeDetails, ChangeNotice, Part } from "./part.ts"
import { batch, computed, effect, signal, untracked } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import type {
  TriggerMenuItemSelectReason,
  TriggerMenuOpenChangeReason,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectReason,
} from "./reasons.ts"
import { caretRect, replaceText } from "./services/caret.ts"
import type { TextField } from "./services/caret.ts"
import { createList, pointerMoved } from "./services/list.ts"
import type { ListRow } from "./services/list.ts"
import { createPopup } from "./services/popup.ts"
import { createPlacement } from "./services/position.ts"
import type { Anchor, PositionOptions } from "./services/position.ts"
import { stepTo } from "./services/roving.ts"
import { textOf } from "./services/typeahead.ts"

/** A change of a trigger menu's: the details of any change, and the trigger and query it is for. */
export interface TriggerMenuChangeDetails<
  Reason extends string = string,
> extends ChangeDetails<Reason> {
  /** The trigger that was typed: `"@"`, `"/"`. */
  readonly trigger: string
  /** What was typed after the trigger, up to the caret. */
  readonly query: string
}

/** What `onQueryChange` is told: the field's text changed, which nothing here refuses. */
export interface TriggerMenuChangeNotice<
  Reason extends string = string,
> extends ChangeNotice<Reason> {
  /** The trigger that was typed: `"@"`, `"/"`. */
  readonly trigger: string
  /** What was typed after the trigger, up to the caret. */
  readonly query: string
}

/** An item that was chosen, as `insertText` is told of it. */
export interface TriggerMenuChoice {
  /** The item's value: what `onSelect` is told. */
  readonly value: string
  /** Its label, or its text. */
  readonly label: string
  /** The trigger that opened the menu. */
  readonly trigger: string
  /** What was typed after the trigger. */
  readonly query: string
}

export interface TriggerMenuProps {
  id: string
  /**
   * The texts that open the menu as they are typed: `"@"` for people, `"/"` for commands.
   * Default `["@"]`. A trigger opens it at the start of the text or after a space, a line's end
   * or an opening bracket or quote, never inside a word; the full-width forms an input method
   * types (`＠`, `／`) count as theirs. Items answer one trigger with their own `trigger`, or
   * their group's, and every trigger without.
   */
  triggers?: readonly string[] | undefined
  /**
   * Whether it is open, when the caller holds it. It is shown only while what was typed after a
   * trigger is followed: the trigger opens it, and it closes when that ends.
   */
  open?: boolean | undefined
  /**
   * Heard as it is about to open or close. `details.reason`: `"input-change"` (a trigger was
   * typed, or what follows it ended), `"caret-move"` (the caret left what was typed),
   * `"item-press"`, `"escape-key"`, `"outside-press"`, `"focus-out"`; `details.trigger` is the
   * trigger. `details.cancel()` keeps it as it was: refused, an opening is not followed, and a
   * close by Escape or a press outside keeps it open.
   */
  onOpenChange?:
    | ((open: boolean, details: TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>) => void)
    | undefined
  /**
   * Heard as the text after the trigger changes, for a caller who draws the items for it
   * (`filter: null`). The text is the field's: nothing here refuses it.
   */
  onQueryChange?:
    | ((query: string, details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>) => void)
    | undefined
  /**
   * An item was chosen: pressed, or Enter or Tab while it was highlighted. Told the item's
   * `value`, or when it was given none, its `label`, or its text. Heard after the item's own
   * `onSelect`. `details.cancel()` writes nothing: the trigger and what was typed stay, and the
   * menu closes all the same.
   */
  onSelect?:
    | ((value: string, details: TriggerMenuChangeDetails<TriggerMenuSelectReason>) => void)
    | undefined
  /**
   * The text a chosen item puts in place of its trigger and what was typed after it, through the
   * field's own editing, so undo takes it back. Default: the trigger, the item's label and a
   * space (`"@Hollis Grant "`). An empty text takes the trigger and the query away (a command
   * that only does something).
   */
  insertText?: ((choice: TriggerMenuChoice) => string) | undefined
  /**
   * Whether an item is shown for what was typed after the trigger. Default: its label or one
   * of its keywords holds the text, without regard to case or accents. `null`: every item is
   * shown, and the caller draws the ones it wants (`onQueryChange`).
   */
  filter?:
    | ((label: string, query: string, keywords: readonly string[]) => boolean)
    | null
    | undefined
  /** Whether a step past an end of the list goes round to the other. Default `true`. */
  loop?: boolean | undefined
  /**
   * Whether the first item shown is highlighted as the menu opens and again as the text changes,
   * so Enter or Tab chooses it with no arrow key first. Default `true`. It is said to assistive
   * technology once an arrow key moves the highlight: until then what is typed is read back as
   * it is typed.
   */
  autoHighlight?: boolean | undefined
}

export interface TriggerMenuItemOptions {
  /** The item's id: the field names the highlighted item by it. */
  id: string
  /** Disables this item: it cannot be chosen, and the arrows pass over it. */
  disabled?: boolean | undefined
  /** What is filtered, and what is written for it; the item's text when left out. */
  label?: string | undefined
  /** Other words the item answers to. */
  keywords?: readonly string[] | undefined
  /** The trigger it answers to: its group's, or every trigger, when left out. */
  trigger?: string | undefined
  /** This item was chosen: told what the root's `onSelect` is told, and heard before it. */
  onSelect?:
    | ((value: string, details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>) => void)
    | undefined
}

/** Items that belong together, named by their label. */
export interface TriggerMenuGroup {
  readonly part: Part
  readonly label: Part
}

export interface TriggerMenu {
  /** Whether the menu is shown: open, while what follows a trigger is followed. */
  readonly open: ReadonlySignal<boolean>
  /** Whether the popup is in the page: while open, and through its exit. */
  readonly mounted: ReadonlySignal<boolean>
  /** The trigger that was typed, while the menu is in the page; `null` before any. */
  readonly trigger: ReadonlySignal<string | null>
  /** What was typed after the trigger, up to the caret. */
  readonly query: ReadonlySignal<string>
  /** Whether no item is shown for what was typed, once the popup is in the page. */
  readonly empty: ReadonlySignal<boolean>
  /** Where the positioner goes; its part's adapter writes its own props here. */
  readonly positioning: Signal<Partial<PositionOptions>>
  mount(): () => void
  /** The field on an `<input>`: a combobox that says whether its list is open. */
  readonly input: Part
  /** The field on a `<textarea>`: a text box that names its list while it is open. */
  readonly textarea: Part
  readonly positioner: Part
  /** The list of items: a listbox, placed under the trigger that was typed. */
  readonly popup: Part
  /** What is shown while no item is. */
  readonly emptyPart: Part
  /** A group's label with no group around it: plain text, which names nothing. */
  readonly groupLabel: Part
  /** Items that belong together; `trigger` says which trigger they answer. */
  group(id: string, trigger?: () => string | undefined): TriggerMenuGroup
  /**
   * An item: `value` is what `onSelect` is told, and when it is `undefined` the item's `label`
   * stands for it, or its text, read from the page when it is chosen.
   */
  item(
    value: string | undefined,
    options: () => TriggerMenuItemOptions,
    group?: TriggerMenuGroup
  ): Part
}

/** A trigger typed at a place: `start` is where the trigger begins, `end` the caret as last typed. */
interface Match {
  readonly trigger: string
  readonly start: number
  readonly end: number
}

interface Made {
  readonly value: string | undefined
  readonly row: ListRow
  readonly options: () => TriggerMenuItemOptions
  readonly shown: ReadonlySignal<boolean>
}

interface Members extends TriggerMenuGroup {
  readonly trigger: () => string | undefined
  readonly members: Set<Made>
  readonly joined: Signal<number>
}

const NOTHING = () => {}
const TRIGGERS = ["@"]
const STATUS = computed(() => ({ role: "status", "aria-live": "polite", "aria-atomic": "true" }))
const EMPTY = computed(() => ({}))
// What may stand before a trigger: a trigger is never in the middle of a word.
const OPENERS = "([{\"'«“‘"
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
const holds = (label: string, query: string, keywords: readonly string[]) => {
  const text = plain(query)
  return plain(label).includes(text) || keywords.some((each) => plain(each).includes(text))
}

/**
 * What changed between two texts: the stretch of the first replaced, and what took its place.
 * Text put in that ends at the caret is taken as typed there: "@" typed before another "@"
 * reads the same either way, and the caret says which.
 */
function changed(before: string, after: string, caret: number | null) {
  const grown = after.length - before.length
  if (caret !== null && grown > 0 && caret >= grown) {
    const start = caret - grown
    if (
      after.slice(0, start) === before.slice(0, start) &&
      after.slice(caret) === before.slice(start)
    )
      return { start, end: start, inserted: after.slice(start, caret) }
  }
  let start = 0
  const shortest = Math.min(before.length, after.length)
  while (start < shortest && before[start] === after[start]) start++
  let end = 0
  while (
    end < shortest - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end++
  return { start, end: before.length - end, inserted: after.slice(start, after.length - end) }
}

/**
 * Runs `run` once `event` has been heard everywhere it goes, at the window, or a moment later
 * where something stopped it on the way. A framework that holds a field's text hears what was
 * typed on the way up (React's `onChange`, Solid's `onInput`): a change of the menu's made
 * before then is drawn at once over the text it still holds, and takes the letter back.
 */
function afterAll(event: Event, run: () => void) {
  const view = (event.target as Node | null)?.ownerDocument?.defaultView
  if (!view || !event.bubbles) return run()
  let done = false
  const go = () => {
    if (done) return
    done = true
    view.removeEventListener(event.type, heard)
    clearTimeout(timer)
    run()
  }
  const heard = (seen: Event) => {
    if (seen === event) go()
  }
  view.addEventListener(event.type, heard)
  const timer = setTimeout(go)
}

/**
 * The popup a text field opens when a trigger is typed in it (`@` for people, `/` for commands):
 * placed at the trigger, its items filtered by what is typed after it, moved through with the
 * arrows while focus stays in the field (which names the highlighted item), and the chosen
 * item's text written in place of the trigger and what followed it, through the field's own
 * editing. It closes on Escape, when the caret leaves what was typed, when a line ends, and when
 * a space is typed that no item answers.
 */
export function createTriggerMenu(
  props: ReadonlySignal<TriggerMenuProps>,
  around: DirectionAround = {}
): TriggerMenu {
  const id = props.peek().id
  const popupId = `${id}-popup`
  const triggers = () => props.get().triggers ?? TRIGGERS
  const loop = () => props.peek().loop ?? true
  const auto = () => props.get().autoHighlight ?? true

  // What is followed: the trigger typed, while the caret is in what was typed after it.
  const match = signal<Match | null>(null)
  // The trigger and the query, kept once the match ends: the popup shows them through its exit.
  const trigger = signal<string | null>(null)
  const query = signal("")
  // Whether an arrow key has moved the highlight since the text last changed: the field names
  // the highlighted item to assistive technology only then.
  const navigated = signal(false)

  /** The details of a change, with the trigger and the query it is for. */
  const told = <Reason extends string>(
    by: ChangeDetails<Reason>
  ): TriggerMenuChangeDetails<Reason> =>
    Object.assign(by, { trigger: trigger.peek() ?? "", query: query.peek() })

  const open = bindable<boolean, TriggerMenuOpenChangeReason>({
    value: () => props.get().open,
    defaultValue: false,
    onChange: (next, by) =>
      props
        .peek()
        .onOpenChange?.(next, by as TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>),
  })
  const shown = computed(() => open.get() && match.get() !== null)

  // Nothing is followed any more.
  const drop = () =>
    batch(() => {
      match.set(null)
      navigated.set(false)
    })

  // The popup's own way of closing (Escape, a press outside), which a caller may refuse.
  function setOpen(next: boolean, by: ChangeDetails<TriggerMenuOpenChangeReason>) {
    open.set(next, told(by))
    if (!next && !by.canceled) drop()
  }

  /** What was being followed ended: it is not followed whatever the caller says of closing. */
  function finish(reason: TriggerMenuOpenChangeReason, event?: Event) {
    if (!match.peek()) return
    open.set(false, told(details(reason, event)))
    drop()
  }

  const list = createList({ selector: '[role="option"]', virtual: true, loop })
  const placement = createPlacement({ side: "bottom", align: "start" }, around.direction)

  let field: TextField | undefined
  // What the field held when its text last changed: the next change is read against it.
  let previous = ""
  let composing = false
  let writing = false

  // Placed against the trigger typed, where the caret stood before it: the popup stays there
  // as the query grows. Kept through the popup's exit.
  let placed: DOMRect | undefined
  const anchor: Anchor = {
    // Asked in a page only: a server places nothing.
    getBoundingClientRect() {
      const at = match.peek()
      if (field && at) placed = caretRect(field, at.start) ?? placed
      return placed ?? new DOMRect()
    },
    get contextElement() {
      return field
    },
  }
  const refresh = () => {
    if (shown.peek()) placement.position.refresh()
  }

  const presence: Bindable<boolean> = {
    get: () => shown.get(),
    peek: () => shown.peek(),
    subscribe: (listener) => shown.subscribe(listener),
    set: setOpen,
  }
  const layer = createPopup({
    open: presence,
    setOpen,
    kind: "trigger-menu",
    placement,
    anchor: () => (field ? anchor : undefined),
    // Focus is the field's throughout: a press in it moves the caret, which decides.
    branches: () => [field],
  })

  function setQuery(next: string, event?: Event) {
    if (query.peek() === next) return
    batch(() => {
      query.set(next)
      navigated.set(false)
      // The highlight starts again on the first item shown, or on none.
      list.highlight(undefined)
    })
    props.peek().onQueryChange?.(next, told(details("input-change", event)))
  }

  /** The caret, while the field has focus and nothing is selected. */
  function caret(): number | null {
    if (!field) return null
    const root = field.getRootNode() as Document | ShadowRoot
    if (root.activeElement !== field) return null
    const { selectionStart: from, selectionEnd: to } = field
    return from !== null && from === to ? from : null
  }

  /** A query that can follow a trigger: on one line, and not begun with a space. */
  const fits = (text: string) => !/[\n\r]/.test(text) && !/^\s/.test(text)

  /**
   * A trigger that this change typed, nearest the caret: one whose text touches what was put in,
   * at the start of the text or after a space or an opener, with nothing but a word between it
   * and the caret.
   */
  function typed(text: string, edit: ReturnType<typeof changed>, at: number): Match | undefined {
    if (edit.inserted === "") return undefined
    const all = triggers().filter(Boolean)
    const longest = Math.max(0, ...all.map((each) => each.length))
    const after = edit.start + edit.inserted.length
    // From the caret back, as far as a trigger could still touch what was put in.
    for (let place = at - 1; place >= 0 && place + longest > edit.start; place--) {
      for (const each of all) {
        const to = place + each.length
        if (to > at || to <= edit.start || place >= after) continue
        if (text.slice(place, to).normalize("NFKC") !== each) continue
        const before = place === 0 ? "" : text[place - 1]!
        if (before !== "" && !/\s/.test(before) && !OPENERS.includes(before)) continue
        return { trigger: each, start: place, end: at }
      }
      // What a match begins with is one word, or nothing.
      if (/\s/.test(text[place]!)) return undefined
    }
    return undefined
  }

  /** Reads what the field holds now against what it held, and follows a trigger in it. */
  function read(event?: Event) {
    if (!field) return
    const now = field.value
    const was = previous
    previous = now
    if (now === was) return
    const at = caret()
    const edit = changed(was, now, at)
    const found = at === null ? undefined : typed(now, edit, at)
    if (found) {
      const followed = match.peek()
      batch(() => {
        match.set(found)
        trigger.set(found.trigger)
      })
      setQuery(now.slice(found.start + found.trigger.length, at!), event)
      if (followed && open.peek()) return refresh()
      const by = told(details("input-change", event))
      open.set(true, by)
      if (by.canceled) drop()
      return
    }
    const following = match.peek()
    if (!following) return
    const length = following.trigger.length
    const delta = edit.inserted.length - (edit.end - edit.start)
    // Moved along by what changed before it; what touched the trigger itself ends it.
    let start = following.start
    if (edit.end <= following.start) start += delta
    else if (edit.start < following.start + length) return finish("input-change", event)
    if (at === null || at < start + length) return finish("input-change", event)
    const text = now.slice(start + length, at)
    if (!fits(text)) return finish("input-change", event)
    match.set({ ...following, start, end: at })
    setQuery(text, event)
    refresh()
  }

  /** The caret moved: inside what was typed it narrows the query, outside it ends the match. */
  function moved() {
    const following = match.peek()
    if (!field || !following || writing || composing) return
    const at = caret()
    const from = following.start + following.trigger.length
    if (at === null || at < from || at > following.end) return finish("caret-move")
    setQuery(field.value.slice(from, at))
  }

  /** Writes `text` in place of what lies between `from` and `to`, as typing it would. */
  function write(from: number, to: number, text: string) {
    if (!field) return
    writing = true
    try {
      replaceText(field, from, to, text)
    } finally {
      writing = false
    }
    previous = field.value
  }

  // Every item, in the order it was made: the page's order until it is drawn.
  const made = new Set<Made>()
  const byRow = new Map<ListRow, Made>()
  const registered = signal(0)
  // Whether the popup is in the page: a list not drawn yet cannot say it is empty.
  const listed = signal(false)
  const empty = computed(() => {
    if (!listed.get()) return false
    registered.get()
    for (const each of made) if (each.shown.get()) return false
    return true
  })
  // With `autoHighlight`, the item highlighted while no other is: the first shown. Derived, not
  // set, so it is the first of what the page holds whenever the rows a caller draws come in.
  const first = computed((): Made | undefined => {
    if (!auto() || list.highlighted.get()) return undefined
    registered.get()
    let found: Made | undefined
    for (const each of made) if (each.shown.get() && !each.options().disabled) found ??= each
    if (!listed.get()) return found
    const row = list.rows()[0]
    return row ? byRow.get(row) : undefined
  })
  const current = computed((): Made | undefined => {
    const row = list.highlighted.get()
    return row ? byRow.get(row) : first.get()
  })
  // The item the field names: the highlighted one, once an arrow key has moved it.
  const activeId = () => {
    if (!shown.get() || !navigated.get()) return undefined
    return current.get()?.options().id
  }

  /** Moves the highlight a step, from the one shown. */
  function step(by: 1 | -1) {
    const all = list.rows()
    if (all.length === 0) return
    // The first, highlighted by itself, is where a step starts from.
    const lit = current.peek()
    if (lit && !list.highlighted.peek() && all.includes(lit.row)) list.highlight(lit.row)
    const at = all.indexOf(list.highlighted.peek()!)
    const index = stepTo(all.length, at, at < 0 && by === -1 ? "last" : by, loop())
    batch(() => {
      navigated.set(true)
      list.highlight(all[index], true)
    })
  }

  /** An item was chosen: its text written in place of the trigger and the query. */
  function choose(record: Made, event: Event) {
    const following = match.peek()
    if (!following || record.options().disabled) return
    const element = record.row.element()
    const label = record.options().label ?? (element ? textOf(element) : (record.value ?? ""))
    const value = record.value ?? label
    const typedAfter = query.peek()
    const by = told(details("item-press", event))
    record.options().onSelect?.(value, by)
    props.peek().onSelect?.(value, by)
    if (!by.canceled) {
      const choice = { value, label, trigger: following.trigger, query: typedAfter }
      const text = props.peek().insertText?.(choice) ?? `${following.trigger}${label} `
      const start = following.start
      write(start, start + following.trigger.length + typedAfter.length, text)
    }
    finish("item-press", event)
  }

  function onKeyDown(event: KeyboardEvent) {
    // An input method's keys are its own; React's events do not say so, the field's do.
    if (!shown.peek() || event.isComposing || composing || event.defaultPrevented) return
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !event.altKey && !event.metaKey) {
      event.preventDefault()
      return step(event.key === "ArrowDown" ? 1 : -1)
    }
    const bare = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    if ((event.key === "Enter" || event.key === "Tab") && bare) {
      // With no item highlighted the key is the field's own: a new line, which ends what is
      // followed, or the form's.
      const row = current.peek()?.row
      if (!row || !list.rows().includes(row)) return
      event.preventDefault()
      // The item's own press, which a caller's handler on it hears too.
      row.element()?.click()
    }
  }

  function fieldPart(multiline: boolean): Part {
    return {
      props: computed(() => {
        const isOpen = shown.get()
        return {
          // A text area stays a text box, the one role it may take; an input is a combobox.
          role: multiline ? undefined : "combobox",
          "aria-autocomplete": "list",
          "aria-haspopup": "listbox",
          "aria-expanded": multiline ? undefined : String(isOpen),
          "aria-controls": layer.mounted.get() ? popupId : undefined,
          "aria-activedescendant": activeId(),
          "data-popup-open": flag(isOpen),
          "data-trigger": isOpen ? (trigger.get() ?? undefined) : undefined,
          "data-triggers": triggers().join(" "),
          onKeyDown,
        }
      }),
      attach(element) {
        const own = element as TextField
        field = own
        previous = own.value
        const page = own.ownerDocument
        const onBeforeInput = () => {
          if (!composing && !writing) previous = own.value
        }
        const onInput = (event: Event) => {
          if (writing) return
          if ((event as InputEvent).isComposing || composing) return
          afterAll(event, () => read(event))
        }
        const onCompositionStart = () => {
          composing = true
        }
        // What an input method commits is read once, as typed.
        const onCompositionEnd = (event: Event) => {
          composing = false
          afterAll(event, () => read(event))
        }
        const onFocus = () => {
          previous = own.value
        }
        const onBlur = (event: Event) => finish("focus-out", event)
        const onSelection = () => moved()
        const onPageSelection = () => {
          if ((own.getRootNode() as Document | ShadowRoot).activeElement === own) moved()
        }
        const listeners: [EventTarget, string, EventListener][] = [
          [own, "beforeinput", onBeforeInput],
          [own, "input", onInput],
          [own, "compositionstart", onCompositionStart],
          [own, "compositionend", onCompositionEnd],
          [own, "focus", onFocus],
          [own, "blur", onBlur],
          // Wherever a browser tells a caret's move in a field: on the field, on the page, or
          // only by the key or the press that moved it.
          [own, "selectionchange", onSelection],
          [own, "select", onSelection],
          [own, "keyup", onSelection],
          [own, "pointerup", onSelection],
          [page, "selectionchange", onPageSelection],
          // The field scrolled under the trigger: the popup goes with it.
          [own, "scroll", refresh],
        ]
        for (const [target, type, listener] of listeners) target.addEventListener(type, listener)
        return () => {
          for (const [target, type, listener] of listeners)
            target.removeEventListener(type, listener)
          if (field === own) {
            field = undefined
            drop()
          }
        }
      },
    }
  }

  return {
    open: shown,
    mounted: layer.mounted,
    trigger,
    query,
    empty,
    positioning: placement.positioning,
    mount() {
      const stops = [
        layer.start(),
        // A space that no item answers ends what is followed: the person is writing on. Read
        // once the rows are what the page holds, so a caller who draws them is waited for.
        effect(() => {
          if (!match.get() || !/\s/.test(query.get()) || !empty.get()) return
          untracked(() => finish("input-change"))
        }),
      ]
      return () => {
        for (const stop of stops.reverse()) stop()
      }
    },
    input: fieldPart(false),
    textarea: fieldPart(true),
    positioner: {
      props: computed(() => ({
        ...layer.positioner.props.get(),
        "data-empty": flag(empty.get()),
        "data-trigger": trigger.get() ?? undefined,
      })),
      attach: (element) => layer.positioner.attach(element),
    },
    popup: {
      props: computed(() => ({
        id: popupId,
        role: "listbox",
        ...layer.state(),
        ...layer.placed(),
        "data-empty": flag(empty.get()),
        "data-trigger": trigger.get() ?? undefined,
        // A press in the list keeps focus, the caret and a phone's keyboard in the field.
        onMouseDown: (event: Event) => event.preventDefault(),
      })),
      attach(element) {
        const stops = [list.attach(element), layer.attach(element), () => listed.set(false)]
        listed.set(true)
        return () => {
          for (const stop of stops.reverse()) stop()
        }
      },
    },
    // Said when it comes into the page, where a reader's software follows a status.
    emptyPart: { props: STATUS, attach: () => NOTHING },
    groupLabel: { props: EMPTY, attach: () => NOTHING },
    group(groupId, own = () => undefined) {
      const members = new Set<Made>()
      const joined = signal(0)
      const labelled = signal(false)
      const any = computed(() => {
        joined.get()
        // Before any item is known, it is not hidden.
        if (members.size === 0) return true
        for (const each of members) if (each.shown.get()) return true
        return false
      })
      const group: Members = {
        trigger: own,
        members,
        joined,
        part: {
          props: computed(() => ({
            role: "group",
            "aria-labelledby": labelled.get() ? `${groupId}-label` : undefined,
            hidden: flag(!any.get()),
          })),
          attach: () => NOTHING,
        },
        label: {
          props: computed(() => ({ id: `${groupId}-label` })),
          attach() {
            labelled.set(true)
            return () => labelled.set(false)
          },
        },
      }
      return group
    },
    item(value, options, group) {
      const within = group as Members | undefined
      // Its text is known once it is in the page.
      const drawn = signal(0)
      const row: ListRow = list.row(() => ({
        disabled: options().disabled,
        label: options().label,
        hidden: !visible.peek(),
      }))
      const visible: ReadonlySignal<boolean> = computed(() => {
        const answers = options().trigger ?? within?.trigger()
        if (answers !== undefined && answers !== trigger.get()) return false
        drawn.get()
        const text = query.get()
        const filter = props.get().filter
        if (filter === null || text === "") return true
        const element = row.element()
        return (filter ?? holds)(
          options().label ?? (element ? textOf(element) : (value ?? "")),
          text,
          options().keywords ?? []
        )
      })
      const record: Made = { value, row, options, shown: visible }
      const lit = computed(() => current.get() === record)
      const join = () => {
        made.add(record)
        byRow.set(row, record)
        within?.members.add(record)
      }
      join()
      return {
        props: computed(() => {
          const off = Boolean(options().disabled)
          return {
            id: options().id,
            role: "option",
            // Nothing stays chosen: "selected" is the one the keys are on.
            "aria-selected": String(lit.get()),
            "aria-disabled": off ? "true" : undefined,
            hidden: flag(!visible.get()),
            "data-highlighted": flag(lit.get()),
            "data-disabled": flag(off),
            onPointerMove(event: PointerEvent) {
              if (pointerMoved(event) && !off && !row.active.peek()) list.highlight(row)
            },
            onClick(event: Event) {
              if (!off) choose(record, event)
            },
          }
        }),
        attach(element) {
          const detach = row.attach(element)
          join()
          within?.joined.set(within.joined.peek() + 1)
          registered.set(registered.peek() + 1)
          drawn.set(drawn.peek() + 1)
          // A framework may write the text after the element attaches: read it a moment later.
          queueMicrotask(() => {
            if (element.isConnected) drawn.set(drawn.peek() + 1)
          })
          return () => {
            detach()
            made.delete(record)
            byRow.delete(row)
            within?.members.delete(record)
            within?.joined.set(within.joined.peek() + 1)
            registered.set(registered.peek() + 1)
          }
        },
      }
    },
  }
}
