import { directionOf } from "../direction.ts"
import type { Direction } from "../direction.ts"
import type { ReadonlySignal } from "../reactivity.ts"

/**
 * Moving through the cells of a grid by row and by column. The set is the cells that
 * registered, not a selector, so a grid drawn inside one of its own cells keeps its own; their
 * rows and their order are the page's, read when a key needs them.
 */
export interface GridFocus {
  /** Adds a cell to the set the keys move between. Returns the removal. */
  register(cell: HTMLElement): () => void
  /**
   * The cell an element stands in: itself, or the nearest registered cell around it, short of
   * another grid inside this one.
   */
  cellOf(target: EventTarget | null): HTMLElement | undefined
  /** The cells that can take focus, row by row, in the page's order, read now. */
  rows(): HTMLElement[][]
  /**
   * Where a key moves focus from the cell it was pressed in: an arrow a cell along (left and
   * right turned where the text runs right to left), Home and End to the row's ends, with Ctrl
   * (⌘) to the grid's, Page Up and Page Down by `pageSize` rows. At an edge it is the cell
   * itself: focus stays. `undefined` for any other key.
   */
  target(event: KeyboardEvent, from: HTMLElement): HTMLElement | undefined
  /**
   * Moves focus for one of those keys pressed on a cell, and says where it went; `undefined`
   * for any other key, and for a key pressed in a control a cell holds, which is the control's.
   */
  move(event: KeyboardEvent): HTMLElement | undefined
}

export interface GridFocusOptions {
  /** The grid's element, while it is in the page: where a cell's search stops. */
  root?: (() => HTMLElement | undefined) | undefined
  /** What a direction provider states; the cell's own direction without one. */
  direction?: ReadonlySignal<Direction> | undefined
  /** How many rows Page Up and Page Down move. Read at each key; 10 when left out. */
  pageSize?: (() => number | undefined) | undefined
}

const before = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

/** A cell's row: the nearest element around it that says it is one, or its parent. */
const rowOf = (cell: HTMLElement): Element | null =>
  cell.parentElement?.closest('[role="row"]') ?? cell.parentElement

/**
 * Arrow keys over a grid's cells, in two directions, as the WAI-ARIA grid pattern moves them.
 * One cell has focus; the caller decides which one is the stop for Tab.
 */
export function createGridFocus(options: GridFocusOptions = {}): GridFocus {
  const set = new Set<HTMLElement>()

  function rows(): HTMLElement[][] {
    const byRow = new Map<Element, HTMLElement[]>()
    for (const cell of set) {
      if (!cell.isConnected || cell.closest("[hidden]")) continue
      const row = rowOf(cell)
      if (!row) continue
      const along = byRow.get(row) ?? []
      along.push(cell)
      byRow.set(row, along)
    }
    return [...byRow.keys()].sort(before).map((row) => byRow.get(row)!.sort(before))
  }

  function cellOf(element: EventTarget | null): HTMLElement | undefined {
    const root = options.root?.()
    for (let at = element instanceof Element ? element : null; at; at = at.parentElement) {
      if (set.has(at as HTMLElement)) return at as HTMLElement
      // The grid's own edge, or another grid inside it: its cells are its own.
      if (at === root) return undefined
      const role = at.getAttribute("role")
      if (role === "grid" || role === "treegrid") return undefined
    }
    return undefined
  }

  function target(event: KeyboardEvent, from: HTMLElement): HTMLElement | undefined {
    if (event.altKey) return undefined
    const all = rows()
    const row = all.findIndex((cells) => cells.includes(from))
    if (row < 0) return undefined
    const cells = all[row]!
    const column = cells.indexOf(from)
    const wide = event.ctrlKey || event.metaKey
    const rtl = directionOf(from, options.direction) === "rtl"
    // The same column in another row, or that row's last cell where it is shorter.
    const down = (to: number) => {
      const there = all[Math.max(0, Math.min(all.length - 1, to))]!
      return there[Math.min(column, there.length - 1)]
    }
    const page = Math.max(1, options.pageSize?.() ?? 10)
    switch (event.key) {
      case "ArrowRight":
        return wide
          ? undefined
          : cells[Math.max(0, Math.min(cells.length - 1, column + (rtl ? -1 : 1)))]
      case "ArrowLeft":
        return wide
          ? undefined
          : cells[Math.max(0, Math.min(cells.length - 1, column + (rtl ? 1 : -1)))]
      case "ArrowDown":
        return wide ? undefined : down(row + 1)
      case "ArrowUp":
        return wide ? undefined : down(row - 1)
      case "PageDown":
        return down(row + page)
      case "PageUp":
        return down(row - page)
      case "Home":
        return wide ? all[0]![0] : cells[0]
      case "End":
        return wide ? all.at(-1)!.at(-1) : cells.at(-1)
      default:
        return undefined
    }
  }

  return {
    register(cell) {
      set.add(cell)
      return () => void set.delete(cell)
    },
    cellOf,
    rows,
    target,
    move(event) {
      const from = cellOf(event.target)
      if (!from || from !== event.target) return undefined
      const to = target(event, from)
      if (!to) return undefined
      event.preventDefault()
      if (to !== from) to.focus()
      return to
    },
  }
}
