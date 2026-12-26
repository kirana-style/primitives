import { bindable } from "./bindable.ts"
import type { DirectionAround } from "./direction.ts"
import { defaultLabel, details, flag } from "./part.ts"
import type { ChangeDetails, Part } from "./part.ts"
import { computed, signal } from "./reactivity.ts"
import type { DataGridSelectedChangeReason, DataGridSortChangeReason } from "./reasons.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { tabbables } from "./services/focus.ts"
import { createGridFocus } from "./services/grid-focus.ts"
import { layersFrom } from "./services/layers.ts"

/** Whether a data grid's rows can be chosen, and how many at once. */
export type DataGridSelectionMode = "none" | "single" | "multiple"

/** Which way a column is sorted. */
export type DataGridSortDirection = "ascending" | "descending"

/** The column a data grid is sorted by, and which way. */
export interface DataGridSort {
  /** The `column` its header was given. */
  readonly column: string
  readonly direction: DataGridSortDirection
}

export interface DataGridProps<Value = unknown> {
  /** Unique in the page; the adapter passes its framework's id. */
  id: string
  /** Whether rows can be chosen: none, one, or several. Default `none`. */
  selectionMode?: DataGridSelectionMode | undefined
  /** The values of the chosen rows. */
  selectedValue?: readonly Value[] | undefined
  /** The rows chosen at first, when the caller does not hold `selectedValue`. Read once. */
  defaultSelectedValue?: readonly Value[] | undefined
  /**
   * Heard as rows are about to be chosen or taken away, with the values there would then be:
   * `details.cancel()` keeps them as they were.
   */
  onSelectedChange?:
    | ((value: Value[], details: ChangeDetails<DataGridSelectedChangeReason>) => void)
    | undefined
  /**
   * The column the rows are sorted by, and which way; `null` for none: `{ column, direction }`,
   * the `column` its header was given and `"ascending"` or `"descending"`. The type is
   * `DataGridSort`, of the package's root.
   */
  sort?: DataGridSort | null | undefined
  /** The sort at first, when the caller does not hold `sort`. Read once. */
  defaultSort?: DataGridSort | null | undefined
  /**
   * Heard as a sortable column's header is pressed, with the sort asked for: its column, and
   * `ascending`, or the other way where it is the column sorted already. The caller sorts the
   * rows it draws; `details.cancel()` keeps the sort as it was.
   */
  onSortChange?:
    | ((sort: DataGridSort, details: ChangeDetails<DataGridSortChangeReason>) => void)
    | undefined
  /** How many rows Page Up and Page Down move focus by. Default 10. */
  pageSize?: number | undefined
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `selectAll`, the checkbox that chooses every row (`"Select all"`), and
   * `selectRow`, a row's checkbox, told the row's value (`"Select row"`, the same for each: name
   * it after its row). An `aria-label` given to the checkbox itself wins.
   */
  labels?:
    | {
        selectAll?: string | undefined
        selectRow?: ((value: Value) => string) | undefined
      }
    | undefined
}

export interface DataGridRowOptions {
  /** Disables the row: it cannot be chosen or taken away. Its cells are still reached. */
  disabled?: boolean | undefined
}

export interface DataGridColumnOptions {
  /** What names the column in the sort: given, its header can be sortable. */
  column?: string | undefined
  /** A press on the header (or Enter or Space on it) sorts the rows by this column. */
  sortable?: boolean | undefined
}

/** One row of a data grid: its own state, and the parts that draw it. */
export interface DataGridRow {
  /** Whether the row is chosen. */
  readonly selected: ReadonlySignal<boolean>
  /** The row. */
  readonly root: Part
  /** A checkbox that chooses the row, or takes it away. */
  readonly checkbox: Part
}

export interface DataGrid<Value = unknown> {
  readonly selectedValue: ReadonlySignal<readonly Value[]>
  readonly sort: ReadonlySignal<DataGridSort | null>
  setSelected(value: Value[], details: ChangeDetails): void
  setSort(sort: DataGridSort, details: ChangeDetails): void
  mount(): () => void
  /** The grid: one stop for Tab. */
  readonly root: Part
  /** The rows of column headers. */
  readonly header: Part
  /** The rows of data. */
  readonly body: Part
  /** A checkbox that chooses every row, or takes them all away. */
  readonly selectAll: Part
  /** A row, by its value, unique in the grid. A row given no value (a header's) is never chosen. */
  row(value?: Value, options?: () => DataGridRowOptions): DataGridRow
  /** A cell of a row. */
  cell(): Part
  /** A column's header: a cell of a header row. */
  columnHeader(options?: () => DataGridColumnOptions): Part
}

interface RowEntry<Value> {
  readonly value: Value
  /** Whether the row was given a value: a header's is not. */
  readonly valued: boolean
  readonly options: () => DataGridRowOptions
}

const NOTHING = () => {}
const NONE: readonly never[] = []

const same = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((each, index) => Object.is(each, b[index]))

const sameSort = (a: DataGridSort | null, b: DataGridSort | null) =>
  a === b || (a !== null && b !== null && a.column === b.column && a.direction === b.direction)

const before = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

// What a press inside a cell may be meant for instead of its row or its header: a control.
const CONTROL =
  'a[href], area[href], button, input, select, textarea, summary, label, iframe, [contenteditable]:not([contenteditable="false"]), [tabindex]'
// What Enter and F2 give focus to inside a cell.
const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [contenteditable]:not([contenteditable="false"]), [tabindex]'

// Whether focus is being moved by Tab: the browser moves it as the key's default, before a task
// has passed. Focus that then lands on a control a cell holds came from outside the grid, and is
// the grid's stop's; focus a script or a press gives one is the control's.
const heard = new WeakSet<Document>()
let tabbing = false
function hear(page: Document) {
  if (heard.has(page)) return
  heard.add(page)
  page.addEventListener(
    "keydown",
    (event) => {
      tabbing = event.key === "Tab"
      if (tabbing) setTimeout(() => void (tabbing = false))
    },
    true
  )
}

/**
 * A data grid, as the WAI-ARIA grid pattern has it: a table the page draws, its rows given by
 * the caller's own list, moved through one cell at a time. One stop for Tab, real focus on a
 * cell, the arrows by row and by column; Enter or F2 gives focus to the controls a cell holds
 * and Escape brings it back. Rows can be chosen, one or several, and a sortable column's header
 * asks for a sort, which the caller makes. The rows and cells are read from the page when a
 * key needs them, so rows can be drawn, sorted or taken away at any time.
 */
export function createDataGrid<Value = unknown>(
  props: ReadonlySignal<DataGridProps<Value>>,
  around: DirectionAround = {}
): DataGrid<Value> {
  const id = props.peek().id
  const selected = bindable<readonly Value[], DataGridSelectedChangeReason>({
    value: () => props.get().selectedValue,
    defaultValue: props.peek().defaultSelectedValue ?? NONE,
    onChange: (next, by) => props.peek().onSelectedChange?.([...next], by),
    equals: same,
  })
  const sort = bindable<DataGridSort | null, DataGridSortChangeReason>({
    value: () => props.get().sort,
    defaultValue: props.peek().defaultSort ?? null,
    onChange: (next, by) => props.peek().onSortChange?.(next!, by),
    equals: sameSort,
  })
  const chosen = computed(() => new Set(selected.get()))
  const mode = computed<DataGridSelectionMode>(() => props.get().selectionMode ?? "none")
  // Read apart from the other props, so that a change of those draws no row's checkbox again.
  const labels = computed(() => props.get().labels)

  let rootElement: HTMLElement | undefined
  const focus = createGridFocus({
    root: () => rootElement,
    direction: around.direction,
    pageSize: () => props.peek().pageSize,
  })
  // The rows and the cells in the page, by their element.
  const rows = new Map<HTMLElement, RowEntry<Value>>()
  const cells = new Set<HTMLElement>()
  const columns = new Map<HTMLElement, () => DataGridColumnOptions>()
  // The cell that is the stop for Tab: the one focus was last on. Before focus has been in the
  // grid there is none, and the grid itself is the stop, since a server cannot know which cell
  // is first.
  const active = signal<HTMLElement | undefined>(undefined)
  // Whether focus is in the grid: the active cell then says it has it.
  const within = signal(false)
  // Focus is being moved out of the grid by Tab, through an element of its own.
  let leaving = false
  // The row a range of several begins at: the last one chosen alone, or added or taken away.
  let anchor: { value: Value } | undefined
  // Bumped when rows or cells come or go: what is read from the page is read again.
  const structure = signal(0)
  let queued = false
  function changed() {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      structure.set(structure.peek() + 1)
    })
  }

  /** The rows in the page, in its order. */
  function placed(): RowEntry<Value>[] {
    const root = rootElement
    if (!root) return []
    return [...rows.keys()]
      .filter((each) => each.isConnected && root.contains(each))
      .sort(before)
      .map((each) => rows.get(each)!)
  }

  const choosable = (row: RowEntry<Value> | undefined): row is RowEntry<Value> =>
    row !== undefined && row.valued && !row.options().disabled

  /** The row a cell is in. */
  function rowOf(cell: HTMLElement): RowEntry<Value> | undefined {
    for (let at = cell.parentElement; at && at !== rootElement; at = at.parentElement) {
      const found = rows.get(at)
      if (found) return found
    }
    return undefined
  }

  /** The cell of this grid an element is inside, through any grid drawn inside one of them. */
  function cellAround(target: EventTarget | null): HTMLElement | undefined {
    for (let at = target instanceof Element ? target : null; at; at = at.parentElement) {
      if (cells.has(at as HTMLElement)) return at as HTMLElement
      if (at === rootElement) return undefined
    }
    return undefined
  }

  /** Whether a press inside `boundary` was on a control of its own, not on it. */
  function onControl(target: EventTarget | null, boundary: Element): boolean {
    for (let at = target instanceof Element ? target : null; at && at !== boundary;) {
      if (cells.has(at as HTMLElement)) return false
      if (at.matches(CONTROL)) return true
      at = at.parentElement
    }
    return false
  }

  /** The controls a cell holds, in the page's order: what Enter and F2 give focus to. */
  function controlsOf(cell: HTMLElement): HTMLElement[] {
    return [...cell.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (each) =>
        // Its own, not a cell of a grid inside it; that grid itself is one.
        each.parentElement !== null &&
        focus.cellOf(each.parentElement) === cell &&
        !each.closest("[inert]") &&
        each.getClientRects().length > 0
    )
  }

  /** Where focus goes when it comes to the grid itself: the active cell, or the first. */
  function entrance(): HTMLElement | undefined {
    const all = focus.rows()
    const now = active.peek()
    if (now && all.some((row) => row.includes(now))) return now
    return all[0]?.[0]
  }

  const setSelected = (next: Value[], by: ChangeDetails<DataGridSelectedChangeReason>) =>
    selected.set(next, by)
  const setSort = (next: DataGridSort, by: ChangeDetails<DataGridSortChangeReason>) =>
    sort.set(next, by)

  function only(value: Value, by: ChangeDetails<DataGridSelectedChangeReason>) {
    anchor = { value }
    setSelected([value], by)
  }

  /** Adds a row, or takes it away; with one at a time, it is the only one or none. */
  function flip(value: Value, by: ChangeDetails<DataGridSelectedChangeReason>) {
    anchor = { value }
    const has = chosen.peek().has(value)
    if (mode.peek() !== "multiple") return setSelected(has ? [] : [value], by)
    const now = selected.peek()
    setSelected(has ? now.filter((each) => !Object.is(each, value)) : [...now, value], by)
  }

  /** Chooses the rows from the anchor to `value`, in the page's order, past disabled ones. */
  function range(value: Value, by: ChangeDetails<DataGridSelectedChangeReason>) {
    const values = placed()
      .filter(choosable)
      .map((each) => each.value)
    const to = values.findIndex((each) => Object.is(each, value))
    const from = anchor ? values.findIndex((each) => Object.is(each, anchor!.value)) : -1
    if (to < 0) return
    if (from < 0) return only(value, by)
    setSelected(values.slice(Math.min(from, to), Math.max(from, to) + 1), by)
  }

  /** Every row that can be chosen, in the page's order, added to what is chosen. */
  function chooseAll(by: ChangeDetails<DataGridSelectedChangeReason>) {
    const now = chosen.peek()
    const more = placed()
      .filter(choosable)
      .map((each) => each.value)
      .filter((each) => !now.has(each))
    if (more.length > 0) setSelected([...selected.peek(), ...more], by)
  }

  /** Every row that can be taken away, taken away; a disabled row keeps its state. */
  function clearAll(by: ChangeDetails<DataGridSelectedChangeReason>) {
    const free = new Set(
      placed()
        .filter(choosable)
        .map((each) => each.value)
    )
    setSelected(
      selected.peek().filter((each) => !free.has(each)),
      by
    )
  }

  /** What a press on a row does: chooses it alone, adds it (Ctrl, ⌘), or a range (Shift). */
  function press(row: RowEntry<Value>, event: MouseEvent) {
    const by = details("row-press", event)
    const value = row.value
    if (mode.peek() === "multiple" && event.shiftKey) range(value, by)
    else if (event.ctrlKey || event.metaKey) flip(value, by)
    else if (!chosen.peek().has(value) || selected.peek().length > 1) only(value, by)
    else anchor = { value }
  }

  /** Sorts by a column: ascending, or the other way where it is sorted by it already. */
  function sortBy(column: string, by: ChangeDetails<DataGridSortChangeReason>) {
    const now = sort.peek()
    const direction =
      now?.column === column && now.direction === "ascending" ? "descending" : "ascending"
    setSort({ column, direction }, by)
  }

  /** Lets Tab leave the grid: the browser goes on from the grid, or from its last stop. */
  function tabOut(back: boolean, from: HTMLElement) {
    const root = rootElement
    if (!root) return
    leaving = true
    setTimeout(() => {
      leaving = false
    })
    if (back) return root.focus({ preventScroll: true })
    const last = tabbables(root).at(-1)
    if (last && last !== from) last.focus({ preventScroll: true })
  }

  function key(event: KeyboardEvent) {
    const root = rootElement
    const target = event.target as HTMLElement
    // A key in a popup a cell opened reaches the grid in React, which hands it up its own tree.
    if (event.defaultPrevented || !root || !root.contains(target)) return
    const cell = focus.cellOf(target)
    if (cell !== target) {
      // A control the cell holds has the keys: Escape and F2 give the cell its focus back,
      // unless a popup opened from inside the grid is open, whose Escape it is.
      const owner = cellAround(target)
      if (!owner || (event.key !== "Escape" && event.key !== "F2")) return
      if (event.key === "Escape" && layersFrom(root).length > 0) return
      event.preventDefault()
      owner.focus()
      return
    }
    const by = () => details("keyboard", event)
    if (event.key === "Tab") return tabOut(event.shiftKey, cell)
    const header = columns.get(cell)?.()
    const plain = !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey
    if (
      header?.sortable &&
      header.column !== undefined &&
      plain &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault()
      return sortBy(header.column, by())
    }
    if (event.key === "Enter" || event.key === "F2") {
      const first = controlsOf(cell)[0]
      if (!first) return
      event.preventDefault()
      return first.focus()
    }
    const row = rowOf(cell)
    const multiple = mode.peek() === "multiple"
    if (event.key === " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (mode.peek() === "none" || !choosable(row)) return
      event.preventDefault()
      return multiple && event.shiftKey ? range(row.value, by()) : flip(row.value, by())
    }
    if (
      multiple &&
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      !event.altKey &&
      event.key.toLowerCase() === "a"
    ) {
      event.preventDefault()
      return chooseAll(by())
    }
    if (multiple && event.shiftKey && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      // Focus moves a row, and the rows from the anchor to where it went are chosen.
      const to = focus.move(event)
      const there = to && to !== cell ? rowOf(to) : undefined
      if (!choosable(there)) return
      if (!anchor && choosable(row)) anchor = { value: row.value }
      return range(there.value, by())
    }
    focus.move(event)
  }

  // Whether every row in the page that can be chosen is: `some` where it cannot be counted
  // (a server, which draws the box before the rows).
  const coverage = computed<"none" | "some" | "all">(() => {
    structure.get()
    const now = chosen.get()
    const free = placed().filter(choosable)
    const held = free.filter((each) => now.has(each.value)).length
    if (free.length === 0) return now.size === 0 ? "none" : "some"
    return held === 0 ? "none" : held === free.length ? "all" : "some"
  })

  /** A cell's own part: a data cell, or a column's header. */
  function cellPart(role: string, options?: () => DataGridColumnOptions): Part {
    const own = signal<HTMLElement | undefined>(undefined)
    return {
      props: computed(() => {
        const element = own.get()
        const on = element !== undefined && active.get() === element
        const base = {
          role,
          tabindex: on ? "0" : "-1",
          "data-highlighted": flag(on && within.get()),
        }
        if (!options) return base
        const { column, sortable } = options()
        const now = sort.get()
        const sorted =
          column !== undefined && now !== null && now.column === column ? now.direction : undefined
        const pressable = Boolean(sortable) && column !== undefined
        return {
          ...base,
          "aria-sort": sorted,
          "data-sortable": flag(pressable),
          "data-sort-direction": sorted,
          onClick(event: MouseEvent) {
            const header = own.peek()
            if (!pressable || !header?.contains(event.target as Node)) return
            if (onControl(event.target, header)) return
            sortBy(column, details("column-press", event))
          },
        }
      }),
      attach(element) {
        own.set(element)
        cells.add(element)
        if (options) columns.set(element, options)
        const unregister = focus.register(element)
        changed()
        return () => {
          unregister()
          cells.delete(element)
          if (columns.get(element) === options) columns.delete(element)
          if (own.peek() === element) own.set(undefined)
          // The cell focus was on is leaving: whether focus is still in the grid is asked of
          // the page, since nothing says focus left an element that was taken out.
          if (active.peek() === element) {
            within.set(Boolean(rootElement?.contains(element.ownerDocument.activeElement)))
          }
          changed()
        }
      },
    }
  }

  const group: Part = {
    props: computed(() => ({ role: "rowgroup" })),
    attach: () => NOTHING,
  }

  return {
    selectedValue: selected,
    sort,
    setSelected,
    setSort,
    mount: () => NOTHING,
    root: {
      props: computed(() => {
        structure.get()
        const on = active.get()
        return {
          id,
          role: "grid",
          // The grid is the stop until a cell is, and again once that cell has left the page.
          tabindex: on?.isConnected ? "-1" : "0",
          "aria-multiselectable": mode.get() === "multiple" ? "true" : undefined,
          onFocus(event: FocusEvent) {
            const root = rootElement
            const target = event.target as HTMLElement
            if (leaving || !root || !root.contains(target)) return
            within.set(true)
            // Tab came to the grid itself: on to the active cell, or the first.
            if (target === root) return void entrance()?.focus()
            const cell = cellAround(target)
            if (!cell) return
            const from = event.relatedTarget as Node | null
            // Tab from outside onto a control a cell holds: the grid is one stop, its cell's.
            if (cell !== target && tabbing && !(from && root.contains(from))) {
              return void entrance()?.focus()
            }
            active.set(cell)
          },
          onBlur(event: FocusEvent) {
            const root = rootElement
            if (root?.contains(event.relatedTarget as Node | null)) return
            within.set(false)
            leaving = false
          },
          onKeyDown: key,
        }
      }),
      attach(element) {
        rootElement = element
        hear(element.ownerDocument)
        // Rows and cells taken out or moved without being drawn again are read again too.
        const view = element.ownerDocument.defaultView
        const observer = view ? new view.MutationObserver(changed) : undefined
        observer?.observe(element, { childList: true, subtree: true })
        changed()
        return () => {
          observer?.disconnect()
          if (rootElement === element) rootElement = undefined
          changed()
        }
      },
    },
    header: group,
    body: group,
    selectAll: {
      props: computed(() => {
        const now = coverage.get()
        const off = mode.get() !== "multiple"
        return {
          type: "button",
          role: "checkbox",
          "aria-checked": now === "all" ? "true" : now === "some" ? "mixed" : "false",
          "aria-disabled": off ? "true" : undefined,
          ...defaultLabel(labels.get()?.selectAll ?? "Select all"),
          "data-checked": flag(now === "all"),
          "data-unchecked": flag(now === "none"),
          "data-indeterminate": flag(now === "some"),
          "data-disabled": flag(off),
          onClick(event: MouseEvent) {
            if (off) return
            const by = details("select-all-press", event)
            if (coverage.peek() === "all") clearAll(by)
            else chooseAll(by)
          },
        }
      }),
      attach: () => NOTHING,
    },
    row(value, options = () => ({})) {
      const valued = value !== undefined
      const self: RowEntry<Value> = { value: value as Value, valued, options }
      const own = signal<HTMLElement | undefined>(undefined)
      const isChosen = computed(() => valued && chosen.get().has(value as Value))
      const choosing = computed(() => valued && mode.get() !== "none")
      return {
        selected: isChosen,
        root: {
          props: computed(() => {
            const off = Boolean(options().disabled)
            const asked = choosing.get()
            return {
              role: "row",
              "aria-selected": asked ? String(isChosen.get()) : undefined,
              "aria-disabled": off ? "true" : undefined,
              "data-selected": flag(asked && isChosen.get()),
              "data-disabled": flag(off),
              onClick(event: MouseEvent) {
                const element = own.peek()
                if (!asked || off || !element?.contains(event.target as Node)) return
                if (onControl(event.target, element)) return
                press(self, event)
              },
            }
          }),
          attach(element) {
            own.set(element)
            rows.set(element, self)
            changed()
            return () => {
              if (rows.get(element) === self) rows.delete(element)
              if (own.peek() === element) own.set(undefined)
              changed()
            }
          },
        },
        checkbox: {
          props: computed(() => {
            const off = !choosing.get() || Boolean(options().disabled)
            const on = isChosen.get()
            const named = valued ? labels.get()?.selectRow?.(value) : undefined
            return {
              type: "button",
              role: "checkbox",
              "aria-checked": String(on),
              "aria-disabled": off ? "true" : undefined,
              ...defaultLabel(named ?? "Select row"),
              "data-checked": flag(on),
              "data-unchecked": flag(!on),
              "data-disabled": flag(off),
              onClick(event: MouseEvent) {
                if (!off) flip(value as Value, details("checkbox-press", event))
              },
            }
          }),
          attach: () => NOTHING,
        },
      }
    },
    cell: () => cellPart("gridcell"),
    columnHeader: (options = () => ({})) => cellPart("columnheader", options),
  }
}
