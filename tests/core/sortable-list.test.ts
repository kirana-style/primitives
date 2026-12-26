import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import type { ChangeDetails } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { SORTABLE_LIST_SLOP, createSortableList } from "../../packages/core/src/sortable-list.ts"
import type { SortableListMove, SortableListProps } from "../../packages/core/src/sortable-list.ts"
import { find, focused, mount, style } from "./page.ts"

const NAMES = ["apple", "banana", "cherry", "damson"]
const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 30))

/**
 * A list of four rows 40px tall with 10px between them, drawn where each says (as a design
 * does), and its caller: it holds the order and puts an element where `onMove` says, a moment
 * later, as a framework does (`later: false`: at once, inside the callback).
 */
function sortable(
  given: Partial<SortableListProps> = {},
  {
    handles = false,
    dir,
    later = true,
    across = false,
    off = [],
  }: {
    handles?: boolean
    dir?: "rtl"
    later?: boolean
    across?: boolean
    /** The items that are disabled. */
    off?: string[]
  } = {}
) {
  style(`
    #list { display: flex; flex-direction: ${across ? "row" : "column"}; gap: 10px; width: ${across ? "auto" : "200px"}; padding: 0; margin: 0; }
    .row { box-sizing: border-box; height: 40px; width: ${across ? "60px" : "auto"}; display: flex; flex: none;
      translate: var(--sortable-list-item-offset-x, 0) var(--sortable-list-item-offset-y, 0); }`)
  const root = mount(`
    <button id="before">Before</button>
    <div id="list">${NAMES.map(
      (name) =>
        `<div id="${name}" class="row">${handles ? `<button id="${name}-handle" aria-label="Move ${name}">≡</button>` : ""}<span>${name}</span><input id="${name}-note" aria-label="Note" /></div>`
    ).join("")}</div>
    <div id="status"></div>
    <button id="after">After</button>`)
  if (dir) root.setAttribute("dir", dir)
  const list = find(root, "list")
  const moves: SortableListMove[] = []
  const reasons: string[] = []
  const props = signal<SortableListProps>({
    handle: handles,
    orientation: across ? "horizontal" : "vertical",
    onMove(move: SortableListMove, details: ChangeDetails) {
      moves.push(move)
      reasons.push(`${details.reason}:${details.source}`)
      if (details.canceled) return
      const put = () => {
        const element = find(root, String(move.value))
        const rest = [...list.children].filter((each) => each !== element)
        list.insertBefore(element, rest[move.to] ?? null)
      }
      if (later) queueMicrotask(put)
      else put()
    },
    ...given,
  })
  const made = createSortableList(props)
  onTestFinished(bind(list, made.list))
  onTestFinished(bind(find(root, "status"), made.status))
  for (const name of NAMES) {
    const item = made.item(() => ({ value: name, disabled: off.includes(name) }))
    onTestFinished(bind(find(root, name), item))
    if (handles) onTestFinished(bind(find(root, `${name}-handle`), item.handle))
  }
  const order = () => [...list.children].map((each) => each.id)
  const offset = (id: string, axis: "x" | "y" = across ? "x" : "y") =>
    find(root, id).style.getPropertyValue(`--sortable-list-item-offset-${axis}`)
  return { root, list, made, moves, reasons, order, offset, props }
}

const pointer = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: 1,
      pointerType: "mouse",
      bubbles: true,
      cancelable: true,
    })
  )

/** The middle of an element, where a press lands. */
function middle(element: Element) {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

describe("a sortable list", () => {
  it("is a list of items, each a stop for Tab where the whole item is dragged", () => {
    const { root, list } = sortable()
    expect(list.getAttribute("role")).toBe("list")
    expect(list.getAttribute("data-orientation")).toBe("vertical")
    expect(find(root, "apple").getAttribute("role")).toBe("listitem")
    expect(find(root, "apple").getAttribute("tabindex")).toBe("0")
    expect(find(root, "status").getAttribute("role")).toBe("status")
    expect(find(root, "status").getAttribute("aria-live")).toBe("polite")
  })

  it("is dragged by its handles alone where the root says so, the items no stops of their own", () => {
    const { root } = sortable({}, { handles: true })
    expect(find(root, "apple").hasAttribute("tabindex")).toBe(false)
    expect(find(root, "apple-handle").getAttribute("type")).toBe("button")
    expect(find(root, "apple-handle").getAttribute("data-orientation")).toBe("vertical")
  })

  it("names a handle after its item, in the page's words where it has its own", async () => {
    const root = mount(`
      <div id="list">
        <div id="a"><button id="a-handle">≡</button><span id="a-text">Write the post</span></div>
        <div id="b" aria-label="Draw the cover"><button id="b-handle">≡</button><span>Cover</span></div>
        <div id="c"><button id="c-handle">≡</button><span>Publish</span></div>
        <div id="d"><button id="d-handle" aria-label="Verschieben">≡</button><span>Share</span></div>
      </div>`)
    const label = signal<string | undefined>(undefined)
    const made = createSortableList(signal<SortableListProps>({ handle: true }))
    const name = (id: string) => find(root, `${id}-handle`).getAttribute("aria-label")
    // A server, with no page to read, has the label a caller gives.
    expect(made.item(() => ({ label: "Publish" })).handle.props.peek()["aria-label"]).toBe(
      "Move Publish"
    )
    expect(made.item(() => ({})).handle.props.peek()["aria-label"]).toBe("Move")
    onTestFinished(bind(find(root, "list"), made.list))
    for (const id of ["a", "b", "c", "d"]) {
      const item = made.item(() => ({ value: id, label: id === "c" ? label.get() : undefined }))
      // Some frameworks attach what is inside first.
      onTestFinished(bind(find(root, `${id}-handle`), item.handle))
      onTestFinished(bind(find(root, id), item))
    }
    expect(["a", "b", "c", "d"].map(name)).toEqual([
      "Move Write the post",
      "Move Draw the cover",
      "Move Publish",
      "Verschieben",
    ])
    // Renamed, by the page or by its caller.
    find(root, "a-text").textContent = "Rewrite the post"
    label.set("Publish it")
    await settled()
    expect(name("a")).toBe("Move Rewrite the post")
    expect(name("c")).toBe("Move Publish it")
  })

  it("words a handle's name in the page's language by labels, the handle's own winning", () => {
    const root = mount(`
      <div id="list">
        <div id="a"><button id="a-handle">≡</button><span>Écrire</span></div>
        <div id="b"><button id="b-handle" aria-label="Glisser">≡</button><span>Dessiner</span></div>
      </div>`)
    const props = signal<SortableListProps>({
      handle: true,
      labels: { handle: (item) => `Déplacer ${item}` },
    })
    const made = createSortableList(props)
    // A server that was given no label has no name to put in it.
    expect(made.item(() => ({})).handle.props.peek()["aria-label"]).toBe("Déplacer")
    onTestFinished(bind(find(root, "list"), made.list))
    for (const id of ["a", "b"]) {
      const item = made.item(() => ({ value: id }))
      onTestFinished(bind(find(root, id), item))
      onTestFinished(bind(find(root, `${id}-handle`), item.handle))
    }
    const name = (id: string) => find(root, `${id}-handle`).getAttribute("aria-label")
    expect(name("a")).toBe("Déplacer Écrire")
    expect(name("b")).toBe("Glisser")
    props.set({ handle: true })
    expect(name("a")).toBe("Move Écrire")
    expect(name("b")).toBe("Glisser")
  })

  it("says the keys on what takes them, in the page's words, and on nothing that cannot move", () => {
    const said = (root: HTMLElement, id: string) => find(root, id).getAttribute("aria-description")
    const whole = sortable({}, { off: ["cherry"] })
    expect(said(whole.root, "apple")).toBe(
      "Press Space or Enter to pick it up, then the arrow keys to move it."
    )
    expect(said(whole.root, "cherry")).toBe(null)
    whole.props.set({ ...whole.props.peek(), instructions: "Leertaste hebt es auf." })
    expect(said(whole.root, "apple")).toBe("Leertaste hebt es auf.")
    whole.props.set({ ...whole.props.peek(), instructions: "" })
    expect(said(whole.root, "apple")).toBe(null)
    for (const name of NAMES) find(whole.root, name).remove()

    const handled = sortable({}, { handles: true, off: ["cherry"] })
    expect(said(handled.root, "apple-handle")).toMatch(/^Press Space or Enter/)
    expect(said(handled.root, "apple")).toBe(null)
    expect(said(handled.root, "cherry-handle")).toBe(null)
  })

  it("is picked up by Space, moved by the arrows and dropped by Space, and tells the move", async () => {
    const { root, list, made, moves, reasons, order, offset } = sortable()
    find(root, "apple").focus()
    await press(" ")
    expect(made.dragging.peek()).toBe(true)
    expect(list.hasAttribute("data-dragging")).toBe(true)
    expect(find(root, "apple").hasAttribute("data-dragging")).toBe(true)
    await press("ArrowDown")
    await press("ArrowDown")
    // Two places on: drawn 100px down, the two it passed 50px up, the last where it lies.
    expect(offset("apple")).toBe("100px")
    expect(offset("banana")).toBe("-50px")
    expect(offset("cherry")).toBe("-50px")
    expect(offset("damson")).toBe("")
    expect(find(root, "cherry").hasAttribute("data-drop-target")).toBe(true)
    // Nothing in the page moved, and nothing was told.
    expect(order()).toEqual(NAMES)
    expect(moves).toEqual([])
    await press(" ")
    expect(moves).toEqual([{ value: "apple", from: 0, to: 2 }])
    expect(reasons).toEqual(["keyboard:keyboard"])
    expect(made.dragging.peek()).toBe(false)
    await settled()
    expect(order()).toEqual(["banana", "cherry", "apple", "damson"])
    // Drawn where it lies now.
    expect(offset("apple")).toBe("")
    expect(offset("banana")).toBe("")
    // The element moved, and focus with it.
    expect(focused()).toBe("apple")
  })

  it("goes to either end with Home and End, and no further than an end with the arrows", async () => {
    const { root, moves } = sortable()
    find(root, "banana").focus()
    await press("Enter")
    await press("ArrowUp")
    await press("ArrowUp")
    await press("End")
    await press("Enter")
    expect(moves).toEqual([{ value: "banana", from: 1, to: 3 }])
    await settled()
    find(root, "banana").focus()
    await press(" ")
    await press("Home")
    await press(" ")
    expect(moves.at(-1)).toEqual({ value: "banana", from: 3, to: 0 })
  })

  it("is put back by Escape, and by focus that leaves it, and nothing is told", async () => {
    const { root, made, moves, offset } = sortable()
    find(root, "apple").focus()
    await press(" ")
    await press("ArrowDown")
    await press("Escape")
    expect(made.dragging.peek()).toBe(false)
    expect(offset("apple")).toBe("")
    expect(offset("banana")).toBe("")
    await press(" ")
    await press("ArrowDown")
    await press("Tab")
    expect(made.dragging.peek()).toBe(false)
    expect(offset("apple")).toBe("")
    expect(moves).toEqual([])
  })

  it("keeps Escape from a dialog around it while an item is picked up", async () => {
    const { root } = sortable()
    let heard = 0
    const hear = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) heard++
    }
    document.addEventListener("keydown", hear)
    onTestFinished(() => document.removeEventListener("keydown", hear))
    find(root, "apple").focus()
    await press(" ")
    await press("Escape")
    expect(heard).toBe(0)
    await press("Escape")
    expect(heard).toBe(1)
  })

  it("says each step, in English or in the caller's words", async () => {
    const { root, made } = sortable()
    find(root, "apple").focus()
    await press(" ")
    expect(made.message.peek()).toBe(
      "Picked up apple, position 1 of 4. Use the arrow keys to move it, Space or Enter to drop it, Escape to put it back."
    )
    await press("ArrowDown")
    expect(made.message.peek()).toBe("apple, position 2 of 4.")
    await press(" ")
    expect(made.message.peek()).toBe("Dropped apple at position 2 of 4.")
    await settled()
    find(root, "damson").focus()
    await press(" ")
    await press("Escape")
    expect(made.message.peek()).toBe("damson put back at position 4 of 4.")

    const other = sortable({
      message: (step) =>
        step.type === "move" ? `${step.label} : ${step.to + 1} sur ${step.total}` : undefined,
    })
    find(other.root, "apple").focus()
    await press(" ")
    await press("ArrowDown")
    expect(other.made.message.peek()).toBe("apple : 2 sur 4")
    await press("Escape")
    // A step the caller left to the default.
    expect(other.made.message.peek()).toBe("apple put back at position 1 of 4.")
  })

  it("says the same words twice as two texts, so they are said again", async () => {
    const { root, made } = sortable({ message: () => "Moved" })
    find(root, "apple").focus()
    await press(" ")
    expect(made.message.peek()).toBe("Moved")
    await press("Escape")
    expect(made.message.peek()).not.toBe("Moved")
    expect(made.message.peek().startsWith("Moved")).toBe(true)
  })

  it("does not pick up a disabled item, by a key or a pointer, and the others move past it", async () => {
    const { root, made, moves, offset } = sortable({}, { off: ["cherry"] })
    expect(find(root, "cherry").hasAttribute("data-disabled")).toBe(true)
    expect(find(root, "cherry").hasAttribute("tabindex")).toBe(false)
    find(root, "cherry").dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }))
    expect(made.dragging.peek()).toBe(false)
    const at = middle(find(root, "cherry"))
    pointer(find(root, "cherry"), "pointerdown", at.x, at.y)
    pointer(document.body, "pointermove", at.x, at.y + 30)
    expect(made.dragging.peek()).toBe(false)
    pointer(document.body, "pointerup", at.x, at.y + 30)
    find(root, "apple").focus()
    await press(" ")
    await press("ArrowDown")
    await press("ArrowDown")
    expect(offset("cherry")).toBe("-50px")
    await press("Escape")
    expect(moves).toEqual([])
  })

  it("is disabled whole by the root's own disabled", () => {
    const { root, list, props } = sortable()
    props.set({ ...props.peek(), disabled: true })
    expect(find(root, "apple").hasAttribute("tabindex")).toBe(false)
    expect(find(root, "apple").hasAttribute("data-disabled")).toBe(true)
    expect(list.hasAttribute("data-disabled")).toBe(true)
  })

  it("follows a pointer past the slop, makes room, and tells the drop", async () => {
    const { root, list, made, moves, reasons, order, offset } = sortable()
    const from = middle(find(root, "apple"))
    pointer(find(root, "apple"), "pointerdown", from.x, from.y)
    pointer(find(root, "apple"), "pointermove", from.x, from.y + SORTABLE_LIST_SLOP - 1)
    expect(made.dragging.peek()).toBe(false)
    pointer(find(root, "apple"), "pointermove", from.x + 3, from.y + 30)
    expect(made.dragging.peek()).toBe(true)
    expect(list.hasAttribute("data-dragging")).toBe(true)
    // Under the pointer, both ways.
    expect(offset("apple", "y")).toBe("30px")
    expect(offset("apple", "x")).toBe("3px")
    // Its middle is not past banana's yet.
    expect(offset("banana")).toBe("")
    pointer(document.body, "pointermove", from.x, from.y + 60)
    // Now it is: banana makes room.
    expect(offset("banana")).toBe("-50px")
    expect(offset("cherry")).toBe("")
    pointer(document.body, "pointermove", from.x, from.y + 110)
    expect(offset("cherry")).toBe("-50px")
    expect(find(root, "cherry").hasAttribute("data-drop-target")).toBe(true)
    pointer(document.body, "pointerup", from.x, from.y + 110)
    expect(moves).toEqual([{ value: "apple", from: 0, to: 2 }])
    expect(reasons).toEqual(["drag:mouse"])
    await settled()
    expect(order()).toEqual(["banana", "cherry", "apple", "damson"])
    expect(offset("apple")).toBe("")
  })

  it("is heard from the press on, though the pointer leaves the item before the drag holds", () => {
    const { root, made } = sortable()
    const from = middle(find(root, "apple"))
    pointer(find(root, "apple"), "pointerdown", from.x, from.y)
    // Off the item and the list at once: a fast pointer.
    pointer(document.body, "pointermove", from.x + 300, from.y + 2)
    expect(made.dragging.peek()).toBe(true)
    pointer(document.body, "pointerup", from.x + 300, from.y + 2)
    expect(made.dragging.peek()).toBe(false)
  })

  it("lets a press that barely moves be a press, and swallows the click a drag ends with", async () => {
    const { root } = sortable()
    const clicks: string[] = []
    find(root, "apple").addEventListener("click", () => void clicks.push("apple"))
    await userEvent.click(find(root, "apple"))
    expect(clicks).toEqual(["apple"])
    const from = middle(find(root, "apple"))
    pointer(find(root, "apple"), "pointerdown", from.x, from.y)
    pointer(find(root, "apple"), "pointermove", from.x, from.y + 10)
    pointer(find(root, "apple"), "pointerup", from.x, from.y + 10)
    find(root, "apple").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
    expect(clicks).toEqual(["apple"])
  })

  it("leaves a press on the item's own field to the field, and drags by the handle", () => {
    const whole = sortable()
    const at = middle(find(whole.root, "apple-note"))
    pointer(find(whole.root, "apple-note"), "pointerdown", at.x, at.y)
    pointer(find(whole.root, "apple-note"), "pointermove", at.x, at.y + 30)
    expect(whole.made.dragging.peek()).toBe(false)
    pointer(find(whole.root, "apple-note"), "pointerup", at.x, at.y + 30)

    const handled = sortable({}, { handles: true })
    const text = middle(find(handled.root, "apple").querySelector("span")!)
    pointer(find(handled.root, "apple"), "pointerdown", text.x, text.y)
    pointer(find(handled.root, "apple"), "pointermove", text.x, text.y + 30)
    expect(handled.made.dragging.peek()).toBe(false)
    pointer(find(handled.root, "apple"), "pointerup", text.x, text.y + 30)
    const grip = middle(find(handled.root, "apple-handle"))
    pointer(find(handled.root, "apple-handle"), "pointerdown", grip.x, grip.y)
    pointer(find(handled.root, "apple-handle"), "pointermove", grip.x, grip.y + 30)
    expect(handled.made.dragging.peek()).toBe(true)
    expect(find(handled.root, "apple-handle").hasAttribute("data-dragging")).toBe(true)
    pointer(document.body, "pointerup", grip.x, grip.y + 30)
  })

  it("is put back by Escape while a pointer drags it, before a dialog around it hears Escape", () => {
    const { root, made, moves, offset } = sortable()
    let heard = 0
    const hear = (event: KeyboardEvent) => {
      if (!event.defaultPrevented) heard++
    }
    document.addEventListener("keydown", hear)
    onTestFinished(() => document.removeEventListener("keydown", hear))
    const from = middle(find(root, "apple"))
    pointer(find(root, "apple"), "pointerdown", from.x, from.y)
    pointer(document.body, "pointermove", from.x, from.y + 60)
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    )
    expect(made.dragging.peek()).toBe(false)
    expect(offset("apple")).toBe("")
    expect(heard).toBe(0)
    pointer(document.body, "pointerup", from.x, from.y + 60)
    expect(moves).toEqual([])
  })

  it("is dragged by the handle's keys, and focus stays on the handle as the item moves", async () => {
    const { root, moves } = sortable({}, { handles: true })
    find(root, "apple-handle").focus()
    await press(" ")
    await press("ArrowDown")
    await press(" ")
    expect(moves).toEqual([{ value: "apple", from: 0, to: 1 }])
    await settled()
    expect(focused()).toBe("apple-handle")
  })

  it("takes a move its caller makes at once, inside the callback", async () => {
    const { root, order, offset } = sortable({}, { later: false })
    find(root, "apple").focus()
    await press(" ")
    await press("ArrowDown")
    await press(" ")
    expect(order()).toEqual(["banana", "apple", "cherry", "damson"])
    // Drawn where it lies at once: no frame shows both the new order and the room made.
    expect(offset("apple")).toBe("")
    expect(offset("banana")).toBe("")
    await settled()
    expect(focused()).toBe("apple")
  })

  it("goes back where its caller refuses the move", async () => {
    const { root, made, order, offset } = sortable({
      onMove: (_move, details) => details.cancel(),
    })
    find(root, "apple").focus()
    await press(" ")
    await press("ArrowDown")
    await press(" ")
    expect(offset("apple")).toBe("")
    expect(made.message.peek()).toBe("apple put back at position 1 of 4.")
    await settled()
    expect(order()).toEqual(NAMES)
  })

  it("keeps each item where it is drawn while its caller answers, a task at most", async () => {
    const { root, offset } = sortable({ onMove: () => {} })
    const key = (name: string) =>
      find(root, "apple").dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })
      )
    key(" ")
    key("ArrowDown")
    key(" ")
    // Told, not answered yet: still drawn at its new place.
    expect(offset("apple")).toBe("50px")
    await settled()
    // A caller that never answers has refused: drawn where it lies.
    expect(offset("apple")).toBe("")
    expect(offset("banana")).toBe("")
  })

  it("follows the reading direction side by side", async () => {
    const { root, moves, offset } = sortable({}, { across: true, dir: "rtl" })
    find(root, "apple").focus()
    await press(" ")
    // Right to left, the next place is to the left.
    await press("ArrowLeft")
    expect(offset("apple", "x")).toBe("-70px")
    expect(offset("banana", "x")).toBe("70px")
    await press("ArrowRight")
    expect(offset("apple", "x")).toBe("")
    await press("ArrowLeft")
    await press(" ")
    expect(moves).toEqual([{ value: "apple", from: 0, to: 1 }])
  })

  it("moves a pointer's item to the place its middle is over, right to left", () => {
    const { root, made } = sortable({}, { across: true, dir: "rtl" })
    const from = middle(find(root, "apple"))
    pointer(find(root, "apple"), "pointerdown", from.x, from.y)
    // Leftwards, not yet past banana's middle, then past it.
    pointer(document.body, "pointermove", from.x - 40, from.y)
    expect(made.dragging.peek()).toBe(true)
    expect(find(root, "banana").hasAttribute("data-drop-target")).toBe(false)
    pointer(document.body, "pointermove", from.x - 80, from.y)
    expect(find(root, "banana").hasAttribute("data-drop-target")).toBe(true)
    pointer(document.body, "pointerup", from.x - 80, from.y)
  })
})
