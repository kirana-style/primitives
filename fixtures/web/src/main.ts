import "../../shared/styles.css"
import { JapaneseCalendar } from "@internationalized/date"
import { effect } from "@kirana-ui/core"
import type { Field } from "@kirana-ui/core/field"
import type { Tour } from "@kirana-ui/core/tour"
import "@kirana-ui/web"
import type {
  CarouselActions,
  HoverPopupActions,
  ChangeDetails,
  MenuActions,
  DialogActions,
  PopoverActions,
  MessageScrollerActions,
  NavigationMenuActions,
  Placed,
  SelectActions,
  AutocompleteActions,
  ComboboxActions,
  SortableListMessage,
  FieldActions,
  FormActions,
  SortableListMove,
} from "@kirana-ui/web"
import { toasterOf } from "@kirana-ui/web/toast"

// What the other fixtures keep in their framework's state: here, a few listeners.
const find = <T extends HTMLElement>(testid: string) =>
  document.querySelector<T>(`[data-testid="${testid}"]`)!

// A collapsible a caller holds: a button outside it toggles it.
const held = document.querySelector<HTMLElement & { open: boolean }>(
  'kui-collapsible[kui-id="c3"]'
)!
find("c3-outside").addEventListener("click", () => {
  held.open = !held.open
})

// A switch a caller holds, and what the caller heard.
document.querySelector('kui-switch[kui-id="w1"]')!.addEventListener("checked-change", (event) => {
  find("w1-output").textContent = (event as CustomEvent<{ checked: boolean }>).detail.checked
    ? "on"
    : "off"
})

const element = <T>(tag: string, id: string) =>
  document.querySelector<HTMLElement & T>(`${tag}[kui-id="${id}"]`)!

/** A component whose words are the page's: what each key names is the component's own. */
type Worded = { labels: Record<string, string | ((of: never, among: never) => string)> }

// A toggle whose caller refuses every change: the group around it keeps its value too.
document.addEventListener("pressed-change", (event) => {
  if ((event.target as Element).querySelector('[data-testid="tg2-kept"]')) event.preventDefault()
})

// A menu and a context menu moved and followed from outside their parts, through their handles.
const menuHandle: { current: MenuActions | null } = { current: null }
element<{ actionsRef: typeof menuHandle }>("kui-menu", "m9").actionsRef = menuHandle
find("m9-move").addEventListener("click", () => {
  const handle = menuHandle.current
  if (!handle) return
  handle.subscribe((state) => void (find("m9-state").textContent = state.open ? "open" : "closed"))
  handle.open()
})
const contextMenuHandle: { current: MenuActions | null } = { current: null }
element<{ actionsRef: typeof contextMenuHandle }>("kui-context-menu", "cm9").actionsRef =
  contextMenuHandle
find("cm9-move").addEventListener("click", () => {
  const handle = contextMenuHandle.current
  if (!handle) return
  handle.subscribe((state) => void (find("cm9-state").textContent = state.open ? "open" : "closed"))
  handle.open()
})
// Buttons that count.
let count = 0
for (const each of ["b1", "b3", "bl1"]) {
  find(each).addEventListener("click", () => {
    find("b1").textContent = `Count ${++count}`
  })
}
// A popover moved and followed from outside its parts, through its handle.
const popoverHandle: { current: PopoverActions | null } = { current: null }
element<{ actionsRef: typeof popoverHandle }>("kui-popover", "p9").actionsRef = popoverHandle
find("p9-move").addEventListener("click", () => {
  const handle = popoverHandle.current
  if (!handle) return
  handle.subscribe((state) => void (find("p9-state").textContent = state.open ? "open" : "closed"))
  handle.open()
})
// A tooltip taken out of the page, open or not.
find("h3-remove").addEventListener("click", () => element("kui-tooltip", "h3").remove())
// A combobox and an autocomplete moved and followed from outside their parts, through their handles.
const comboboxHandle: { current: ComboboxActions<string> | null } = { current: null }
element<{ actionsRef: typeof comboboxHandle }>("kui-combobox", "cb9").actionsRef = comboboxHandle
find("cb9-move").addEventListener("click", () => {
  const handle = comboboxHandle.current
  if (!handle) return
  handle.subscribe(
    (state) =>
      void (find("cb9-state").textContent =
        `${state.open ? "open" : "closed"}, ${state.value ?? "none"}, ${state.inputValue || "empty"}`)
  )
  handle.open()
})
const autocompleteHandle: { current: AutocompleteActions | null } = { current: null }
element<{ actionsRef: typeof autocompleteHandle }>("kui-autocomplete", "ac9").actionsRef =
  autocompleteHandle
find("ac9-move").addEventListener("click", () => {
  const handle = autocompleteHandle.current
  if (!handle) return
  handle.subscribe(
    (state) =>
      void (find("ac9-state").textContent =
        `${state.open ? "open" : "closed"}, ${state.value || "empty"}`)
  )
  handle.open()
})
// A submit button in a form: what the form heard.
let submits = 0
find("b4-form").addEventListener("submit", (event) => {
  event.preventDefault()
  find("b4").textContent = `Sent ${++submits}`
})
find("pr1-more").addEventListener("click", () => {
  element<{ value: number }>("kui-progress", "pr1").value = 100
})
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
const BROKEN = "data:image/png;base64,AAAA"
find("av-load").addEventListener("click", () => {
  const [first, second] = document.querySelectorAll<HTMLElement & { src: string }>("kui-avatar")
  first!.src = PIXEL
  second!.src = BROKEN
  // A picture kept in the page says its own address.
  find("av3-image").setAttribute("src", PIXEL)
})
document.querySelector("kui-avatar")!.addEventListener("loading-status-change", (event) => {
  find("av1-status").textContent = (event as CustomEvent<{ status: string }>).detail.status
})

// A tooltip and a hover card moved and followed from outside their parts, through their handles.
const tooltipHandle: { current: HoverPopupActions | null } = { current: null }
element<{ actionsRef: typeof tooltipHandle }>("kui-tooltip", "tt9").actionsRef = tooltipHandle
find("tt9-move").addEventListener("click", () => {
  const handle = tooltipHandle.current
  if (!handle) return
  handle.subscribe((state) => void (find("tt9-state").textContent = state.open ? "open" : "closed"))
  handle.open()
})
const hoverCardHandle: { current: HoverPopupActions | null } = { current: null }
element<{ actionsRef: typeof hoverCardHandle }>("kui-hover-card", "hc9").actionsRef =
  hoverCardHandle
find("hc9-move").addEventListener("click", () => {
  const handle = hoverCardHandle.current
  if (!handle) return
  handle.subscribe((state) => void (find("hc9-state").textContent = state.open ? "open" : "closed"))
  handle.open()
})
// A checkbox group a caller holds, and what the caller heard.
const toppings = element<{ value: string[] }>("kui-checkbox-group", "cg1")
toppings.addEventListener("value-change", (event) => {
  const { value } = (event as CustomEvent<{ value: string[] }>).detail
  toppings.value = value
  find("cg1-output").textContent = value.join(",")
})

// A range a caller holds.
const range = element<{ value: number[] }>("kui-slider", "sl2")
range.addEventListener("value-change", (event) => {
  const { value } = (event as CustomEvent<{ value: number[] }>).detail
  range.value = value
  find("sl2-output").textContent = value.join(",")
})

// A navigation menu moved and followed from outside its parts, through its handle.
const navigationHandle: { current: NavigationMenuActions<string> | null } = { current: null }
element<{ actionsRef: typeof navigationHandle }>("kui-navigation-menu", "nm9").actionsRef =
  navigationHandle
find("nm9-move").addEventListener("click", () => {
  const handle = navigationHandle.current
  if (!handle) return
  handle.subscribe(
    (state) =>
      void (find("nm9-state").textContent =
        `${state.open ? "open" : "closed"}, ${state.value ?? "none"}`)
  )
  handle.open("docs")
})
// A thumb the page takes away and puts back, before the others.
const lowest = find("sl5-low")
find("sl5-toggle").addEventListener("click", () => {
  if (lowest.isConnected) lowest.remove()
  else find("sl5-middle").before(lowest)
})

// A form: a check of the page's own, what a server refused, what was sent.
element<{ validate: unknown }>("kui-field", "fd2").validate = (value: string) =>
  value === "admin" ? "Taken" : null
const form = document.querySelector<HTMLElement & { errors: unknown }>("kui-form")!
form.addEventListener("form-submit", (event) => {
  find("f1-sent").textContent = JSON.stringify(
    (event as CustomEvent<{ values: unknown }>).detail.values
  )
})
find("f1-reject").addEventListener("click", () => {
  form.errors = { user: "Reserved" }
})
// A form and one of its fields checked and followed from outside, through their handles.
const fieldHandle: { current: FieldActions | null } = { current: null }
element<{ actionsRef: typeof fieldHandle }>("kui-field", "fd9-email").actionsRef = fieldHandle
find("fd9-move").addEventListener("click", () => {
  const handle = fieldHandle.current
  if (!handle) return
  handle.subscribe(
    (state) =>
      void (find("fd9-state").textContent =
        `${state.valid}, ${state.errors.length}, ${state.dirty}`)
  )
  void handle.validate()
})
const formHandle: { current: FormActions | null } = { current: null }
element<{ actionsRef: typeof formHandle }>("kui-form", "fm9").actionsRef = formHandle
find("fm9-move").addEventListener("click", () => {
  const handle = formHandle.current
  if (!handle) return
  handle.subscribe(
    (state) =>
      void (find("fm9-state").textContent =
        `${state.valid}, ${Object.keys(state.errors).join(" ") || "none"}, ${state.dirty}`)
  )
  void handle.validate()
})
// What no part draws is read from the component itself.
void customElements.whenDefined("kui-field").then(() => {
  const { controller } = element<{ controller: Field }>("kui-field", "fd1")
  effect(() => {
    const { valid } = controller.validity.get()
    find("fd1-validity").textContent = valid === null ? "unchecked" : valid ? "valid" : "invalid"
  })
})

// What a caller heard: a list's and a group's values.
const heard = (tag: string, id: string | undefined, output: string) =>
  document
    .querySelector(id ? `${tag}[kui-id="${id}"]` : tag)!
    .addEventListener("value-change", (event) => {
      if (event.target !== event.currentTarget) return
      find(output).textContent = (event as CustomEvent<{ value: string[] }>).detail.value.join(",")
    })
heard("kui-listbox", "lb1", "lb1-output")
heard("kui-toggle-group", undefined, "tg1-output")
// A picture 160 wide: a row of three is wider than its scroll area once they have loaded.
const WIDE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='40'%3E%3C/svg%3E"
find("sa2-load").addEventListener("click", () => {
  for (const each of [1, 2, 3]) find<HTMLImageElement>(`sa2-picture-${each}`).src = WIDE
})
find("sa1-grow").addEventListener("click", () => {
  const box = find("sa1-box")
  box.className = box.className === "scroll-tall" ? "scroll-short" : "scroll-tall"
})

// A menu's items do what the page says, which hears them wherever they are drawn.
let action = "none"
let view = "list"
const said = () => (find("mn1-output").textContent = `${action} ${view}`)
const ACTIONS: Record<string, string> = {
  "mn1-new": "new",
  "mn1-print": "print",
  "mn1s-mail": "mail",
  "mn1s-link": "link",
}
document.addEventListener("click", (event) => {
  const pressed = (event.target as Element)
    .closest("[kui-part='popup'] [kui-part='item']")
    ?.getAttribute("data-testid")
  if (!pressed) return
  if (ACTIONS[pressed]) {
    action = ACTIONS[pressed]
    said()
  }
  if (/^(cm1|mb1[a-z]+)-/.test(pressed)) find("mb1-output").textContent = pressed
})
document.addEventListener("value-change", (event) => {
  if ((event.target as Element).getAttribute("data-testid") !== "mn1-views") return
  view = (event as CustomEvent<{ value: string }>).detail.value
  said()
})

// What a caller heard of one value: a select's, a combobox's, a number's, a place's.
const one = (tag: string, id: string, output: string, none = "none") =>
  element(tag, id).addEventListener("value-change", (event) => {
    if (event.target !== event.currentTarget) return
    find(output).textContent = String(
      (event as CustomEvent<{ value: unknown }>).detail.value ?? none
    )
  })
one("kui-select", "s1", "s1-output")
// Several values a caller holds, and labels by value given as a property.
element("kui-select", "sm1").addEventListener("values-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("sm1-output").textContent =
    (event as CustomEvent<{ values: string[] }>).detail.values.join(",") || "none"
})
const SIZES = { s: "Small", m: "Medium", l: "Large" }
for (const each of ["sm2", "sm3"]) {
  element<{ items: Record<string, string> }>("kui-select", each).items = SIZES
}
one("kui-combobox", "cb1", "cb1-output")
// The item the reader is on, previewed as it moves.
const previewed = (tag: "kui-autocomplete" | "kui-combobox", id: string) =>
  element(tag, id).addEventListener("highlighted-value-change", (event) => {
    if (event.target !== event.currentTarget) return
    find(`${id}-lit`).textContent =
      (event as CustomEvent<{ highlightedValue: string | null }>).detail.highlightedValue ?? "none"
  })
previewed("kui-combobox", "cb1")
one("kui-combobox", "pl3", "pl3-output")
// A combobox's items as data, in groups: the combobox filters them, and a collection draws them.
const PANTRY = [
  {
    value: "Fruits",
    items: [
      { value: "apple", label: "Apple" },
      { value: "apricot", label: "Apricot" },
      { value: "banana", label: "Banana", disabled: true },
    ],
  },
  {
    value: "Roots",
    items: [
      { value: "beet", label: "Beet" },
      { value: "carrot", label: "Carrot" },
    ],
  },
]
const BERRIES = [
  { value: "blackberry", label: "Blackberry" },
  { value: "blueberry", label: "Blueberry" },
  { value: "cherry", label: "Cherry" },
]
const pantry = element<{ items: typeof PANTRY }>("kui-combobox", "cd1")
pantry.items = PANTRY
// What a status says of the pantry for what was typed: how many of its items hold the text.
pantry.addEventListener("input-value-change", (event) => {
  if (event.target !== event.currentTarget) return
  const text = (event as CustomEvent<{ inputValue: string }>).detail.inputValue
  const all = PANTRY.flatMap((each) => each.items)
  find("cd1-status").textContent =
    text === ""
      ? ""
      : `${all.filter((each) => each.label.toLowerCase().includes(text.toLowerCase())).length} left`
})
// Values named by what the caller says of them: a custom element's values are text, so the
// codes are named here as the other pages name their objects.
const CITY_NAMES: Record<string, string> = { osl: "Oslo", osa: "Osaka", par: "Paris" }
for (const [tag, id] of [
  ["kui-select", "sm4"],
  ["kui-combobox", "cd3"],
]) {
  element<{ itemToStringLabel: (code: string) => string }>(tag!, id!).itemToStringLabel = (code) =>
    CITY_NAMES[code] ?? code
}
const berries = element<{ items: typeof BERRIES; readOnly: boolean }>("kui-combobox", "cd2")
berries.items = BERRIES
find("cd2-unlock").addEventListener("click", () => {
  berries.readOnly = false
})
// A popover placed against another element, and against a second one while it is open: its
// button is in the popup, which is out of the page while closed, so the page hears it.
document.addEventListener("click", (event) => {
  const move = (event.target as Element).closest('[data-testid="pl2-move"]')
  const positioner = move?.closest('[kui-part="positioner"]')
  if (!positioner) return
  const now = positioner.getAttribute("kui-anchor")
  positioner.setAttribute("kui-anchor", now === "pl2-first" ? "pl2-second" : "pl2-first")
})
// What no attribute can say of a positioner: a gap as tall as the anchor, a padding a side.
element<Placed>("kui-popover", "pm3").positioning = {
  sideOffset: ({ anchor }) => anchor.height,
  collisionPadding: { left: 12, right: 12 },
  collisionAvoidance: { side: "none" },
}
one("kui-number-field", "nf1", "nf1-output", "null")
element<Worded>("kui-number-field", "nf1").labels = {
  increment: "Augmenter",
  decrement: "Diminuer",
}
one("kui-autocomplete", "ac1", "ac1-output")
previewed("kui-autocomplete", "ac1")

let outside = 0
find("mm1-outside").addEventListener("click", () => {
  find("mm1-output").textContent = String(++outside)
})
element("kui-otp", "otp1").addEventListener("value-complete", (event) => {
  find("otp1-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
element("kui-resizable", "rs1").addEventListener("sizes-change", (event) => {
  find("rs1-output").textContent = (event as CustomEvent<{ sizes: number[] }>).detail.sizes
    .map(Math.round)
    .join(",")
})
// A group's actions are its controller's: `collapse(id)`, `expand(id)`, `resize(id, size)`.
const split = element<Pick<HTMLElementTagNameMap["kui-resizable"], "controller">>(
  "kui-resizable",
  "rs2"
)
split.addEventListener("layout-change", (event) => {
  find("rs2-output").textContent = Object.entries(
    (event as CustomEvent<{ layout: Record<string, number> }>).detail.layout
  )
    .map(([key, share]) => `${key}:${Math.round(share)}`)
    .join(",")
})
find("rs2-side").addEventListener("panel-resize", (event) => {
  find("rs2-side-size").textContent = String(
    Math.round((event as CustomEvent<{ size: number }>).detail.size)
  )
})
find("rs2-collapse").addEventListener("click", () => split.controller?.collapse("rs2-side"))
find("rs2-resize").addEventListener("click", () => split.controller?.resize("rs2-side", "120px"))
find("f2-submit")
  .closest("kui-form")!
  .addEventListener("form-submit", (event) => {
    find("f2-sent").textContent = JSON.stringify(
      (event as CustomEvent<{ values: unknown }>).detail.values
    )
  })

element<Worded>("kui-carousel", "cr1").labels = {
  roleDescription: "carrousel",
  itemRoleDescription: "diapositive",
}
element("kui-carousel", "cr1").addEventListener("index-change", (event) => {
  find("cr1-output").textContent = String((event as CustomEvent<{ index: number }>).detail.index)
})
// The turning carousel: played and paused by a button outside it, and what it says of
// itself read from its controller's state.
const turning = document.querySelector<HTMLElementTagNameMap["kui-carousel"]>(
  'kui-carousel[kui-id="cr2"]'
)!
const turned = () => {
  const state = turning.controller?.state.peek()
  if (!state) return
  find("cr2-play").textContent = state.playing ? "Pause" : "Play"
  const last = state.atEnd ? ", the last" : ""
  find("cr2-state").textContent =
    `${state.index + 1} of ${state.count}${last}${state.playing ? ", playing" : ""}`
  const both = state.canPrevious && state.canNext ? " and " : ""
  find("cr2-ways").textContent =
    `${state.canPrevious ? "back" : ""}${both}${state.canNext ? "on" : ""}`
}
find("cr2-play").addEventListener("click", () => {
  turning.playing = !turning.playing
  turned()
})
const turnings: { current: CarouselActions | null } = { current: null }
turning.actionsRef = turnings
find("cr2-first").addEventListener("click", () => turnings.current?.goTo(0))
find("cr2-follow").addEventListener("click", () => {
  const carousel = turnings.current
  if (!carousel) return
  find("cr2-followed").textContent = String(carousel.state().index + 1)
  carousel.subscribe((state) => {
    find("cr2-followed").textContent = String(state.index + 1)
  })
})

// Components followed from outside their parts, through their handles.
const dialogHandle: { current: DialogActions | null } = { current: null }
const selectHandle: { current: SelectActions<string> | null } = { current: null }
element<{ actionsRef: typeof dialogHandle }>("kui-dialog", "hd5").actionsRef = dialogHandle
element<{ actionsRef: typeof selectHandle }>("kui-select", "hs5").actionsRef = selectHandle
find("hd5-open").addEventListener("click", () => dialogHandle.current?.open())
find("hs5-open").addEventListener("click", () => selectHandle.current?.open())
find("hc-follow").addEventListener("click", () => {
  const dialog = dialogHandle.current
  const select = selectHandle.current
  if (!dialog || !select) return
  const sayDialog = (state: { open: boolean }) => {
    find("hd5-state").textContent = state.open ? "open" : "closed"
  }
  const saySelect = (state: { open: boolean; value: string | null }) => {
    find("hs5-state").textContent = `${state.open ? "open" : "closed"}, ${state.value ?? "none"}`
  }
  sayDialog(dialog.state())
  saySelect(select.state())
  dialog.subscribe(sayDialog)
  select.subscribe(saySelect)
})
void customElements.whenDefined("kui-carousel").then(() => {
  turning.controller?.state.subscribe(turned)
  turned()
})
element("kui-drawer", "dw1").addEventListener("open-change", (event) => {
  const { open, details } = (event as CustomEvent<{ open: boolean; details: { reason: string } }>)
    .detail
  find("dw1-output").textContent = open ? "open" : details.reason
})
element("kui-drawer", "dw2").addEventListener("snap-point-change", (event) => {
  find("dw2-output").textContent = String(
    (event as CustomEvent<{ snapPoint: number | string }>).detail.snapPoint
  )
})
// The conversation's rows, added as each button of the fixture says: a message, a question that
// begins a turn (an anchor) with its answer, and the history loaded above.
const counts: Record<string, number> = { m: 8, q: 0, e: 0 }
const line = (id: string, text: string, anchor = false) => {
  const row = document.createElement("div")
  row.setAttribute("kui-part", "item")
  row.setAttribute("kui-value", id)
  if (anchor) row.setAttribute("kui-anchor", "")
  row.className = "chat-line"
  row.dataset.testid = `ms1-${id}`
  row.textContent = text
  return row
}
find("ms1-add").addEventListener("click", () => {
  const at = ++counts.m!
  find("ms1-content").append(line(`m${at}`, `Message ${at}`))
})
find("ms1-ask").addEventListener("click", () => {
  const at = ++counts.q!
  find("ms1-content").append(line(`q${at}`, `Question ${at}`, true), line(`a${at}`, `Answer ${at}`))
})
// The way the first button goes, switched by the page: the button follows its attribute.
find("ms1-turn").addEventListener("click", () => {
  const first = find("ms1-first")
  first.setAttribute(
    "kui-direction",
    first.getAttribute("kui-direction") === "top" ? "bottom" : "top"
  )
})
find("ms1-older").addEventListener("click", () => {
  const at = counts.e!
  counts.e = at + 3
  find("ms1-content").prepend(
    ...[1, 2, 3].map((each) => line(`e${at + each}`, `Earlier ${at + each}`))
  )
})
const chat = element<Worded & { actionsRef?: { current: MessageScrollerActions | null } }>(
  "kui-message-scroller",
  "ms1"
)
// Its actions, written into the page's own object once it has begun.
const chatActions: { current: MessageScrollerActions | null } = { current: null }
chat.actionsRef = chatActions
chat.labels = { viewport: "Discussion" }
find("ms1-goto").addEventListener("click", () => chatActions.current?.scrollToItem("m3"))
find("ms1-show").addEventListener("click", () =>
  chatActions.current?.scrollToItem("m5", { block: "end", behavior: "instant" })
)
// The turn the reader is in, as a control beside the conversation reads it.
chat.addEventListener("current-item-change", (event) => {
  find("ms1-current").textContent =
    (event as CustomEvent<{ value: string | null }>).detail.value ?? "none"
})
// Where it is, as a control beside it reads it: told by its two events.
const ends = { atTop: false, atBottom: true }
const where = (event: Event) => {
  Object.assign(ends, (event as CustomEvent<Partial<typeof ends>>).detail)
  const { atTop, atBottom } = ends
  find("ms1-where").textContent =
    atTop && atBottom ? "both" : atTop ? "top" : atBottom ? "bottom" : "middle"
}
chat.addEventListener("at-top-change", where)
chat.addEventListener("at-bottom-change", where)
document.querySelector("kui-input")!.addEventListener("value-change", (event) => {
  find("in1-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
element("kui-command", "cm1").addEventListener("select", (event) => {
  find("cm1-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
// A command whose caller holds the highlight, with items that hear their own choosing.
const held2 = element<{ highlightedValue: string | null }>("kui-command", "cm2")
held2.addEventListener("highlighted-value-change", (event) => {
  const value = (event as CustomEvent<{ highlightedValue: string | null }>).detail.highlightedValue
  find("cm2-lit").textContent = value ?? "none"
})
const holdHighlight = (value: string | null) => {
  held2.highlightedValue = value
  find("cm2-lit").textContent = value ?? "none"
}
find("cm2-none").addEventListener("click", () => holdHighlight(null))
find("cm2-gamma-button").addEventListener("click", () => holdHighlight("gamma"))
held2.addEventListener("select", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail
  find("cm2-output").textContent += ` root:${value}`
})
for (const each of ["cm2-alpha", "cm2-beta", "cm2-create"]) {
  find(each).addEventListener("select", (event) => {
    find("cm2-output").textContent =
      `item:${(event as CustomEvent<{ value: string }>).detail.value}`
  })
}

// Toasts are added from anywhere in the page: to the toaster the element draws.
const toaster = toasterOf(element("kui-toast", "ts1"))
find("ts1-add").addEventListener("click", () => {
  toaster.add({ title: "Saved", description: "Your changes are kept.", type: "success" })
})
find("ts1-brief").addEventListener("click", () => {
  toaster.add({ title: "Gone soon", duration: 300 })
})
find("ts1-undo").addEventListener("click", () => {
  toaster.add({
    title: "Deleted",
    action: { label: "Undo", onAction: () => void (find("ts1-output").textContent = "undone") },
  })
})
find("ts2-add").addEventListener("click", () => {
  toaster.add({ title: "Up here", placement: "top" })
})
find("ts1-alert").addEventListener("click", () => {
  toaster.add({ title: "Connection lost", type: "error", priority: "assertive" })
})
one("kui-calendar", "cal1", "cal1-output")
// Two months and a range, written out whole; several days; the month its caller holds.
element("kui-calendar", "cal2").addEventListener("value-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("cal2-output").textContent = JSON.stringify(
    (event as CustomEvent<{ value: unknown }>).detail.value
  )
})
one("kui-calendar", "cal3", "cal3-output")
const shownMonth = element<{ month: string }>("kui-calendar", "cal4")
shownMonth.addEventListener("month-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("cal4-output").textContent = (event as CustomEvent<{ month: string }>).detail.month
})
find("cal4-jump").addEventListener("click", () => {
  shownMonth.month = "2030-12-01"
  find("cal4-output").textContent = "2030-12-01"
})
one("kui-date-field", "df1", "df1-output", "null")
one("kui-date-picker", "dk1", "dk1-output", "null")
// A date field typed in a calendar of eras, and a range picked whole: written out as it is.
element<{ calendarSystem: unknown }>("kui-date-field", "df2").calendarSystem =
  new JapaneseCalendar()
one("kui-date-field", "df2", "df2-output", "null")
element("kui-date-picker", "dk2").addEventListener("value-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("dk2-output").textContent = JSON.stringify(
    (event as CustomEvent<{ value: unknown }>).detail.value
  )
})
// A month picker in a field, every August out of reach; a range of months, written out whole.
element<{ isMonthUnavailable: (month: string) => boolean }>(
  "kui-month-picker",
  "mp1"
).isMonthUnavailable = (month) => month.endsWith("-08-01")
one("kui-month-picker", "mp1", "mp1-output", "null")
element("kui-month-picker", "mp2").addEventListener("value-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("mp2-output").textContent = JSON.stringify(
    (event as CustomEvent<{ value: unknown }>).detail.value
  )
})
// A year picker in a field, 2023 out of reach; a range of years, written out whole.
element<{ isYearUnavailable: (year: string) => boolean }>(
  "kui-year-picker",
  "yp1"
).isYearUnavailable = (year) => year === "2023-01-01"
one("kui-year-picker", "yp1", "yp1-output", "null")
element("kui-year-picker", "yp2").addEventListener("value-change", (event) => {
  if (event.target !== event.currentTarget) return
  find("yp2-output").textContent = JSON.stringify(
    (event as CustomEvent<{ value: unknown }>).detail.value
  )
})
element<Worded>("kui-pagination", "pg1").labels = {
  previous: "Page précédente",
  next: "Page suivante",
  page: (page: number) => `Aller à la page ${page}`,
}
element("kui-pagination", "pg1").addEventListener("page-change", (event) => {
  find("pg1-output").textContent = String((event as CustomEvent<{ page: number }>).detail.page)
})

// What the callers of the "editing" section heard: a rating, steps, a text, a password shown.
element<Worded>("kui-rating", "rt1").labels = {
  item: (value: number, among: number) => `${value} sur ${among}`,
}
element("kui-rating", "rt1").addEventListener("value-change", (event) => {
  find("rt1-output").textContent = String((event as CustomEvent<{ value: number }>).detail.value)
})
element("kui-steps", "st1").addEventListener("step-change", (event) => {
  find("st1-output").textContent = String((event as CustomEvent<{ step: number }>).detail.step)
})
element("kui-editable", "ed1").addEventListener("value-change", (event) => {
  find("ed1-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
document.querySelector("kui-password-input")!.addEventListener("visible-change", (event) => {
  const { visible } = (event as CustomEvent<{ visible: boolean }>).detail
  find("pw1-output").textContent = String(visible)
  // What the other pages draw from the indicator's state, which a plain page writes itself.
  find("pw1-indicator").textContent = visible ? "shown" : "hidden"
})

// What the callers of the "tagging" section heard: tags, what was refused, files, a time.
element<Worded>("kui-tags-input", "ti1").labels = {
  remove: (tag: string) => `Retirer ${tag}`,
  edit: (tag: string) => `Modifier ${tag}`,
}
element("kui-tags-input", "ti1").addEventListener("value-change", (event) => {
  find("ti1-output").textContent = (event as CustomEvent<{ value: string[] }>).detail.value.join(
    ","
  )
})
element("kui-tags-input", "ti1").addEventListener("value-invalid", (event) => {
  const { text, reason } = (event as CustomEvent<{ text: string; reason: string }>).detail
  find("ti1-refused").textContent = `${text}:${reason}`
})
const upload = element<Worded>("kui-file-upload", "fu1")
upload.labels = { remove: (name: string) => `Retirer ${name}` }
upload.addEventListener("files-change", (event) => {
  find("fu1-output").textContent = (event as CustomEvent<{ files: File[] }>).detail.files
    .map((each) => each.name)
    .join(",")
})
upload.addEventListener("files-reject", (event) => {
  find("fu1-rejected").textContent = (
    event as CustomEvent<{ rejections: { file: File; reasons: string[] }[] }>
  ).detail.rejections
    .map((each) => `${each.file.name}:${each.reasons.join("+")}`)
    .join(",")
})
element("kui-time-field", "tm1").addEventListener("value-change", (event) => {
  find("tm1-output").textContent = String(
    (event as CustomEvent<{ value: string | null }>).detail.value
  )
})

// What the callers of the "exploring" section heard: a tree, a colour, a tour.
const tree = element("kui-tree", "tr1")
tree.addEventListener("expanded-change", (event) => {
  find("tr1-expanded").textContent = (
    event as CustomEvent<{ expandedValue: string[] }>
  ).detail.expandedValue.join(",")
})
tree.addEventListener("selected-change", (event) => {
  find("tr1-selected").textContent = (
    event as CustomEvent<{ selectedValue: string[] }>
  ).detail.selectedValue.join(",")
})
const picker = element<Worded>("kui-color-picker", "pk1")
picker.labels = { areaRoleDescription: "curseur 2D" }
picker.addEventListener("value-change", (event) => {
  find("pk1-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
picker.addEventListener("value-committed", (event) => {
  find("pk1-committed").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
picker.addEventListener("format-change", (event) => {
  find("pk1-written").textContent = (event as CustomEvent<{ format: string }>).detail.format
})
// A tour's steps: what each says is the page's own, kept beside the step. One is about an element
// of its own section, one about another section's, and the last about none.
interface PageStep {
  id: string
  target?: string
  title: string
  body: string
}
const TOUR: PageStep[] = [
  { id: "files", target: '[data-testid="tr1"]', title: "Files", body: "Documents and music." },
  { id: "stars", target: '[data-testid="rt1"]', title: "Stars", body: "How much it was liked." },
  { id: "done", title: "All set", body: "That is the whole page." },
]
// The page holds whether the tour is open, as the other fixtures' state does.
const tour = element<{ steps: PageStep[]; open: boolean; controller: Tour<PageStep> }>(
  "kui-tour",
  "tu1"
)
tour.steps = TOUR
tour.open = false
const touring = (open: boolean) => {
  tour.open = open
  find("tu1-output").textContent = String(open)
}
find("tu1-open").addEventListener("click", () => touring(true))
tour.addEventListener("open-change", (event) => {
  touring((event as CustomEvent<{ open: boolean }>).detail.open)
})
tour.addEventListener("step-change", (event) => {
  find("tu1-step").textContent = String((event as CustomEvent<{ step: number }>).detail.step)
})
// What a step says is written by the page from the step shown. Its popup is out of the page
// while it is closed, so it is looked for each time, once it has been put back.
void customElements.whenDefined("kui-tour").then(() => {
  const { controller } = tour
  effect(() => {
    const step = controller.shown.get()
    const current = controller.current.get()
    const total = controller.total.get()
    if (!controller.mounted.get()) return
    queueMicrotask(() => {
      const written = (testid: string, text: string) => {
        const at = document.querySelector(`[data-testid="${testid}"]`)
        if (at && at.textContent !== text) at.textContent = text
      }
      written("tu1-title", step?.title ?? "")
      written("tu1-description", step?.body ?? "")
      written("tu1-count", `${current} of ${total}`)
      written("tu1-next", current === total ? "Done" : "Next")
    })
  })
})

// What the callers of the "segmented" section heard: a view chosen, an alignment held, a form
// sent with a density.
one("kui-segmented-control", "sg1", "sg1-output")
const aligned = element("kui-segmented-control", "sg2")
one("kui-segmented-control", "sg2", "sg2-output")
find("sg2-set").addEventListener("click", () => {
  aligned.setAttribute("value", "bottom")
  find("sg2-output").textContent = "bottom"
})
find("sg3-form")
  .closest("kui-form")!
  .addEventListener("form-submit", (event) => {
    find("sg3-sent").textContent = JSON.stringify(
      (event as CustomEvent<{ values: unknown }>).detail.values
    )
  })

// The sortable lists: the page holds the order, and moves an item where it is told.
for (const id of ["so1", "so2"]) {
  element("kui-sortable-list", id).addEventListener("move", (event) => {
    const { move, details } = (
      event as CustomEvent<{ move: SortableListMove; details: ChangeDetails }>
    ).detail
    const list = find(id)
    const items = () => [...list.querySelectorAll<HTMLElement>(':scope > [kui-part="item"]')]
    const moved = items()[move.from]!
    const rest = items().filter((each) => each !== moved)
    list.insertBefore(moved, rest[move.to] ?? null)
    find(`${id}-order`).textContent = items()
      .map((each) => each.getAttribute("kui-value"))
      .join(",")
    if (id === "so1")
      find("so1-moved").textContent =
        `${String(move.value)}:${move.from}>${move.to}:${details.source}`
  })
}
// The second list's words for a drop; the other steps keep the default.
element<{ message: (step: SortableListMessage) => string | undefined }>(
  "kui-sortable-list",
  "so2"
).message = (step) =>
  step.type === "drop" ? `${step.label}: ${step.to + 1} / ${step.total}` : undefined

// What the caller of the "grid" section heard, and the rows it draws in the order asked for.
element<Worded>("kui-sortable-list", "so2").labels = {
  handle: (item: string) => `Déplacer ${item}`,
}
const grid = element<Worded>("kui-data-grid", "dg1")
grid.labels = {
  selectAll: "Tout choisir",
  selectRow: (file: string) => `Choisir ${file}`,
}
grid.addEventListener("selected-change", (event) => {
  find("dg1-selected").textContent = (
    event as CustomEvent<{ selectedValue: string[] }>
  ).detail.selectedValue.join(",")
})
const FILES = [
  { id: "notes", name: "Notes", size: 4 },
  { id: "budget", name: "Budget", size: 12 },
  { id: "archive", name: "Archive", size: 30 },
  { id: "photo", name: "Photo", size: 8 },
]
grid.addEventListener("sort-change", (event) => {
  const { sort } = (event as CustomEvent<{ sort: { column: string; direction: string } }>).detail
  find("dg1-sort").textContent = `${sort.column} ${sort.direction}`
  const way = sort.direction === "ascending" ? 1 : -1
  const order = [...FILES].sort((a, b) =>
    sort.column === "size" ? (a.size - b.size) * way : (a.name < b.name ? -1 : 1) * way
  )
  // Each row is moved to its place; a row already there is left where it is.
  const body = find("dg1-body")
  order.forEach((file, at) => {
    const row = find(`dg1-${file.id}`)
    if (body.children[at] !== row) body.insertBefore(row, body.children[at] ?? null)
  })
})
for (const file of FILES) {
  find(`dg1-${file.id}-button`).addEventListener("click", () => {
    find("dg1-opened").textContent = file.id
  })
}

// What the trigger menus' callers keep: the text area's text, and what each told.
const mentions = element("kui-trigger-menu", "mt1")
mentions.addEventListener("open-change", (event) => {
  const { open, details } = (event as CustomEvent<{ open: boolean; details: { reason: string } }>)
    .detail
  find("mt1-open").textContent = `${open ? "open" : "closed"} ${details.reason}`
})
mentions.addEventListener("select", (event) => {
  // The menu's own: the text area's own `select` comes up too, as text is selected in it.
  if (event.target !== mentions) return
  const { value, details } = (event as CustomEvent<{ value: string; details: { trigger: string } }>)
    .detail
  find("mt1-output").textContent = `${details.trigger}${value}`
})
find("mt1").addEventListener("input", (event) => {
  find("mt1-text").textContent = (event.currentTarget as HTMLTextAreaElement).value
})
const assignee = element("kui-trigger-menu", "mt2")
assignee.addEventListener("select", (event) => {
  // The input's own `select` comes up too, as text is selected in it.
  if (event.target !== assignee) return
  find("mt2-output").textContent = (event as CustomEvent<{ value: string }>).detail.value
})
