import { JapaneseCalendar } from "@internationalized/date"
import {
  Calendar,
  MonthPicker,
  YearPicker,
  Autocomplete,
  Command,
  DateField,
  DatePicker,
  Input,
  Label,
  NumberField,
  Pagination,
  PasswordInput,
  Rating,
  Editable,
  Steps,
  TagsInput,
  FileUpload,
  TimeField,
  Tree,
  DataGrid,
  ColorPicker,
  Tour,
  TriggerMenu,
  PortalProvider,
  Drawer,
  MessageScroller,
  Autosize,
  Carousel,
  QrCode,
  Toast,
  createToaster,
  Accordion,
  AlertDialog,
  Avatar,
  Button,
  Checkbox,
  CheckboxGroup,
  Collapsible,
  Dialog,
  DirectionProvider,
  Field,
  Fieldset,
  Form,
  HoverCard,
  Combobox,
  ContextMenu,
  Listbox,
  Menu,
  Menubar,
  Meter,
  NavigationMenu,
  Otp,
  Popover,
  Progress,
  RadioGroup,
  SegmentedControl,
  Select,
  Separator,
  Slider,
  SortableList,
  Switch,
  Tabs,
  Resizable,
  ScrollArea,
  Toggle,
  ToggleGroup,
  Toolbar,
  Tooltip,
} from "@kirana-ui/solid"
import type {
  MessageScrollerActions,
  NavigationMenuActions,
  CarouselActions,
  HoverPopupActions,
  DialogActions,
  PopoverActions,
  SelectActions,
  AutocompleteActions,
  ComboboxActions,
  DateRange,
  FileRejection,
  OffsetFunction,
  ResizableActions,
  ResizableLayout,
  ChangeDetails,
  MenuActions,
  SortableListMessage,
  FieldActions,
  FormActions,
  SortableListMove,
  DataGridSort,
} from "@kirana-ui/solid"
import { Primitive, mergeProps } from "@kirana-ui/solid/primitive"
import type { PrimitiveProps } from "@kirana-ui/solid/primitive"
import { For, Show, createSignal, onSettled } from "solid-js"
import type { Accessor } from "solid-js"

import { ReachTrigger } from "./ReachTrigger.tsx"

// An element of the page's own with the `as` and `render` a part takes.
function Tag(props: PrimitiveProps<"span">) {
  return <Primitive as="span" {...mergeProps({ class: "tag" }, props)} />
}

// An element of the page's own with a state of its own, composed as a part is: its own class,
// type and handler under its caller's, its state written as `data-*` and handed to `render`.
function Mark(props: PrimitiveProps<"button", { active: boolean }>) {
  const [active, setActive] = createSignal(false)
  return (
    <Primitive
      as="button"
      {...mergeProps(
        { class: "mark", type: "button" as const, onClick: () => setActive((on) => !on) },
        props
      )}
      state={{ active: active() }}
    />
  )
}

// A picture of one pixel, and an address that is not a picture.
// A page's toasts are made once, apart from any component: a long time, so a test reads them.
const toaster = createToaster({ timeout: 600_000 })
// A date field typed in a calendar of eras: the one calendar this page carries.
const JAPANESE = new JapaneseCalendar()
// The months a month picker reaches but cannot choose: every August.
const noAugust = (month: string) => month.endsWith("-08-01")
// The year a year picker reaches but cannot choose.
const no2023 = (year: string) => year === "2023-01-01"
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
const BROKEN = "data:image/png;base64,AAAA"
// A picture 160 wide: a row of three is wider than its scroll area once they have loaded.
const WIDE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='40'%3E%3C/svg%3E"
// What the fixture writes for a field's validity, and its own check of a value.
const word = (valid: boolean | null) => (valid === null ? "unchecked" : valid ? "valid" : "invalid")
const taken = (value: string) => (value === "admin" ? "Taken" : null)
const SECTIONS = ["one", "two", "three", "four"]
const PLANS = ["free", "pro", "team", "max"]
const TOPPINGS = ["cheese", "ham", "olives"]
const EXTRAS = ["napkins", "straw"]
const LOCKED = ["Apple", "Banana"]
// A list of ten thousand rows of which a window is drawn: the fixture's own few lines of
// virtualizing, so no library's are part of what is compared.
const VROW = 24
const VCOUNT = 10_000
const firstRow = (top: number) => Math.max(0, Math.floor(top / VROW) - 1)
const rowsFrom = (first: number) =>
  Array.from({ length: 13 }, (_, at) => first + at).filter((each) => each < VCOUNT)
// Brings a row into the window the element `id` scrolls, as a virtualizer's own scroll does.
const scrollToRow = (id: string, index: number) => {
  const list = document.getElementById(id)!
  const top = index * VROW
  if (top < list.scrollTop) list.scrollTop = top
  else if (top + VROW > list.scrollTop + list.clientHeight)
    list.scrollTop = top + VROW - list.clientHeight
}
const ROWS = {
  count: VCOUNT,
  label: (index: number) => `Row ${index}`,
  indexOf: (value: unknown) => value as number,
  scrollToIndex: (index: number) => scrollToRow("vl1", index),
}
// The same ten thousand as commands, in the command list's own window.
const RUNS = {
  count: VCOUNT,
  label: (index: number) => `Row ${index}`,
  scrollToIndex: (index: number) => scrollToRow("vc1-list", index),
}
const COMMANDS = ["New", "Open", "Print"]
// The triggers of the trigger menu over a text area: people after `@`, commands after `/`.
const MENTIONS = ["@", "/"]
const PLACES = ["Oslo", "Osaka", "Paris"]
const LINES = Array.from({ length: 20 }, (_each, at) => `Row ${at + 1}`)
const LOAD = ["load"]

// A gap as tall as the anchor: what a positioner asks a function for.
const anchorHigh: OffsetFunction = ({ anchor }) => anchor.height

const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape"]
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
/** What a status says of the pantry for what was typed: how many of its items hold the text. */
// A conversation's rows: a message, a question that begins a turn (an anchor), its answer, and
// the history loaded above. `grow` is what each button of the fixture adds.
type Line = { id: string; text: string; anchor?: boolean }
const CHAT: Line[] = Array.from({ length: 8 }, (_each, at) => ({
  id: `m${at + 1}`,
  text: `Message ${at + 1}`,
}))
// A saved conversation that opens at its last question.
const SAVED: Line[] = Array.from({ length: 10 }, (_each, at) => ({
  id: `s${at + 1}`,
  text: at === 1 || at === 4 ? `Question ${at + 1}` : `Message ${at + 1}`,
  anchor: at === 1 || at === 4,
}))
const grow =
  (kind: "add" | "ask" | "older") =>
  (lines: Line[]): Line[] => {
    const counted = (prefix: string) => lines.filter((each) => each.id.startsWith(prefix)).length
    if (kind === "add") {
      const at = counted("m") + 1
      return [...lines, { id: `m${at}`, text: `Message ${at}` }]
    }
    if (kind === "ask") {
      const at = counted("q") + 1
      return [
        ...lines,
        { id: `q${at}`, text: `Question ${at}`, anchor: true },
        { id: `a${at}`, text: `Answer ${at}` },
      ]
    }
    const at = counted("e")
    return [
      ...[1, 2, 3].map((each) => ({ id: `e${at + each}`, text: `Earlier ${at + each}` })),
      ...lines,
    ]
  }

// Where the conversation is, as a control beside it reads it from what the root tells.
const whereOf = ({ atTop, atBottom }: { atTop: boolean; atBottom: boolean }) =>
  atTop && atBottom ? "both" : atTop ? "top" : atBottom ? "bottom" : "middle"

function pantryLeft(text: string): string {
  if (text === "") return ""
  const all = PANTRY.flatMap((each) => each.items)
  return `${all.filter((each) => each.label.toLowerCase().includes(text.toLowerCase())).length} left`
}
// Labels by value: what a select names its values with before its list has been opened.
const SIZES = { s: "Small", m: "Medium", l: "Large" }
const SIZE_KEYS = ["s", "m", "l"] as const
// Values that are objects: named and sent by what their caller says of them.
const CITIES = [
  { code: "osl", name: "Oslo" },
  { code: "osa", name: "Osaka" },
  { code: "par", name: "Paris" },
]
type City = (typeof CITIES)[number]
const cityName = (city: City) => city.name
const cityCode = (city: City) => city.code
const STEPS = ["Account", "Profile", "Review"]
// The data grid's rows: the page draws them in the order its grid's sort asks for.
const FILES = [
  { id: "notes", name: "Notes", size: 4, locked: false },
  { id: "budget", name: "Budget", size: 12, locked: false },
  { id: "archive", name: "Archive", size: 30, locked: true },
  { id: "photo", name: "Photo", size: 8, locked: false },
]
function sortFiles(sort: DataGridSort | null) {
  if (!sort) return FILES
  const way = sort.direction === "ascending" ? 1 : -1
  return [...FILES].sort((a, b) =>
    sort.column === "size" ? (a.size - b.size) * way : (a.name < b.name ? -1 : 1) * way
  )
}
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

/**
 * The page every adapter draws, element for element: the conformance run walks it and compares
 * the DOM of each state across adapters. Change it in every fixture at once.
 */

// The parts' elements the page holds by its own handles (a `ref`), each by the test id of the
// element it was given, read as the text is written: Solid hands an element to a ref before its
// spread props are on it. Solid gives a ref nothing when its element leaves, and its development
// build refuses a cleanup registered inside one, so the page lets go of an element by finding it
// out of the page, looked for whenever the page changes.
function reached() {
  const [held, setHeld] = createSignal<Record<string, Element>>({})
  const reach = (name: string) => (element: HTMLElement) => {
    setHeld((now) => ({ ...now, [name]: element }))
  }
  onSettled(() => {
    const watch = new MutationObserver(() =>
      setHeld((now) => {
        const kept = Object.entries(now).filter(([, element]) => element.isConnected)
        return kept.length === Object.keys(now).length ? now : Object.fromEntries(kept)
      })
    )
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  })
  const holding = () =>
    Object.entries(held())
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(
        ([name, element]) => `${name}=${element.getAttribute("data-testid") ?? element.localName}`
      )
      .join(" ")
  return [holding, reach] as const
}

// The sortable lists' items, by value, and what each is called.
const ORCHARD: Record<string, string> = {
  apple: "Apple",
  banana: "Banana",
  cherry: "Cherry",
  damson: "Damson",
}
/** A list with one item moved, as a caller who holds the order moves it. */
function reordered<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}
/** The second list's words for a drop; the other steps keep the default. */
const stageWords = (step: SortableListMessage) =>
  step.type === "drop" ? `${step.label}: ${step.to + 1} / ${step.total}` : undefined

export function App() {
  const [controlled, setControlled] = createSignal(false)
  const [fruits, setFruits] = createSignal(Object.keys(ORCHARD))
  const [sorted, setSorted] = createSignal("none")
  const [stages, setStages] = createSignal(["one", "two", "three"])
  const [holding, reach] = reached()
  const [showHandles, setShowHandles] = createSignal(false)
  const [fruit, setFruit] = createSignal<string | null>("Banana")
  const [basket, setBasket] = createSignal<string[]>(["Banana"])
  const [action, setAction] = createSignal("none")
  const [picked, setPicked] = createSignal("none")
  const [code, setCode] = createSignal("none")
  const [shares, setShares] = createSignal("25,75")
  const [laidOut, setLaidOut] = createSignal("rs2-main:75,rs2-side:25")
  const [sideSize, setSideSize] = createSignal("25")
  // The group's actions, written once it is in the page: read when a button is pressed.
  const splitActions: { current: ResizableActions | null } = { current: null }
  const [slide, setSlide] = createSignal("0")
  const [turning, setTurning] = createSignal(false)
  const turnings: { current: CarouselActions | null } = { current: null }
  const [turned, setTurned] = createSignal("")
  // Components followed from outside their parts, through their handles.
  const dialogHandle: { current: DialogActions | null } = { current: null }
  const selectHandle: { current: SelectActions<string> | null } = { current: null }
  const [dialogFollowed, setDialogFollowed] = createSignal("")
  const [selectFollowed, setSelectFollowed] = createSignal("")
  const follow = () => {
    const dialog = dialogHandle.current
    const select = selectHandle.current
    if (!dialog || !select) return
    const sayDialog = (state: { open: boolean }) =>
      setDialogFollowed(state.open ? "open" : "closed")
    const saySelect = (state: { open: boolean; value: string | null }) =>
      setSelectFollowed(`${state.open ? "open" : "closed"}, ${state.value ?? "none"}`)
    sayDialog(dialog.state())
    saySelect(select.state())
    dialog.subscribe(sayDialog)
    select.subscribe(saySelect)
  }
  const followTurning = () => {
    const carousel = turnings.current
    if (!carousel) return
    setTurned(String(carousel.state().index + 1))
    carousel.subscribe((state) => setTurned(String(state.index + 1)))
  }
  // A popover moved and followed from outside its parts, through its handle.
  const popoverHandle: { current: PopoverActions | null } = { current: null }
  const [popoverTold, setPopoverTold] = createSignal("")
  const movePopover = () => {
    const handle = popoverHandle.current
    if (!handle) return
    handle.subscribe((state) => setPopoverTold(state.open ? "open" : "closed"))
    handle.open()
  }
  const [toastAction, setToastAction] = createSignal("")
  const [drawn, setDrawn] = createSignal("closed")
  // A menu and a context menu moved and followed from outside their parts, through their handles.
  const menuHandle: { current: MenuActions | null } = { current: null }
  const [menuTold, setMenuTold] = createSignal("")
  const moveMenu = () => {
    const handle = menuHandle.current
    if (!handle) return
    handle.subscribe((state) => setMenuTold(state.open ? "open" : "closed"))
    handle.open()
  }
  const contextMenuHandle: { current: MenuActions | null } = { current: null }
  const [contextMenuTold, setContextMenuTold] = createSignal("")
  const moveContextMenu = () => {
    const handle = contextMenuHandle.current
    if (!handle) return
    handle.subscribe((state) => setContextMenuTold(state.open ? "open" : "closed"))
    handle.open()
  }
  const [born, setBorn] = createSignal("none")
  const [box, setBox] = createSignal<HTMLElement>()
  // A combobox and an autocomplete moved and followed from outside their parts, through their handles.
  const comboboxHandle: { current: ComboboxActions<string> | null } = { current: null }
  const [comboboxTold, setComboboxTold] = createSignal("")
  const moveCombobox = () => {
    const handle = comboboxHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      setComboboxTold(
        `${state.open ? "open" : "closed"}, ${state.value ?? "none"}, ${state.inputValue || "empty"}`
      )
    )
    handle.open()
  }
  const autocompleteHandle: { current: AutocompleteActions | null } = { current: null }
  const [autocompleteTold, setAutocompleteTold] = createSignal("")
  const moveAutocomplete = () => {
    const handle = autocompleteHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      setAutocompleteTold(`${state.open ? "open" : "closed"}, ${state.value || "empty"}`)
    )
    handle.open()
  }
  const [due, setDue] = createSignal("2026-03-14")
  const [trip, setTrip] = createSignal("none")
  const [reign, setReign] = createSignal("none")
  // A tooltip and a hover card moved and followed from outside their parts, through their handles.
  const tooltipHandle: { current: HoverPopupActions | null } = { current: null }
  const [tooltipTold, setTooltipTold] = createSignal("")
  const moveTooltip = () => {
    const handle = tooltipHandle.current
    if (!handle) return
    handle.subscribe((state) => setTooltipTold(state.open ? "open" : "closed"))
    handle.open()
  }
  const hoverCardHandle: { current: HoverPopupActions | null } = { current: null }
  const [hoverCardTold, setHoverCardTold] = createSignal("")
  const moveHoverCard = () => {
    const handle = hoverCardHandle.current
    if (!handle) return
    handle.subscribe((state) => setHoverCardTold(state.open ? "open" : "closed"))
    handle.open()
  }
  const [paged, setPaged] = createSignal("1")
  const [stars, setStars] = createSignal("2")
  // A navigation menu moved and followed from outside its parts, through its handle.
  const navigationHandle: { current: NavigationMenuActions<string> | null } = { current: null }
  const [navigationTold, setNavigationTold] = createSignal("")
  const moveNavigation = () => {
    const handle = navigationHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      setNavigationTold(`${state.open ? "open" : "closed"}, ${state.value ?? "none"}`)
    )
    handle.open("docs")
  }
  const [stepped, setStepped] = createSignal("0")
  const [titled, setTitled] = createSignal("Apollo")
  // A form and one of its fields checked and followed from outside, through their handles.
  const fieldHandle: { current: FieldActions | null } = { current: null }
  const [fieldTold, setFieldTold] = createSignal("")
  const moveField = () => {
    const handle = fieldHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      setFieldTold(`${state.valid}, ${state.errors.length}, ${state.dirty}`)
    )
    void handle.validate()
  }
  const formHandle: { current: FormActions | null } = { current: null }
  const [formTold, setFormTold] = createSignal("")
  const moveForm = () => {
    const handle = formHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      setFormTold(
        `${state.valid}, ${Object.keys(state.errors).join(" ") || "none"}, ${state.dirty}`
      )
    )
    void handle.validate()
  }
  const [revealed, setRevealed] = createSignal("false")
  const [tagged, setTagged] = createSignal("red,green")
  const [timed, setTimed] = createSignal("09:30")
  const [refused, setRefused] = createSignal("")
  const [uploaded, setUploaded] = createSignal("")
  const [turnedAway, setTurnedAway] = createSignal("")
  const [opened, setOpened] = createSignal("docs")
  const [picks, setPicks] = createSignal("letter")
  const [gridSort, setGridSort] = createSignal<DataGridSort | null>({
    column: "name",
    direction: "ascending",
  })
  const [gridPicks, setGridPicks] = createSignal("notes")
  const [gridOpened, setGridOpened] = createSignal("")
  const [hue, setHue] = createSignal("#ff0000ff")
  const [kept, setKept] = createSignal("")
  const [written, setWritten] = createSignal("hex")
  const [touring, setTouring] = createSignal(false)
  const [toured, setToured] = createSignal("0")
  const [viewed, setViewed] = createSignal("list")
  const [alignment, setAlignment] = createSignal("top")
  const [density, setDensity] = createSignal("")
  const [qty, setQty] = createSignal("5")
  const [place, setPlace] = createSignal("")
  const [ac1Lit, setAc1Lit] = createSignal<string | null>(null)
  const [named, setNamed] = createSignal("")
  const [did, setDid] = createSignal("none")
  const [cm2Lit, setCm2Lit] = createSignal<string | null>("beta")
  const [cm2Ran, setCm2Ran] = createSignal("none")
  const cm2ByItem = (value: string) => setCm2Ran(`item:${value}`)
  const [dated, setDated] = createSignal("none")
  const [stay, setStay] = createSignal("none")
  // The two calendars' values, held by their caller: what it gives back must keep the days.
  const [pickedDay, setPickedDay] = createSignal<string | null>(null)
  const [pickedRange, setPickedRange] = createSignal<DateRange | null>(null)
  const [chosenDays, setChosenDays] = createSignal("none")
  const [shownMonth, setShownMonth] = createSignal("2026-03-01")
  const [rests, setRests] = createSignal("0.5")
  const [chat, setChat] = createSignal(CHAT)
  // The way the first button goes, switched by the page: the button follows it.
  const [firstWay, setFirstWay] = createSignal<"top" | "bottom">("top")
  const [ends, setEnds] = createSignal({ atTop: false, atBottom: true })
  const chatActions: { current: MessageScrollerActions | null } = { current: null }
  // The turn the reader is in, as a control beside the conversation reads it.
  const [turn, setTurn] = createSignal("none")
  const [first, setFirst] = createSignal(0)
  const [runFirst, setRunFirst] = createSignal(0)
  const [runRan, setRunRan] = createSignal("none")
  const [ran, setRan] = createSignal("none")
  const [tags, setTags] = createSignal<string[]>(["New"])
  const [align, setAlign] = createSignal<string[]>(["left"])
  const [tall, setTall] = createSignal(false)
  const [rowLoaded, setRowLoaded] = createSignal(false)
  const [chosen, setChosen] = createSignal<string[]>(["Banana"])
  const [pick, setPick] = createSignal<string | null>(null)
  // The item the reader is on, previewed as it moves.
  const [cb1Lit, setCb1Lit] = createSignal<string | null>(null)
  const [outside, setOutside] = createSignal(0)
  const [view, setView] = createSignal("list")
  const [presses, setPresses] = createSignal(0)
  const [locked, setLocked] = createSignal(false)
  const [handed, setHanded] = createSignal(0)
  const [asked, setAsked] = createSignal(0)
  const [marks, setMarks] = createSignal(0)
  const [tipOff, setTipOff] = createSignal(false)
  const [alerts, setAlerts] = createSignal(false)
  const [toppings, setToppings] = createSignal<string[]>(["ham"])
  const [count, setCount] = createSignal(0)
  const [submits, setSubmits] = createSignal(0)
  const [done, setDone] = createSignal<number | null>(40)
  const [tipKept, setTipKept] = createSignal(true)
  const [pictures, setPictures] = createSignal(false)
  const [heard, setHeard] = createSignal<string>("none")
  const [sent, setSent] = createSignal("")
  const [sent2, setSent2] = createSignal("")
  const [reading, setReading] = createSignal<"ltr" | "rtl">("rtl")
  const [dirDialog, setDirDialog] = createSignal(false)
  const [rejected, setRejected] = createSignal<Record<string, string> | undefined>(undefined)
  const [span, setSpan] = createSignal<number[]>([20, 80])
  const [low, setLow] = createSignal(true)
  const [moved, setMoved] = createSignal(false)
  const [sought, setSought] = createSignal<string | null>(null)
  const [looked, setLooked] = createSignal("")
  const [sealed, setSealed] = createSignal(true)
  // What the trigger menus' callers hold: the text area's text, and what each told.
  const [message, setMessage] = createSignal("")
  const [mentioned, setMentioned] = createSignal("none")
  const [mentionOpen, setMentionOpen] = createSignal("closed")
  const [assigned, setAssigned] = createSignal("none")
  const [startMonth, setStartMonth] = createSignal("2026-03-01")
  // The range of months, held by its caller: what it gives back must keep the months.
  const [period, setPeriod] = createSignal<DateRange | null>(null)
  const [bornYear, setBornYear] = createSignal("2026-01-01")
  // The range of years, held by its caller: what it gives back must keep the years.
  const [years, setYears] = createSignal<DateRange | null>(null)
  const [firstAnchor, setFirstAnchor] = createSignal<HTMLElement>()
  const [secondAnchor, setSecondAnchor] = createSignal<HTMLElement>()
  return (
    <main>
      <section data-fixture="collapsible">
        <Collapsible.Root id="c1">
          <Collapsible.Trigger data-testid="c1-trigger">Details</Collapsible.Trigger>
          <Collapsible.Panel class="panel" data-testid="c1-panel">
            <p>Panel content</p>
            <Collapsible.Root id="c2">
              <Collapsible.Trigger data-testid="c2-trigger">Nested</Collapsible.Trigger>
              <Collapsible.Panel class="panel" data-testid="c2-panel">
                <p>Nested content</p>
              </Collapsible.Panel>
            </Collapsible.Root>
          </Collapsible.Panel>
        </Collapsible.Root>
      </section>

      <section data-fixture="collapsible-controlled">
        <button data-testid="c3-outside" onClick={() => setControlled((open) => !open)}>
          Toggle from outside
        </button>
        <Collapsible.Root id="c3" open={controlled()} onOpenChange={setControlled}>
          <Collapsible.Trigger data-testid="c3-trigger">Controlled</Collapsible.Trigger>
          <Collapsible.Panel class="panel" data-testid="c3-panel" keepMounted>
            <p>Kept in the page</p>
          </Collapsible.Panel>
        </Collapsible.Root>
        <Collapsible.Root id="c4" defaultOpen disabled>
          <Collapsible.Trigger data-testid="c4-trigger">Disabled, open</Collapsible.Trigger>
          <Collapsible.Panel class="panel" data-testid="c4-panel">
            <p>Open from the start</p>
          </Collapsible.Panel>
        </Collapsible.Root>
      </section>

      <section data-fixture="composition">
        <label>
          <input
            type="checkbox"
            data-testid="k1-lock"
            checked={locked()}
            onChange={(event) => setLocked(event.currentTarget.checked)}
          />
          Lock
        </label>
        <Collapsible.Root id="k1">
          <Collapsible.Trigger
            class="mine"
            type="submit"
            aria-expanded="true"
            onClick={(event) => {
              setPresses((value) => value + 1)
              if (locked()) event.preventKiranaHandler()
            }}
            render={(props) => (
              <button {...props()} data-testid="k1-trigger">
                Composed {presses()}
              </button>
            )}
          />
          <Collapsible.Panel
            class="panel"
            data-testid="k1-panel"
            style={{ color: presses() % 2 ? "red" : "blue" }}
          >
            <p>Composed content</p>
          </Collapsible.Panel>
        </Collapsible.Root>
        <Collapsible.Root id="k2">
          <Collapsible.Trigger
            class="handed"
            title="handed"
            lang="en"
            onClick={(event) => {
              setHanded((value) => value + 1)
              setAsked((value) => value + 1)
              if (locked()) event.preventKiranaHandler()
            }}
            render={(props) => (
              <button
                {...props()}
                class={`${String(props().class)} asked`}
                title="asked"
                data-testid="k2-trigger"
              >
                Layered {handed()}/{asked()}
              </button>
            )}
          />
          <Collapsible.Trigger
            render={(props, state) => (
              <button {...props()} data-testid="k2-state">
                {state().panelOpen ? "Open" : "Closed"}
              </button>
            )}
          />
          <Collapsible.Panel class="panel" data-testid="k2-panel">
            <p>Layered content</p>
          </Collapsible.Panel>
        </Collapsible.Root>
        <div class="item">
          <Tag
            title="handed"
            render={(props) => (
              <a
                {...props()}
                class={`${String(props().class)} asked`}
                href="#k2"
                data-testid="k3-tag"
              >
                Tag
              </a>
            )}
          />
          <Tag data-testid="k3-plain">Plain</Tag>
        </div>
        <div class="item">
          <Mark
            class="mine"
            onClick={() => setMarks((value) => value + 1)}
            render={(props, state) => (
              <button {...props()} data-testid="k4-mark">
                {state().active ? "On" : "Off"} {marks()}
              </button>
            )}
          />
        </div>
      </section>

      <section data-fixture="own-attributes">
        <Collapsible.Root id="k5">
          {/* Handed to the part, under its own: Solid writes an attribute written before a spread
              into the element's template, which does not come back once the part has given that
              attribute and stops. */}
          <Collapsible.Trigger
            aria-controls="k5-note"
            aria-expanded="true"
            render={(props) => (
              <button {...props()} data-testid="k5-trigger">
                Own trigger
              </button>
            )}
          />
          <span id="k5-note">Note</span>
          <Collapsible.Panel class="panel" data-testid="k5-panel">
            <p>Own content</p>
          </Collapsible.Panel>
        </Collapsible.Root>
        <Calendar.Root id="k6" locale="en-US" defaultMonth="2026-04-01" class="item">
          <Calendar.Heading data-testid="k6-heading">A caption of its own</Calendar.Heading>
          <Calendar.Next aria-label="Next month" data-testid="k6-next">
            Next
          </Calendar.Next>
          <Calendar.Grid data-testid="k6-grid" />
        </Calendar.Root>
      </section>

      <section data-fixture="handles">
        {/* Each part's element reached by the page's own handle (a `ref`), on a part that draws
            its element, on one drawn as the page's own element, twice on one element, on a
            panel and a popup drawn only while open, the popup in a portal, and through a
            wrapper of the page's own that spreads its props on the part. */}
        <Collapsible.Root id="rh1" data-testid="rh1-root" ref={[reach("root"), reach("again")]}>
          <Collapsible.Trigger
            ref={reach("trigger")}
            render={(props) => (
              <button {...props()} data-testid="rh1-trigger">
                Reach
              </button>
            )}
          />
          <Collapsible.Panel class="panel" data-testid="rh1-panel" ref={reach("panel")}>
            <p>Reached</p>
          </Collapsible.Panel>
        </Collapsible.Root>
        <Popover.Root id="rh2">
          <ReachTrigger data-testid="rh2-trigger" ref={reach("wrapped")}>
            Open reached
          </ReachTrigger>
          <Popover.Portal>
            <Popover.Positioner>
              <Popover.Popup class="popup" data-testid="rh2-popup" ref={reach("popup")}>
                <Popover.Close data-testid="rh2-close">Close</Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
        {/* Written once asked: a server hands no element to a handle, and the page it sends is
            compared with the one drawn. */}
        <button type="button" data-testid="rh1-show" onClick={() => setShowHandles(true)}>
          Show handles
        </button>
        <output data-testid="rh1-reached">{showHandles() ? holding() : ""}</output>
      </section>

      <section data-fixture="design">
        <Dialog.Root id="ds1">
          <Dialog.Trigger data-testid="ds1-trigger">Wrapped dialog</Dialog.Trigger>
          <div>
            <Dialog.Portal>
              <Dialog.Backdrop class="backdrop" />
              <Dialog.Popup class="dialog" data-testid="ds1-popup">
                <Dialog.Title data-testid="ds1-title">Wrapped title</Dialog.Title>
                <Dialog.Close data-testid="ds1-close">Close</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Portal>
          </div>
        </Dialog.Root>
        <label class="item">
          <input
            type="checkbox"
            data-testid="ds2-off"
            checked={tipOff()}
            onChange={(event) => setTipOff(event.currentTarget.checked)}
          />
          Off
        </label>
        <Tooltip.Root id="ds2" delay={0} disabled={tipOff()}>
          <Tooltip.Trigger data-testid="ds2-trigger">Quick</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8}>
              <Tooltip.Popup class="tip" data-testid="ds2-popup">
                At once
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
        <div class="item">
          <Otp.Root id="ds3a" length={2} mode="text">
            <Otp.Input aria-label="Text code" data-testid="ds3a-input" />
          </Otp.Root>
          <Otp.Root id="ds3b" length={2} mode="numeric">
            <Otp.Input aria-label="Number code" data-testid="ds3b-input" />
          </Otp.Root>
        </div>
        <div class="item">
          <Otp.Root id="ds3c" length={2} mode="numeric" value="42">
            <Otp.Input aria-label="Given code" data-testid="ds3c-input" />
          </Otp.Root>
          <Otp.Root id="ds3d" length={2} mode="text">
            <Otp.Input aria-label="Own code" data-testid="ds3d-input" />
          </Otp.Root>
        </div>
      </section>

      <section data-fixture="controls">
        <form data-testid="f1-form">
          <label data-testid="x1-label">
            <Checkbox.Root id="x1" name="terms" class="box" data-testid="x1">
              <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
            </Checkbox.Root>
            Accept
          </label>
          <Checkbox.Root id="x2" defaultChecked disabled class="box" data-testid="x2">
            <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
          </Checkbox.Root>
          <Checkbox.Root id="x3" indeterminate class="box" data-testid="x3">
            <Checkbox.Indicator class="mark">–</Checkbox.Indicator>
          </Checkbox.Root>
          <Switch.Root
            id="w1"
            name="alerts"
            checked={alerts()}
            onCheckedChange={setAlerts}
            class="switch"
            data-testid="w1"
          >
            <Switch.Thumb class="thumb" />
          </Switch.Root>
          <label for="w1" data-testid="w1-label">
            Alerts
          </label>
          <RadioGroup.Root id="r1" name="plan" defaultValue="pro" data-testid="r1">
            <For each={PLANS}>
              {(each) => (
                <label>
                  <RadioGroup.Item
                    value={each}
                    disabled={each === "team"}
                    class="radio"
                    data-testid={`r1-${each}`}
                    id={`r1-${each}-radio`}
                  >
                    <RadioGroup.Indicator class="dot" />
                  </RadioGroup.Item>
                  {each}
                </label>
              )}
            </For>
          </RadioGroup.Root>
          <label for="r1-free-radio" data-testid="r1-label">
            Free plan
          </label>
          <button type="reset" data-testid="f1-reset">
            Reset
          </button>
        </form>
        <output data-testid="w1-output">{alerts() ? "on" : "off"}</output>
      </section>

      <section data-fixture="tabs">
        <Tabs.Root id="t1" defaultValue="account" data-testid="t1">
          <Tabs.List class="tabs" data-testid="t1-list">
            <Tabs.Tab value="account" data-testid="t1-account">
              Account
            </Tabs.Tab>
            <Tabs.Tab value="password" data-testid="t1-password">
              Password
            </Tabs.Tab>
            <Tabs.Tab value="billing" disabled data-testid="t1-billing">
              Billing
            </Tabs.Tab>
            <Tabs.Tab value="team" data-testid="t1-team">
              Team
            </Tabs.Tab>
            <Tabs.Indicator class="tab-mark" data-testid="t1-mark" />
          </Tabs.List>
          <Tabs.Panel value="account" data-testid="t1-panel-account">
            <p>Account settings</p>
            <Tabs.Root id="t2" defaultValue="one" data-testid="t2">
              <Tabs.List class="tabs" data-testid="t2-list">
                <Tabs.Tab value="one" data-testid="t2-one">
                  One
                </Tabs.Tab>
                <Tabs.Tab value="two" data-testid="t2-two">
                  Two
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="one" data-testid="t2-panel-one">
                First
              </Tabs.Panel>
              <Tabs.Panel value="two" data-testid="t2-panel-two">
                Second
              </Tabs.Panel>
            </Tabs.Root>
          </Tabs.Panel>
          <Tabs.Panel value="password" data-testid="t1-panel-password">
            <p>Password settings</p>
          </Tabs.Panel>
          <Tabs.Panel value="billing" data-testid="t1-panel-billing">
            <p>Billing settings</p>
          </Tabs.Panel>
          <Tabs.Panel value="team" data-testid="t1-panel-team">
            <p>Team settings</p>
          </Tabs.Panel>
        </Tabs.Root>
      </section>

      <section data-fixture="accordion">
        <Accordion.Root id="a1" data-testid="a1">
          <For each={SECTIONS}>
            {(each) => (
              <Accordion.Item value={each} disabled={each === "three"} data-testid={`a1-${each}`}>
                <Accordion.Header>
                  <Accordion.Trigger data-testid={`a1-${each}-trigger`}>
                    Section {each}
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel class="fold" data-testid={`a1-${each}-panel`}>
                  <p>Content {each}</p>
                </Accordion.Panel>
              </Accordion.Item>
            )}
          </For>
        </Accordion.Root>
        <Accordion.Root id="a2" multiple defaultValue={["x"]} data-testid="a2">
          <For each={["x", "y"]}>
            {(each) => (
              <Accordion.Item value={each} data-testid={`a2-${each}`}>
                <Accordion.Header>
                  <Accordion.Trigger data-testid={`a2-${each}-trigger`}>
                    Part {each}
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel class="fold" data-testid={`a2-${each}-panel`}>
                  <p>Content {each}</p>
                </Accordion.Panel>
              </Accordion.Item>
            )}
          </For>
        </Accordion.Root>
      </section>

      <section data-fixture="hover">
        <button data-testid="h0">Before</button>
        <Tooltip.Root id="h1" delay={100}>
          <Tooltip.Trigger data-testid="h1-trigger">Save</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8} data-testid="h1-positioner">
              <Tooltip.Popup class="tip" data-testid="h1-popup">
                Save the file
                <Tooltip.Arrow class="arrow" data-testid="h1-arrow" />
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
        <Tooltip.Root id="h2" delay={100}>
          <Tooltip.Trigger data-testid="h2-trigger">Open</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8} data-testid="h2-positioner">
              <Tooltip.Popup class="tip" data-testid="h2-popup">
                Open a file
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
        <Tooltip.Root id="h4" delay={100}>
          {/* `render` draws an element the part cannot know on a server: it leaves the type out. */}
          <Tooltip.Trigger
            data-testid="h4-trigger"
            render={(props) => (
              <a {...(({ type: _type, ...rest }) => rest)(props())} href="#guide">
                Guide
              </a>
            )}
          />
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8}>
              <Tooltip.Popup class="tip">Read the guide</Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
        <HoverCard.Root id="v1" delay={100} closeDelay={100}>
          <HoverCard.Trigger href="#profile" data-testid="v1-trigger">
            @kirana
          </HoverCard.Trigger>
          <HoverCard.Portal>
            <HoverCard.Positioner side="bottom" sideOffset={8} data-testid="v1-positioner">
              <HoverCard.Popup class="tip" data-testid="v1-popup">
                <p>Styles, compiled.</p>
                <a href="#follow" data-testid="v1-link">
                  Follow
                </a>
              </HoverCard.Popup>
            </HoverCard.Positioner>
          </HoverCard.Portal>
        </HoverCard.Root>
        <Show when={tipKept()}>
          <Tooltip.Root id="h3" delay={100} closeDelay={2000}>
            <Tooltip.Trigger data-testid="h3-trigger">Share</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner sideOffset={8} data-testid="h3-positioner">
                <Tooltip.Popup class="tip" data-testid="h3-popup">
                  Share the file
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Show>
        <button data-testid="h3-remove" onClick={() => setTipKept(false)}>
          Remove
        </button>
      </section>

      <section data-fixture="hover-handles">
        <div>
          <button type="button" data-testid="tt9-move" onClick={moveTooltip}>
            Show the tooltip
          </button>
          <output data-testid="tt9-state">{tooltipTold()}</output>
          <button type="button" data-testid="hc9-move" onClick={moveHoverCard}>
            Show the card
          </button>
          <output data-testid="hc9-state">{hoverCardTold()}</output>
        </div>
        <div>
          <Tooltip.Root id="tt9" actionsRef={tooltipHandle}>
            <Tooltip.Trigger data-testid="tt9-trigger">Copy</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner sideOffset={8} data-testid="tt9-positioner">
                <Tooltip.Popup class="tip" data-testid="tt9-popup">
                  Copied
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
        <div>
          <HoverCard.Root id="hc9" actionsRef={hoverCardHandle}>
            <HoverCard.Trigger href="#kirana" data-testid="hc9-trigger">
              Kirana
            </HoverCard.Trigger>
            <HoverCard.Portal>
              <HoverCard.Positioner side="bottom" sideOffset={8} data-testid="hc9-positioner">
                <HoverCard.Popup class="tip" data-testid="hc9-popup">
                  Styles, compiled.
                </HoverCard.Popup>
              </HoverCard.Positioner>
            </HoverCard.Portal>
          </HoverCard.Root>
        </div>
      </section>

      <section data-fixture="simple">
        <Button data-testid="b1" onClick={() => setCount((value) => value + 1)}>
          Count {count()}
        </Button>
        <Button disabled focusableWhenDisabled data-testid="b2">
          Disabled, in the tab order
        </Button>
        <Button
          as="span"
          nativeButton={false}
          data-testid="b3"
          onClick={() => setCount((value) => value + 1)}
        >
          Not a button element
        </Button>
        {/* `render` draws an element the part cannot know on a server: it leaves the role out. */}
        <Button
          nativeButton={false}
          data-testid="bl1"
          onClick={() => setCount((value) => value + 1)}
          render={(props) => (
            <a
              {...(({ type: _type, role: _role, tabindex: _tabindex, ...rest }) => rest)(props())}
              href="#bl1-docs"
            >
              Docs
            </a>
          )}
        />
        <form
          data-testid="b4-form"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmits((value) => value + 1)
          }}
        >
          <Button type="submit" data-testid="b4">
            Sent {submits()}
          </Button>
        </form>
        <Toggle aria-label="Bold" data-testid="g1">
          B
        </Toggle>
        <Separator data-testid="sp1" />
        <Separator orientation="vertical" data-testid="sp2" />
        <button data-testid="pr1-more" onClick={() => setDone(100)}>
          Finish
        </button>
        <Progress.Root id="pr1" value={done()} data-testid="pr1">
          <Progress.Label>Upload</Progress.Label>
          <Progress.Track class="track">
            <Progress.Indicator class="fill" data-testid="pr1-fill" />
          </Progress.Track>
          <Progress.Value data-testid="pr1-value" />
        </Progress.Root>
        <Progress.Root id="pr2" value={null} data-testid="pr2">
          <Progress.Track class="track">
            <Progress.Indicator class="fill" data-testid="pr2-fill" />
          </Progress.Track>
        </Progress.Root>
        <Meter.Root id="m1" value={30} max={60} data-testid="m1">
          <Meter.Label>Disk</Meter.Label>
          <Meter.Track class="track">
            <Meter.Indicator class="fill" data-testid="m1-fill" />
          </Meter.Track>
          <Meter.Value data-testid="m1-value" />
        </Meter.Root>
        <button data-testid="av-load" onClick={() => setPictures(true)}>
          Load pictures
        </button>
        <Avatar.Root class="avatar" data-testid="av1">
          <Avatar.Image
            src={pictures() ? PIXEL : undefined}
            alt="Kirana"
            data-testid="av1-image"
            onLoadingStatusChange={(status) => setHeard(status)}
          />
          <Avatar.Fallback data-testid="av1-fallback">K</Avatar.Fallback>
        </Avatar.Root>
        <span data-testid="av1-status">{heard()}</span>
        <Avatar.Root class="avatar" data-testid="av2">
          <Avatar.Image
            src={pictures() ? BROKEN : undefined}
            alt="Nobody"
            data-testid="av2-image"
          />
          <Avatar.Fallback data-testid="av2-fallback">N</Avatar.Fallback>
        </Avatar.Root>
        <Avatar.Root class="avatar" data-testid="av3">
          <Avatar.Image
            keepMounted
            src={pictures() ? PIXEL : undefined}
            alt="Kept"
            data-testid="av3-image"
          />
          <Avatar.Fallback delay={60000} data-testid="av3-fallback">
            L
          </Avatar.Fallback>
        </Avatar.Root>
        <AlertDialog.Root id="ad1">
          <AlertDialog.Trigger data-testid="ad1-trigger">Delete</AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop class="backdrop" data-testid="ad1-backdrop" />
            <AlertDialog.Popup class="dialog" data-testid="ad1-popup">
              <AlertDialog.Title>Delete the file?</AlertDialog.Title>
              <AlertDialog.Description>This cannot be undone.</AlertDialog.Description>
              <AlertDialog.Close data-testid="ad1-cancel">Cancel</AlertDialog.Close>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </section>

      <section data-fixture="dialog">
        <Dialog.Root id="d1">
          <Dialog.Trigger data-testid="d1-trigger">Open dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop class="backdrop" data-testid="d1-backdrop" />
            <Dialog.Popup class="dialog" data-testid="d1-popup">
              <Dialog.Title>Edit profile</Dialog.Title>
              <Dialog.Description>Change your name.</Dialog.Description>
              <input data-testid="d1-input" aria-label="Name" />
              <Dialog.Root id="d2">
                <Dialog.Trigger data-testid="d2-trigger">Open nested</Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Backdrop class="backdrop" data-testid="d2-backdrop" />
                  <Dialog.Popup class="dialog" data-testid="d2-popup">
                    <Dialog.Title>Are you sure?</Dialog.Title>
                    <Dialog.Close data-testid="d2-close">Back</Dialog.Close>
                  </Dialog.Popup>
                </Dialog.Portal>
              </Dialog.Root>
              <Dialog.Close data-testid="d1-close">Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <Dialog.Root id="d3">
          <Dialog.Trigger data-testid="d3-trigger">Open long dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop class="backdrop" data-testid="d3-backdrop" />
            <Dialog.Viewport class="viewport" data-testid="d3-viewport">
              <Dialog.Popup class="dialog long" data-testid="d3-popup">
                <Dialog.Title>Terms</Dialog.Title>
                <Dialog.Description>Longer than the page: its viewport scrolls.</Dialog.Description>
                <Dialog.Close data-testid="d3-close">Close</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Viewport>
          </Dialog.Portal>
        </Dialog.Root>
      </section>

      <section data-fixture="popover">
        <Popover.Root id="p1">
          <Popover.Trigger data-testid="p1-trigger">Open popover</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} align="start" data-testid="p1-positioner">
              <Popover.Popup class="popup" data-testid="p1-popup">
                <Popover.Title>Notifications</Popover.Title>
                <Popover.Description>You are all caught up.</Popover.Description>
                <Popover.Close data-testid="p1-close">Close</Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </section>

      <section data-fixture="popover-handle">
        <div>
          <button type="button" data-testid="p9-move" onClick={movePopover}>
            Open from outside
          </button>
          <output data-testid="p9-state">{popoverTold()}</output>
        </div>
        <Popover.Root id="p9" actionsRef={popoverHandle}>
          <Popover.Trigger data-testid="p9-trigger">Details</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} data-testid="p9-positioner">
              <Popover.Popup class="popup" aria-label="Details" data-testid="p9-popup">
                <Popover.Close data-testid="p9-close">Close</Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </section>

      <section data-fixture="select">
        <form data-testid="s1-form">
          <Select.Root
            id="s1"
            name="fruit"
            value={fruit()}
            onValueChange={(value) => setFruit(value as string | null)}
          >
            <Select.Trigger data-testid="s1-trigger">
              <Select.Value placeholder="Pick a fruit" data-testid="s1-value" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner sideOffset={4} data-testid="s1-positioner">
                <Select.Popup class="popup" data-testid="s1-popup">
                  <For each={FRUITS}>
                    {(each) => (
                      <Select.Item
                        value={each}
                        disabled={each === "Blueberry"}
                        class="item"
                        data-testid={`s1-${each}`}
                      >
                        <Select.ItemText>{each}</Select.ItemText>
                        <Select.ItemIndicator>✓</Select.ItemIndicator>
                      </Select.Item>
                    )}
                  </For>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </form>
        <output data-testid="s1-output">{fruit() ?? "none"}</output>
        <div class="bar">
          <Select.Root id="ss1" presentation="sheet" defaultValue="Banana">
            <Select.Trigger data-testid="ss1-trigger">
              <Select.Value placeholder="Pick a fruit" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Backdrop class="backdrop" data-testid="ss1-backdrop" />
              <Select.Positioner class="sheet" data-testid="ss1-positioner">
                <Select.Popup class="popup" data-testid="ss1-popup">
                  <For each={FRUITS}>
                    {(each) => (
                      <Select.Item value={each} class="item" data-testid={`ss1-${each}`}>
                        <Select.ItemText>{each}</Select.ItemText>
                      </Select.Item>
                    )}
                  </For>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </div>
      </section>
      <section data-fixture="select-multiple">
        <form class="bar" data-testid="sm1-form">
          <Select.Root
            id="sm1"
            name="basket"
            multiple
            values={basket()}
            onValuesChange={(next) => setBasket(next as string[])}
          >
            <Select.Trigger data-testid="sm1-trigger">
              <Select.Value placeholder="Pick fruits" data-testid="sm1-value" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner sideOffset={4} data-testid="sm1-positioner">
                <Select.Popup class="popup" data-testid="sm1-popup">
                  <For each={FRUITS}>
                    {(each) => (
                      <Select.Item
                        value={each}
                        disabled={each === "Blueberry"}
                        class="item"
                        data-testid={`sm1-${each}`}
                      >
                        <Select.ItemText>{each}</Select.ItemText>
                        <Select.ItemIndicator>✓</Select.ItemIndicator>
                      </Select.Item>
                    )}
                  </For>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
          <button type="reset" data-testid="sm1-reset">
            Reset
          </button>
        </form>
        <output data-testid="sm1-output">{basket().join(",") || "none"}</output>
        <Select.Root id="sm2" items={SIZES} defaultValue="m">
          <Select.Trigger data-testid="sm2-trigger">
            <Select.Value data-testid="sm2-value">
              {(value, label) => (
                <>
                  {label()} ({String(value())})
                </>
              )}
            </Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4} data-testid="sm2-positioner">
              <Select.Popup class="popup" data-testid="sm2-popup">
                <For each={SIZE_KEYS}>
                  {(each) => (
                    <Select.Item value={each} class="item" data-testid={`sm2-${each}`}>
                      <Select.ItemText>{SIZES[each]}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Select.Root id="sm3" items={SIZES} multiple defaultValue={["l", "s"]}>
          <Select.Trigger data-testid="sm3-trigger">
            <Select.Value class="bar" data-testid="sm3-value">
              {(_values: Accessor<readonly string[]>, labels) => (
                <For each={labels()}>{(label) => <b>{label}</b>}</For>
              )}
            </Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4} data-testid="sm3-positioner">
              <Select.Popup class="popup" data-testid="sm3-popup">
                <For each={SIZE_KEYS}>
                  {(each) => (
                    <Select.Item value={each} class="item" data-testid={`sm3-${each}`}>
                      <Select.ItemText>{SIZES[each]}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <form class="bar" data-testid="sm4-form">
          <Select.Root
            id="sm4"
            name="city"
            defaultValue={CITIES[2]}
            itemToStringLabel={cityName}
            itemToStringValue={cityCode}
          >
            <Select.Trigger data-testid="sm4-trigger">
              <Select.Value data-testid="sm4-value" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner sideOffset={4} data-testid="sm4-positioner">
                <Select.Popup class="popup" data-testid="sm4-popup">
                  <For each={CITIES}>
                    {(each) => (
                      <Select.Item value={each} class="item" data-testid={`sm4-${each.code}`}>
                        <Select.ItemText>{each.name}</Select.ItemText>
                      </Select.Item>
                    )}
                  </For>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </form>
      </section>
      <section data-fixture="control">
        <button type="button" data-testid="hc-follow" onClick={follow}>
          Follow
        </button>
        <button type="button" data-testid="hd5-open" onClick={() => dialogHandle.current?.open()}>
          Open from outside
        </button>
        <button type="button" data-testid="hs5-open" onClick={() => selectHandle.current?.open()}>
          Pick from outside
        </button>
        <output data-testid="hd5-state">{dialogFollowed()}</output>
        <output data-testid="hs5-state">{selectFollowed()}</output>
        <Dialog.Root id="hd5" actionsRef={dialogHandle}>
          <Dialog.Trigger data-testid="hd5-trigger">Open dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop class="backdrop" data-testid="hd5-backdrop" />
            <Dialog.Popup class="dialog" data-testid="hd5-popup">
              <Dialog.Title>Followed</Dialog.Title>
              <Dialog.Close data-testid="hd5-close">Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <Select.Root id="hs5" defaultValue="Apple" actionsRef={selectHandle}>
          <Select.Trigger data-testid="hs5-trigger">
            <Select.Value placeholder="Pick a fruit" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4} data-testid="hs5-positioner">
              <Select.Popup class="popup" data-testid="hs5-popup">
                <For each={["Apple", "Pear"]}>
                  {(each) => (
                    <Select.Item value={each} class="item" data-testid={`hs5-${each}`}>
                      <Select.ItemText>{each}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </section>
      <section data-fixture="menu">
        <Menu.Root id="mn1">
          <Menu.Trigger data-testid="mn1-trigger">File</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={4} data-testid="mn1-positioner">
              <Menu.Popup class="popup" data-testid="mn1-popup">
                <Menu.GroupLabel data-testid="mn1-lone">Document</Menu.GroupLabel>
                <Menu.Item class="item" data-testid="mn1-new" onClick={() => setAction("new")}>
                  <span>New</span>
                  <kbd aria-hidden="true">⌘N</kbd>
                </Menu.Item>
                <Menu.Item class="item" disabled data-testid="mn1-open">
                  Open
                </Menu.Item>
                <Menu.Item class="item" data-testid="mn1-print" onClick={() => setAction("print")}>
                  Print
                </Menu.Item>
                <Menu.Separator data-testid="mn1-separator" />
                <Menu.CheckboxItem class="item" defaultChecked data-testid="mn1-wrap">
                  <Menu.CheckboxItemIndicator>✓</Menu.CheckboxItemIndicator>
                  <span>Word wrap</span>
                </Menu.CheckboxItem>
                <Menu.Group id="mn1-g" data-testid="mn1-group">
                  <Menu.GroupLabel data-testid="mn1-label">View</Menu.GroupLabel>
                  <Menu.RadioGroup
                    value={view()}
                    onValueChange={(next) => setView(next as string)}
                    data-testid="mn1-views"
                  >
                    <Menu.RadioItem value="list" class="item" data-testid="mn1-list">
                      <Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
                      <span>List</span>
                    </Menu.RadioItem>
                    <Menu.RadioItem value="grid" class="item" data-testid="mn1-grid">
                      <Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
                      <span>Grid</span>
                    </Menu.RadioItem>
                  </Menu.RadioGroup>
                </Menu.Group>
                <Menu.SubmenuRoot id="mn1s">
                  <Menu.SubmenuTrigger class="item" data-testid="mn1-share">
                    Share
                  </Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner data-testid="mn1s-positioner">
                      <Menu.Popup class="popup" data-testid="mn1s-popup">
                        <Menu.Item
                          class="item"
                          data-testid="mn1s-mail"
                          onClick={() => setAction("mail")}
                        >
                          Mail
                        </Menu.Item>
                        <Menu.Item
                          class="item"
                          data-testid="mn1s-link"
                          onClick={() => setAction("link")}
                        >
                          Link
                        </Menu.Item>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <output data-testid="mn1-output">
          {action()} {view()}
        </output>
      </section>
      <section data-fixture="context-menu">
        <ContextMenu.Root id="cm1">
          <ContextMenu.Trigger class="area" data-testid="cm1-area">
            Press here
          </ContextMenu.Trigger>
          <ContextMenu.Portal>
            <ContextMenu.Positioner alignOffset={4} data-testid="cm1-positioner">
              <ContextMenu.Popup class="popup" aria-label="Actions" data-testid="cm1-popup">
                <ContextMenu.Item
                  class="item"
                  data-testid="cm1-copy"
                  onClick={() => setPicked("cm1-copy")}
                >
                  Copy
                </ContextMenu.Item>
                <ContextMenu.Item
                  class="item"
                  data-testid="cm1-paste"
                  onClick={() => setPicked("cm1-paste")}
                >
                  Paste
                </ContextMenu.Item>
              </ContextMenu.Popup>
            </ContextMenu.Positioner>
          </ContextMenu.Portal>
        </ContextMenu.Root>
      </section>

      <section data-fixture="menu-handle">
        <div>
          <button type="button" data-testid="m9-move" onClick={moveMenu}>
            Open the menu
          </button>
          <output data-testid="m9-state">{menuTold()}</output>
          <button type="button" data-testid="cm9-move" onClick={moveContextMenu}>
            Open the area's
          </button>
          <output data-testid="cm9-state">{contextMenuTold()}</output>
        </div>
        <Menu.Root id="m9" actionsRef={menuHandle}>
          <Menu.Trigger data-testid="m9-trigger">Actions</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner data-testid="m9-positioner">
              <Menu.Popup class="popup" aria-label="Actions" data-testid="m9-popup">
                <Menu.Item class="item" data-testid="m9-copy">
                  Copy
                </Menu.Item>
                <Menu.Item class="item" data-testid="m9-paste">
                  Paste
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <ContextMenu.Root id="cm9" actionsRef={contextMenuHandle}>
          <ContextMenu.Trigger class="area" data-testid="cm9-area">
            Press here
          </ContextMenu.Trigger>
          <ContextMenu.Portal>
            <ContextMenu.Positioner data-testid="cm9-positioner">
              <ContextMenu.Popup class="popup" aria-label="Actions" data-testid="cm9-popup">
                <ContextMenu.Item class="item" data-testid="cm9-copy">
                  Copy
                </ContextMenu.Item>
                <ContextMenu.Item class="item" data-testid="cm9-paste">
                  Paste
                </ContextMenu.Item>
              </ContextMenu.Popup>
            </ContextMenu.Positioner>
          </ContextMenu.Portal>
        </ContextMenu.Root>
      </section>
      <section data-fixture="menubar">
        <Menubar id="mb1" class="bar" data-testid="mb1">
          <Menu.Root id="mb1f">
            <Menu.Trigger data-testid="mb1-file">File</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="mb1f-positioner">
                <Menu.Popup class="popup" data-testid="mb1f-popup">
                  <Menu.Item
                    class="item"
                    data-testid="mb1f-new"
                    onClick={() => setPicked("mb1f-new")}
                  >
                    New
                  </Menu.Item>
                  <Menu.Item
                    class="item"
                    data-testid="mb1f-save"
                    onClick={() => setPicked("mb1f-save")}
                  >
                    Save
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <Menu.Root id="mb1e">
            <Menu.Trigger data-testid="mb1-edit">Edit</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="mb1e-positioner">
                <Menu.Popup class="popup" data-testid="mb1e-popup">
                  <Menu.Item
                    class="item"
                    data-testid="mb1e-undo"
                    onClick={() => setPicked("mb1e-undo")}
                  >
                    Undo
                  </Menu.Item>
                  <Menu.SubmenuRoot id="mb1em">
                    <Menu.SubmenuTrigger class="item" data-testid="mb1e-find">
                      Find
                    </Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner data-testid="mb1em-positioner">
                        <Menu.Popup class="popup" data-testid="mb1em-popup">
                          <Menu.Item
                            class="item"
                            data-testid="mb1em-next"
                            onClick={() => setPicked("mb1em-next")}
                          >
                            Next
                          </Menu.Item>
                        </Menu.Popup>
                      </Menu.Positioner>
                    </Menu.Portal>
                  </Menu.SubmenuRoot>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <Menu.Root id="mb1v" disabled>
            <Menu.Trigger data-testid="mb1-view">View</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="mb1v-positioner">
                <Menu.Popup class="popup" data-testid="mb1v-popup">
                  <Menu.Item
                    class="item"
                    data-testid="mb1v-zoom"
                    onClick={() => setPicked("mb1v-zoom")}
                  >
                    Zoom
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <Menu.Root id="mb1h">
            <Menu.Trigger data-testid="mb1-help">Help</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="mb1h-positioner">
                <Menu.Popup class="popup" data-testid="mb1h-popup">
                  <Menu.Item
                    class="item"
                    data-testid="mb1h-about"
                    onClick={() => setPicked("mb1h-about")}
                  >
                    About
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </Menubar>
        <output data-testid="mb1-output">{picked()}</output>
      </section>
      <section data-fixture="listbox">
        <Listbox.Root
          id="lb1"
          aria-label="Fruit"
          value={chosen()}
          onValueChange={(next) => setChosen(next as string[])}
          data-testid="lb1"
        >
          <For each={FRUITS}>
            {(each) => (
              <Listbox.Item
                value={each}
                disabled={each === "Blueberry"}
                class="item"
                data-testid={`lb1-${each}`}
              >
                <span>{each}</span>
                <Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
              </Listbox.Item>
            )}
          </For>
        </Listbox.Root>
        <Listbox.Root id="lb2" aria-label="Plans" multiple data-testid="lb2">
          <Listbox.Group id="lb2-g" data-testid="lb2-group">
            <Listbox.GroupLabel data-testid="lb2-label">Plans</Listbox.GroupLabel>
            <For each={PLANS}>
              {(each) => (
                <Listbox.Item value={each} class="item" data-testid={`lb2-${each}`}>
                  <span>{each}</span>
                </Listbox.Item>
              )}
            </For>
          </Listbox.Group>
        </Listbox.Root>
        <output data-testid="lb1-output">{chosen().join(",")}</output>
      </section>
      <section data-fixture="combobox">
        <form data-testid="cb1-form">
          <Combobox.Root
            id="cb1"
            name="pick"
            autoHighlight
            value={pick()}
            onValueChange={(next) => setPick(next as string | null)}
            onHighlightedValueChange={(next) => setCb1Lit(next as string | null)}
          >
            <Combobox.Input aria-label="Fruit" data-testid="cb1-input" />
            <Combobox.Trigger aria-label="Show fruits" data-testid="cb1-trigger">
              ▾
            </Combobox.Trigger>
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="cb1-positioner">
                <Combobox.Popup class="popup" aria-label="Fruits" data-testid="cb1-popup">
                  <For each={FRUITS}>
                    {(each) => (
                      <Combobox.Item
                        value={each}
                        id={`cb1-${each}`}
                        disabled={each === "Blueberry"}
                        class="item"
                        data-testid={`cb1-${each}`}
                      >
                        <span>{each}</span>
                        <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
                      </Combobox.Item>
                    )}
                  </For>
                  <Combobox.Empty data-testid="cb1-empty">No fruit</Combobox.Empty>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </form>
        <output data-testid="cb1-output">{pick() ?? "none"}</output>
        <output data-testid="cb1-lit">{cb1Lit() ?? "none"}</output>
      </section>

      <section data-fixture="combobox-handle">
        <div>
          <button type="button" data-testid="cb9-move" onClick={moveCombobox}>
            Open the combobox
          </button>
          <output data-testid="cb9-state">{comboboxTold()}</output>
          <button type="button" data-testid="ac9-move" onClick={moveAutocomplete}>
            Open the autocomplete
          </button>
          <output data-testid="ac9-state">{autocompleteTold()}</output>
        </div>
        <div>
          <Combobox.Root id="cb9" actionsRef={comboboxHandle}>
            <Combobox.Input aria-label="Fruit" data-testid="cb9-input" />
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="cb9-positioner">
                <Combobox.Popup class="popup" aria-label="Fruit" data-testid="cb9-popup">
                  <Combobox.Item id="cb9-Apple" value="Apple" class="item" data-testid="cb9-Apple">
                    Apple
                  </Combobox.Item>
                  <Combobox.Item id="cb9-Pear" value="Pear" class="item" data-testid="cb9-Pear">
                    Pear
                  </Combobox.Item>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </div>
        <div>
          <Autocomplete.Root id="ac9" actionsRef={autocompleteHandle}>
            <Autocomplete.Input aria-label="Any fruit" data-testid="ac9-input" />
            <Autocomplete.Portal>
              <Autocomplete.Positioner sideOffset={4} data-testid="ac9-positioner">
                <Autocomplete.Popup class="popup" aria-label="Any fruit" data-testid="ac9-popup">
                  <Autocomplete.Item
                    id="ac9-Apple"
                    value="Apple"
                    class="item"
                    data-testid="ac9-Apple"
                  >
                    Apple
                  </Autocomplete.Item>
                  <Autocomplete.Item id="ac9-Pear" value="Pear" class="item" data-testid="ac9-Pear">
                    Pear
                  </Autocomplete.Item>
                </Autocomplete.Popup>
              </Autocomplete.Positioner>
            </Autocomplete.Portal>
          </Autocomplete.Root>
        </div>
      </section>
      <section data-fixture="menu-more">
        <div class="bar">
          <button type="button" data-testid="mm1-outside" onClick={() => setOutside(outside() + 1)}>
            Outside
          </button>
          <Menu.Root id="mm1" modal>
            <Menu.Trigger data-testid="mm1-trigger">Modal</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="mm1-positioner">
                <Menu.Popup class="popup" data-testid="mm1-popup">
                  <Menu.Item class="item" data-testid="mm1-plain">
                    Plain
                  </Menu.Item>
                  <Menu.LinkItem class="item" href="#mm1-linked" data-testid="mm1-link">
                    Link
                  </Menu.LinkItem>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
        <Menubar id="vb1" orientation="vertical" class="column" data-testid="vb1">
          <Menu.Root id="vb1a">
            <Menu.Trigger data-testid="vb1-one">One</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="vb1a-positioner">
                <Menu.Popup class="popup" data-testid="vb1a-popup">
                  <Menu.Item class="item" data-testid="vb1a-x">
                    Alpha
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <Menu.Root id="vb1b">
            <Menu.Trigger data-testid="vb1-two">Two</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="vb1b-positioner">
                <Menu.Popup class="popup" data-testid="vb1b-popup">
                  <Menu.Item class="item" data-testid="vb1b-x">
                    Beta
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </Menubar>
        <output data-testid="mm1-output">{outside()}</output>
      </section>
      <section data-fixture="toolbar">
        <ToggleGroup
          aria-label="Alignment"
          value={align()}
          onValueChange={(next) => setAlign(next as string[])}
          class="bar"
          data-testid="tg1"
        >
          <Toggle value="left" data-testid="tg1-left">
            Left
          </Toggle>
          <Toggle value="centre" data-testid="tg1-centre">
            Centre
          </Toggle>
          <Toggle value="justify" disabled data-testid="tg1-justify">
            Justify
          </Toggle>
          <Toggle value="right" data-testid="tg1-right">
            Right
          </Toggle>
        </ToggleGroup>
        <output data-testid="tg1-output">{align().join(",")}</output>
        <ToggleGroup aria-label="Kept" class="bar" data-testid="tg2">
          <Toggle
            value="kept"
            onPressedChange={(_pressed, details) => details.cancel()}
            data-testid="tg2-kept"
          >
            Kept
          </Toggle>
          <Toggle defaultPressed data-testid="tg2-own">
            Own
          </Toggle>
        </ToggleGroup>
        <Toolbar.Root aria-label="Editing" loopFocus class="bar" data-testid="tb1">
          <Toolbar.Button data-testid="tb1-save">Save</Toolbar.Button>
          <Toolbar.Button disabled focusableWhenDisabled={false} data-testid="tb1-gone">
            Gone
          </Toolbar.Button>
          <Toolbar.Link href="#tb1-help" data-testid="tb1-link">
            Help
          </Toolbar.Link>
          <Toolbar.Separator data-testid="tb1-line" />
          <Toolbar.Input aria-label="Zoom" value="100" data-testid="tb1-zoom" />
          <Toolbar.Group data-testid="tb1-group">
            <ToggleGroup multiple aria-label="Marks" class="bar" data-testid="tb1-marks">
              <Toggle value="bold" data-testid="tb1-bold">
                Bold
              </Toggle>
              <Toggle value="italic" data-testid="tb1-italic">
                Italic
              </Toggle>
            </ToggleGroup>
          </Toolbar.Group>
          <Toggle data-testid="tb1-pin">Pin</Toggle>
        </Toolbar.Root>
        <Toolbar.Root aria-label="Locked" class="bar" data-testid="tb2">
          <Toolbar.Button data-testid="tb2-first">First</Toolbar.Button>
          <Toolbar.Group disabled data-testid="tb2-set">
            <Toolbar.Button data-testid="tb2-cut">Cut</Toolbar.Button>
            <Toolbar.Link href="#tb2-help" data-testid="tb2-help">
              Help
            </Toolbar.Link>
            <Toggle data-testid="tb2-mark">Mark</Toggle>
          </Toolbar.Group>
          <Toolbar.Button data-testid="tb2-last">Last</Toolbar.Button>
        </Toolbar.Root>
      </section>
      <section data-fixture="scroll-area">
        <ScrollArea.Root class="scroll" data-testid="sa1">
          <ScrollArea.Viewport class="scroll-view" data-testid="sa1-view">
            <ScrollArea.Content data-testid="sa1-content">
              <div class={tall() ? "scroll-tall" : "scroll-short"} data-testid="sa1-box">
                Content
              </div>
            </ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar class="scroll-bar" data-testid="sa1-y">
            <ScrollArea.Thumb class="scroll-thumb" data-testid="sa1-y-thumb" />
          </ScrollArea.Scrollbar>
          <ScrollArea.Scrollbar orientation="horizontal" class="scroll-bar" data-testid="sa1-x">
            <ScrollArea.Thumb class="scroll-thumb" data-testid="sa1-x-thumb" />
          </ScrollArea.Scrollbar>
          <ScrollArea.Corner class="scroll-corner" data-testid="sa1-corner" />
        </ScrollArea.Root>
        <button type="button" data-testid="sa1-grow" onClick={() => setTall(!tall())}>
          Grow
        </button>
        <ScrollArea.Root class="scroll-wide" data-testid="sa2">
          <ScrollArea.Viewport class="scroll-view" data-testid="sa2-view">
            <div class="scroll-pictures" data-testid="sa2-row">
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  src={rowLoaded() ? WIDE : undefined}
                  alt=""
                  data-testid="sa2-picture-1"
                />
              </div>
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  src={rowLoaded() ? WIDE : undefined}
                  alt=""
                  data-testid="sa2-picture-2"
                />
              </div>
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  src={rowLoaded() ? WIDE : undefined}
                  alt=""
                  data-testid="sa2-picture-3"
                />
              </div>
            </div>
            <ScrollArea.Scrollbar orientation="horizontal" class="scroll-bar" data-testid="sa2-x">
              <ScrollArea.Thumb class="scroll-thumb" data-testid="sa2-x-thumb" />
            </ScrollArea.Scrollbar>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar class="scroll-bar" data-testid="sa2-y">
            <ScrollArea.Thumb class="scroll-thumb" data-testid="sa2-y-thumb" />
          </ScrollArea.Scrollbar>
          <ScrollArea.Corner class="scroll-corner" data-testid="sa2-corner" />
        </ScrollArea.Root>
        <button type="button" data-testid="sa2-load" onClick={() => setRowLoaded(true)}>
          Load pictures
        </button>
      </section>
      <section data-fixture="navigation-menu">
        <NavigationMenu.Root id="nm1" aria-label="Site" data-testid="nm1">
          <NavigationMenu.List class="nav-list" data-testid="nm1-list">
            <NavigationMenu.Item value="products">
              <NavigationMenu.Trigger class="nav-trigger" data-testid="nm1-products">
                <span>Products</span>
                <NavigationMenu.Icon>▾</NavigationMenu.Icon>
              </NavigationMenu.Trigger>
              <NavigationMenu.Content class="nav-content" data-testid="nm1-products-content">
                <NavigationMenu.Link href="#apps" data-testid="nm1-apps">
                  apps
                </NavigationMenu.Link>
                <NavigationMenu.Link href="#tools" data-testid="nm1-tools">
                  tools
                </NavigationMenu.Link>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            <NavigationMenu.Item>
              <NavigationMenu.Trigger class="nav-trigger" data-testid="nm1-docs">
                <span>Docs</span>
                <NavigationMenu.Icon>▾</NavigationMenu.Icon>
              </NavigationMenu.Trigger>
              <NavigationMenu.Content class="nav-content nav-narrow" data-testid="nm1-docs-content">
                <NavigationMenu.Link href="#guide" data-testid="nm1-guide">
                  guide
                </NavigationMenu.Link>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            <NavigationMenu.Item>
              <NavigationMenu.Link href="#pricing" active data-testid="nm1-pricing">
                Pricing
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          </NavigationMenu.List>
          <NavigationMenu.Portal>
            <NavigationMenu.Positioner sideOffset={4} data-testid="nm1-positioner">
              <NavigationMenu.Popup class="popup" data-testid="nm1-popup">
                <NavigationMenu.Viewport data-testid="nm1-viewport" />
              </NavigationMenu.Popup>
            </NavigationMenu.Positioner>
          </NavigationMenu.Portal>
        </NavigationMenu.Root>
      </section>

      <section data-fixture="navigation-handle">
        <div>
          <button type="button" data-testid="nm9-move" onClick={moveNavigation}>
            Show the docs
          </button>
          <output data-testid="nm9-state">{navigationTold()}</output>
        </div>
        <NavigationMenu.Root
          id="nm9"
          actionsRef={navigationHandle}
          aria-label="Outside"
          data-testid="nm9"
        >
          <NavigationMenu.List class="nav-list" data-testid="nm9-list">
            <NavigationMenu.Item value="products">
              <NavigationMenu.Trigger class="nav-trigger" data-testid="nm9-products">
                Products
              </NavigationMenu.Trigger>
              <NavigationMenu.Content class="nav-content" data-testid="nm9-products-content">
                <NavigationMenu.Link href="#prices" data-testid="nm9-prices">
                  prices
                </NavigationMenu.Link>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            <NavigationMenu.Item value="docs">
              <NavigationMenu.Trigger class="nav-trigger" data-testid="nm9-docs">
                Docs
              </NavigationMenu.Trigger>
              <NavigationMenu.Content class="nav-content" data-testid="nm9-docs-content">
                <NavigationMenu.Link href="#guides" data-testid="nm9-guides">
                  guides
                </NavigationMenu.Link>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          </NavigationMenu.List>
          <NavigationMenu.Portal>
            <NavigationMenu.Positioner sideOffset={4} data-testid="nm9-positioner">
              <NavigationMenu.Popup class="popup" data-testid="nm9-popup">
                <NavigationMenu.Viewport data-testid="nm9-viewport" />
              </NavigationMenu.Popup>
            </NavigationMenu.Positioner>
          </NavigationMenu.Portal>
        </NavigationMenu.Root>
      </section>
      <section data-fixture="virtual">
        <Listbox.Root
          id="vl1"
          aria-label="Rows"
          virtualized={ROWS}
          class="virtual"
          data-testid="vl1"
          onScroll={(event: { currentTarget: HTMLElement }) =>
            setFirst(firstRow(event.currentTarget.scrollTop))
          }
        >
          <div class="virtual-space">
            <For each={rowsFrom(first())}>
              {(each) => (
                <Listbox.Item
                  value={each}
                  index={each}
                  class="item virtual-row"
                  style={{ top: `${each * VROW}px` }}
                  data-testid={`vl1-${each}`}
                >
                  {`Row ${each}`}
                </Listbox.Item>
              )}
            </For>
          </div>
        </Listbox.Root>
        <Combobox.Root
          id="cp1"
          inline
          autoHighlight
          onValueChange={(next) => setRan(next as string)}
        >
          <Combobox.Input aria-label="Command" data-testid="cp1-input" />
          <Combobox.Popup class="palette" aria-label="Commands" data-testid="cp1-list">
            <For each={COMMANDS}>
              {(each) => (
                <Combobox.Item
                  value={each}
                  id={`cp1-${each}`}
                  class="item"
                  data-testid={`cp1-${each}`}
                >
                  {each}
                </Combobox.Item>
              )}
            </For>
            <Combobox.Empty data-testid="cp1-empty">Nothing found</Combobox.Empty>
          </Combobox.Popup>
        </Combobox.Root>
        <output data-testid="cp1-output">{ran()}</output>
        <Command.Root
          id="vc1"
          loop
          virtualized={RUNS}
          class="command"
          data-testid="vc1"
          onSelect={(next: string) => setRunRan(next)}
        >
          <Command.Input aria-label="Run" data-testid="vc1-input" />
          <Command.List
            class="virtual"
            aria-label="Runs"
            data-testid="vc1-list"
            onScroll={(event: { currentTarget: HTMLElement }) =>
              setRunFirst(firstRow(event.currentTarget.scrollTop))
            }
          >
            <div class="virtual-space">
              <For each={rowsFrom(runFirst())}>
                {(each) => (
                  <Command.Item
                    index={each}
                    id={`vc1-${each}`}
                    class="item virtual-row"
                    style={{ top: `${each * VROW}px` }}
                    data-testid={`vc1-${each}`}
                  >
                    {`Row ${each}`}
                  </Command.Item>
                )}
              </For>
            </div>
          </Command.List>
        </Command.Root>
        <output data-testid="vc1-output">{runRan()}</output>
        <Field.Root id="fcb" name="city" data-testid="fcb">
          <Field.Label data-testid="fcb-label">City</Field.Label>
          <Combobox.Root id="fcbc" required autoHighlight>
            <Combobox.Input data-testid="fcb-input" />
            <Combobox.Clear aria-label="Clear" data-testid="fcb-clear">
              ×
            </Combobox.Clear>
            <Combobox.Portal>
              <Combobox.Positioner data-testid="fcb-positioner">
                <Combobox.Popup class="popup" aria-label="Cities" data-testid="fcb-popup">
                  <Combobox.Item value="Oslo" id="fcb-Oslo" class="item" data-testid="fcb-Oslo">
                    Oslo
                  </Combobox.Item>
                  <Combobox.Item value="Rome" id="fcb-Rome" class="item" data-testid="fcb-Rome">
                    Rome
                  </Combobox.Item>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </Field.Root>
        <form data-testid="cbm-form">
          <Combobox.Root
            id="cbm"
            autoHighlight
            name="tags"
            multiple
            value={tags()}
            onValueChange={(next) => setTags(next as string[])}
          >
            <Combobox.Chips class="bar" data-testid="cbm-chips">
              <For each={tags()}>
                {(each) => (
                  <Combobox.Chip value={each} class="chip" data-testid={`cbm-chip-${each}`}>
                    <span>{each}</span>
                    <Combobox.ChipRemove
                      aria-label={`Remove ${each}`}
                      data-testid={`cbm-remove-${each}`}
                    >
                      ×
                    </Combobox.ChipRemove>
                  </Combobox.Chip>
                )}
              </For>
              <Combobox.Input aria-label="Tags" data-testid="cbm-input" />
            </Combobox.Chips>
            <Combobox.Portal>
              <Combobox.Positioner data-testid="cbm-positioner">
                <Combobox.Popup class="popup" aria-label="Tags" data-testid="cbm-popup">
                  <For each={COMMANDS}>
                    {(each) => (
                      <Combobox.Item
                        value={each}
                        id={`cbm-${each}`}
                        class="item"
                        data-testid={`cbm-${each}`}
                      >
                        {each}
                      </Combobox.Item>
                    )}
                  </For>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </form>
      </section>
      <section data-fixture="widgets">
        <form data-testid="otp1-form">
          <Otp.Root
            id="otp1"
            length={4}
            name="code"
            class="otp"
            data-testid="otp1"
            onValueComplete={(next: string) => setCode(next)}
          >
            <Otp.Input
              id="otp1-entry"
              aria-label="Code"
              class="otp-input"
              data-testid="otp1-input"
            />
            <Otp.Group class="otp-group">
              <Otp.Slot index={0} class="otp-slot" data-testid="otp1-0">
                <Otp.Caret class="otp-caret" />
              </Otp.Slot>
              <Otp.Slot index={1} class="otp-slot" data-testid="otp1-1">
                <Otp.Caret class="otp-caret" />
              </Otp.Slot>
            </Otp.Group>
            <Otp.Separator class="otp-mark" />
            <Otp.Group class="otp-group">
              <Otp.Slot index={2} class="otp-slot" data-testid="otp1-2">
                <Otp.Caret class="otp-caret" />
              </Otp.Slot>
              <Otp.Slot index={3} class="otp-slot" data-testid="otp1-3">
                <Otp.Caret class="otp-caret" />
              </Otp.Slot>
            </Otp.Group>
          </Otp.Root>
        </form>
        <output data-testid="otp1-output">{code()}</output>
        <div class="otp-row">
          <Otp.Root id="otp2" length={2} validationType="alpha" class="otp" data-testid="otp2">
            <Otp.Input aria-label="Letters" class="otp-input" data-testid="otp2-input" />
            <Otp.Group class="otp-group">
              <Otp.Slot index={0} class="otp-slot" data-testid="otp2-0" />
              <Otp.Slot index={1} class="otp-slot" data-testid="otp2-1" />
            </Otp.Group>
          </Otp.Root>
          <Otp.Root id="otp3" length={3} pattern="[A-F0-9]" class="otp" data-testid="otp3">
            <Otp.Input aria-label="Hex" class="otp-input" data-testid="otp3-input" />
            <Otp.Group class="otp-group">
              <Otp.Slot index={0} class="otp-slot" data-testid="otp3-0" />
              <Otp.Slot index={1} class="otp-slot" data-testid="otp3-1" />
              <Otp.Slot index={2} class="otp-slot" data-testid="otp3-2" />
            </Otp.Group>
          </Otp.Root>
        </div>
        <Resizable.Group
          id="rs1"
          class="split"
          data-testid="rs1"
          onSizesChange={(next: number[]) => setShares(next.map(Math.round).join(","))}
        >
          <Resizable.Panel defaultSize={25} minSize={10} class="split-panel" data-testid="rs1-a">
            A
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize" class="split-bar" data-testid="rs1-bar" />
          <Resizable.Panel defaultSize={75} class="split-panel" data-testid="rs1-b">
            B
          </Resizable.Panel>
        </Resizable.Group>
        <output data-testid="rs1-output">{shares()}</output>
        <Resizable.Group
          id="rs2"
          class="split"
          data-testid="rs2"
          defaultLayout={{ "rs2-main": 75, "rs2-side": 25 }}
          actionsRef={splitActions}
          onLayoutChange={(layout: ResizableLayout) =>
            setLaidOut(
              Object.entries(layout)
                .map(([key, share]) => `${key}:${Math.round(share)}`)
                .join(",")
            )
          }
        >
          <Resizable.Panel id="rs2-main" class="split-panel" data-testid="rs2-main">
            Main
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize the side" class="split-bar" data-testid="rs2-bar" />
          <Resizable.Panel
            id="rs2-side"
            minSize="60px"
            collapsible
            collapsedSize="20px"
            onResize={(size: number) => setSideSize(String(Math.round(size)))}
            class="split-panel"
            data-testid="rs2-side"
          >
            Side
          </Resizable.Panel>
        </Resizable.Group>
        <div class="item">
          <output data-testid="rs2-output">{laidOut()}</output>
          <output data-testid="rs2-side-size">{sideSize()}</output>
          <button
            type="button"
            data-testid="rs2-collapse"
            onClick={() => splitActions.current?.collapse("rs2-side")}
          >
            Fold
          </button>
          <button
            type="button"
            data-testid="rs2-resize"
            onClick={() => splitActions.current?.resize("rs2-side", "120px")}
          >
            Wider
          </button>
        </div>
      </section>
      <section data-fixture="pieces">
        <QrCode.Root id="qr1" value="https://kirana.style" class="qr" data-testid="qr1">
          <QrCode.Frame aria-label="A link" class="qr-frame" data-testid="qr1-frame">
            <QrCode.Pattern data-testid="qr1-pattern" />
          </QrCode.Frame>
        </QrCode.Root>
        <Autosize.Textarea aria-label="Note" rows={1} class="note" data-testid="au1" />
        <Carousel.Root
          id="cr1"
          aria-label="Pictures"
          class="carousel"
          data-testid="cr1"
          labels={{ roleDescription: "carrousel", itemRoleDescription: "diapositive" }}
          onIndexChange={(next: number) => setSlide(String(next))}
        >
          <Carousel.Viewport class="carousel-view" data-testid="cr1-view">
            <Carousel.Item index={0} class="carousel-item" data-testid="cr1-0">
              One
            </Carousel.Item>
            <Carousel.Item class="carousel-item" data-testid="cr1-1">
              Two
            </Carousel.Item>
            <Carousel.Item index={2} class="carousel-item" data-testid="cr1-2">
              Three
            </Carousel.Item>
          </Carousel.Viewport>
          <Carousel.Previous data-testid="cr1-previous">Previous</Carousel.Previous>
          <Carousel.Next data-testid="cr1-next">Next</Carousel.Next>
          <Carousel.Indicator index={0} aria-label="Slide 1" data-testid="cr1-dot-0" />
          <Carousel.Indicator index={1} aria-label="Slide 2" data-testid="cr1-dot-1" />
          <Carousel.Indicator index={2} aria-label="Slide 3" data-testid="cr1-dot-2" />
        </Carousel.Root>
        <output data-testid="cr1-output">{slide()}</output>
        <button type="button" data-testid="cr2-play" onClick={() => setTurning(!turning())}>
          {turning() ? "Pause" : "Play"}
        </button>
        <button type="button" data-testid="cr2-first" onClick={() => turnings.current?.goTo(0)}>
          First
        </button>
        <button type="button" data-testid="cr2-follow" onClick={followTurning}>
          Follow
        </button>
        <output data-testid="cr2-followed">{turned()}</output>
        <Carousel.Root
          id="cr2"
          aria-label="Turning"
          aria-roledescription="gallery"
          class="carousel"
          data-testid="cr2"
          count={3}
          autoplay={300}
          playing={turning()}
          onPlayingChange={(next: boolean) => setTurning(next)}
          actionsRef={turnings}
          render={(props, state) => (
            <div {...props()}>
              {props().children}
              <output data-testid="cr2-state">
                {`${state().index + 1} of ${state().count}${state().atEnd ? ", the last" : ""}${state().playing ? ", playing" : ""}`}
              </output>
              <output data-testid="cr2-ways">
                {`${state().canPrevious ? "back" : ""}${state().canPrevious && state().canNext ? " and " : ""}${state().canNext ? "on" : ""}`}
              </output>
            </div>
          )}
        >
          <Carousel.Viewport class="carousel-view" data-testid="cr2-view">
            <Carousel.Item index={0} class="carousel-item" data-testid="cr2-0">
              One
            </Carousel.Item>
            <Carousel.Item
              index={1}
              aria-roledescription="photo"
              class="carousel-item"
              data-testid="cr2-1"
            >
              Two
            </Carousel.Item>
            <Carousel.Item index={2} class="carousel-item" data-testid="cr2-2">
              Three
            </Carousel.Item>
          </Carousel.Viewport>
        </Carousel.Root>
      </section>
      <section data-fixture="toast">
        <button
          type="button"
          data-testid="ts1-add"
          onClick={() =>
            toaster.add({ title: "Saved", description: "Your changes are kept.", type: "success" })
          }
        >
          Add a toast
        </button>
        <button
          type="button"
          data-testid="ts1-brief"
          onClick={() => toaster.add({ title: "Gone soon", duration: 300 })}
        >
          Add a brief toast
        </button>
        <button
          type="button"
          data-testid="ts1-undo"
          onClick={() =>
            toaster.add({
              title: "Deleted",
              action: { label: "Undo", onAction: () => setToastAction("undone") },
            })
          }
        >
          Add a toast with an action
        </button>
        <button
          type="button"
          data-testid="ts1-alert"
          onClick={() =>
            toaster.add({ title: "Connection lost", type: "error", priority: "assertive" })
          }
        >
          Add an urgent toast
        </button>
        <output data-testid="ts1-output">{toastAction()}</output>
        <Toast.Viewport id="ts1" toaster={toaster} class="toasts" data-testid="ts1">
          <Toast.List>
            {(toast) => (
              <Toast.Root toast={toast()} class="toast" data-testid={`ts1-${toast().id}`}>
                <Toast.Content class="toast-content" data-testid={`ts1-${toast().id}-content`}>
                  <Toast.Title class="toast-title">{toast().title}</Toast.Title>
                  <Toast.Description />
                </Toast.Content>
                <Toast.Action data-testid={`ts1-${toast().id}-action`} />
                <Toast.Close aria-label="Close" data-testid={`ts1-${toast().id}-close`}>
                  Close
                </Toast.Close>
              </Toast.Root>
            )}
          </Toast.List>
        </Toast.Viewport>
        <button
          type="button"
          data-testid="ts2-add"
          onClick={() => toaster.add({ title: "Up here", placement: "top" })}
        >
          Add a toast at the top
        </button>
        <Toast.Viewport
          id="ts2"
          toaster={toaster}
          placement="top"
          swipeDirection={["up", "right"]}
          class="toasts"
          data-testid="ts2"
        >
          <Toast.List>
            {(toast) => (
              <Toast.Root toast={toast()} class="toast" data-testid={`ts2-${toast().id}`}>
                <Toast.Content class="toast-content">
                  <Toast.Title class="toast-title">{toast().title}</Toast.Title>
                </Toast.Content>
                <Toast.Close aria-label="Close" data-testid={`ts2-${toast().id}-close`}>
                  Close
                </Toast.Close>
              </Toast.Root>
            )}
          </Toast.List>
        </Toast.Viewport>
      </section>
      <section data-fixture="sheets">
        <Drawer.Root
          id="dw1"
          onOpenChange={(open: boolean, details: { reason: string }) =>
            setDrawn(open ? "open" : details.reason)
          }
        >
          <Drawer.Trigger data-testid="dw1-trigger">Open drawer</Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Backdrop class="backdrop" data-testid="dw1-backdrop" />
            <Drawer.Popup class="drawer" data-testid="dw1-popup">
              <Drawer.Title>Filters</Drawer.Title>
              <button type="button" data-testid="dw1-apply">
                Apply
              </button>
              <Drawer.Close data-testid="dw1-close">Close</Drawer.Close>
            </Drawer.Popup>
          </Drawer.Portal>
        </Drawer.Root>
        <output data-testid="dw1-output">{drawn()}</output>
        <Drawer.Root
          id="dw2"
          snapPoints={[0.5, 1]}
          onSnapPointChange={(next: number | string) => setRests(String(next))}
        >
          <Drawer.Trigger data-testid="dw2-trigger">Open a drawer that rests</Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Backdrop class="backdrop" data-testid="dw2-backdrop" />
            <Drawer.Popup class="drawer" data-testid="dw2-popup">
              <Drawer.Title>Details</Drawer.Title>
              <Drawer.Close data-testid="dw2-close">Close</Drawer.Close>
            </Drawer.Popup>
          </Drawer.Portal>
        </Drawer.Root>
        <output data-testid="dw2-output">{rests()}</output>
        <MessageScroller.Root
          id="ms1"
          class="chat"
          data-testid="ms1"
          peek={20}
          labels={{ viewport: "Discussion" }}
          actionsRef={chatActions}
          onAtTopChange={(atTop) => setEnds((was) => ({ ...was, atTop }))}
          onAtBottomChange={(atBottom) => setEnds((was) => ({ ...was, atBottom }))}
          onCurrentItemChange={(value) => setTurn(value ?? "none")}
        >
          <MessageScroller.Viewport class="chat-view" data-testid="ms1-view">
            <MessageScroller.Content class="chat-lines" data-testid="ms1-content">
              <For each={chat()}>
                {(line) => (
                  <MessageScroller.Item
                    value={line.id}
                    anchor={line.anchor}
                    class="chat-line"
                    data-testid={`ms1-${line.id}`}
                  >
                    {line.text}
                  </MessageScroller.Item>
                )}
              </For>
            </MessageScroller.Content>
          </MessageScroller.Viewport>
          <div class="chat-bar">
            <MessageScroller.Button direction={firstWay()} data-testid="ms1-first">
              First
            </MessageScroller.Button>
            <MessageScroller.Button behavior="instant" data-testid="ms1-button">
              Newest
            </MessageScroller.Button>
            <button
              type="button"
              data-testid="ms1-goto"
              onClick={() => chatActions.current?.scrollToItem("m3")}
            >
              Go to message 3
            </button>
            <button
              type="button"
              data-testid="ms1-show"
              onClick={() =>
                chatActions.current?.scrollToItem("m5", { block: "end", behavior: "instant" })
              }
            >
              Show message 5
            </button>
            <output data-testid="ms1-where">{whereOf(ends())}</output>
            <output data-testid="ms1-current">{turn()}</output>
          </div>
        </MessageScroller.Root>
        <div class="chat-bar">
          <button type="button" data-testid="ms1-add" onClick={() => setChat(grow("add"))}>
            Add a message
          </button>
          <button type="button" data-testid="ms1-ask" onClick={() => setChat(grow("ask"))}>
            Ask
          </button>
          <button type="button" data-testid="ms1-older" onClick={() => setChat(grow("older"))}>
            Load older
          </button>
          <button
            type="button"
            data-testid="ms1-turn"
            onClick={() => setFirstWay((way) => (way === "top" ? "bottom" : "top"))}
          >
            Turn the first button
          </button>
        </div>
        <MessageScroller.Root
          id="ms2"
          class="chat"
          data-testid="ms2"
          initial="last-anchor"
          peek={20}
        >
          <MessageScroller.Viewport
            class="chat-view"
            data-testid="ms2-view"
            role="group"
            aria-label="Saved"
          >
            <MessageScroller.Content
              class="chat-lines"
              data-testid="ms2-content"
              role="list"
              aria-relevant="all"
            >
              <For each={SAVED}>
                {(line) => (
                  <MessageScroller.Item value={line.id} anchor={line.anchor} class="chat-line">
                    {line.text}
                  </MessageScroller.Item>
                )}
              </For>
            </MessageScroller.Content>
          </MessageScroller.Viewport>
        </MessageScroller.Root>
      </section>
      <section data-fixture="dates">
        <Calendar.Root
          id="cal1"
          locale="en-US"
          defaultFocusedValue="2026-03-15"
          class="calendar"
          data-testid="cal1"
          value={pickedDay()}
          onValueChange={(next) => {
            setPickedDay(next)
            setDated(String(next))
          }}
        >
          <Calendar.Previous aria-label="Previous month" data-testid="cal1-previous">
            Previous
          </Calendar.Previous>
          <Calendar.Heading data-testid="cal1-heading" />
          <Calendar.Next aria-label="Next month" data-testid="cal1-next">
            Next
          </Calendar.Next>
          <Calendar.Grid data-testid="cal1-grid">
            <thead>
              <tr>
                <Calendar.Weekdays>
                  {(weekday) => (
                    <Calendar.HeadCell weekday={weekday}>{weekday.short}</Calendar.HeadCell>
                  )}
                </Calendar.Weekdays>
              </tr>
            </thead>
            <tbody>
              <Calendar.Weeks>
                {(week) => (
                  <tr>
                    <For each={week}>
                      {(day) => (
                        <Calendar.Cell date={day.date}>
                          <Calendar.Day data-testid={`cal1-${day.date}`}>{day.label}</Calendar.Day>
                        </Calendar.Cell>
                      )}
                    </For>
                  </tr>
                )}
              </Calendar.Weeks>
            </tbody>
          </Calendar.Grid>
        </Calendar.Root>
        <output data-testid="cal1-output">{dated()}</output>
        <form data-testid="df1-form">
          <DateField.Root
            id="df1"
            locale="en-US"
            name="born"
            aria-label="Date of birth"
            class="date-field"
            data-testid="df1"
            onValueChange={(next: string | null) => setBorn(String(next))}
          >
            <DateField.Segments>
              {(segment) => (
                <DateField.Segment
                  segment={segment}
                  data-testid={`df1-${segment.type}-${segment.index}`}
                />
              )}
            </DateField.Segments>
            <DateField.Input />
          </DateField.Root>
        </form>
        <output data-testid="df1-output">{born()}</output>
        <DateField.Root
          id="df2"
          locale="en-US"
          calendarSystem={JAPANESE}
          defaultValue="2019-05-01"
          aria-label="Day of the era"
          class="date-field"
          data-testid="df2"
          onValueChange={(next: string | null) => setReign(String(next))}
        >
          <DateField.Segments>
            {(segment) => (
              <DateField.Segment
                segment={segment}
                data-testid={`df2-${segment.type}-${segment.index}`}
              />
            )}
          </DateField.Segments>
        </DateField.Root>
        <output data-testid="df2-output">{reign()}</output>
      </section>
      <section data-fixture="calendars">
        <Calendar.Root
          id="cal2"
          locale="en-US"
          mode="range"
          months={2}
          defaultMonth="2026-03-01"
          defaultFocusedValue="2026-03-15"
          class="calendar calendar-months"
          data-testid="cal2"
          value={pickedRange()}
          onValueChange={(next) => {
            setPickedRange(next)
            setStay(JSON.stringify(next))
          }}
        >
          <Calendar.Previous aria-label="Previous month" data-testid="cal2-previous">
            Previous
          </Calendar.Previous>
          <Calendar.Next aria-label="Next month" data-testid="cal2-next">
            Next
          </Calendar.Next>
          <div class="months">
            <Calendar.Months>
              {(month) => (
                <div data-testid={`cal2-month-${month.index}`}>
                  <Calendar.Heading data-testid={`cal2-heading-${month.index}`} />
                  <Calendar.Grid data-testid={`cal2-grid-${month.index}`}>
                    <thead>
                      <tr>
                        <Calendar.Weekdays>
                          {(weekday) => (
                            <Calendar.HeadCell weekday={weekday}>
                              {weekday.twoLetter}
                            </Calendar.HeadCell>
                          )}
                        </Calendar.Weekdays>
                      </tr>
                    </thead>
                    <tbody>
                      <Calendar.Weeks>
                        {(week) => (
                          <tr>
                            <For each={week}>
                              {(day) => (
                                <Calendar.Cell date={day.date}>
                                  <Calendar.Day
                                    date={day.date}
                                    data-testid={`cal2-${month.index}-${day.date}`}
                                  >
                                    {day.label}
                                  </Calendar.Day>
                                </Calendar.Cell>
                              )}
                            </For>
                          </tr>
                        )}
                      </Calendar.Weeks>
                    </tbody>
                  </Calendar.Grid>
                </div>
              )}
            </Calendar.Months>
          </div>
        </Calendar.Root>
        <output data-testid="cal2-output">{stay()}</output>
        <form data-testid="cal3-form">
          <Calendar.Root
            id="cal3"
            locale="en-US"
            mode="multiple"
            name="days"
            maxDays={3}
            required
            defaultValue={["2026-03-02"]}
            defaultFocusedValue="2026-03-15"
            class="calendar"
            data-testid="cal3"
            onValueChange={(next: unknown) => setChosenDays(String(next))}
          >
            <Calendar.Heading data-testid="cal3-heading" />
            <Calendar.Grid data-testid="cal3-grid">
              <tbody>
                <Calendar.Weeks>
                  {(week) => (
                    <tr>
                      <For each={week}>
                        {(day) => (
                          <Calendar.Cell date={day.date}>
                            <Calendar.Day date={day.date} data-testid={`cal3-${day.date}`}>
                              {day.label}
                            </Calendar.Day>
                          </Calendar.Cell>
                        )}
                      </For>
                    </tr>
                  )}
                </Calendar.Weeks>
              </tbody>
            </Calendar.Grid>
            <Calendar.Input data-testid="cal3-input" />
          </Calendar.Root>
          <button type="reset" data-testid="cal3-reset">
            Reset
          </button>
        </form>
        <output data-testid="cal3-output">{chosenDays()}</output>
        <Calendar.Root
          id="cal4"
          locale="en-US"
          month={shownMonth()}
          onMonthChange={(next: string) => setShownMonth(next)}
          defaultFocusedValue="2026-03-15"
          class="calendar"
          data-testid="cal4"
        >
          <Calendar.Previous aria-label="Previous month" data-testid="cal4-previous">
            Previous
          </Calendar.Previous>
          <Calendar.Heading data-testid="cal4-heading" />
          <Calendar.Next aria-label="Next month" data-testid="cal4-next">
            Next
          </Calendar.Next>
          <Calendar.Grid data-testid="cal4-grid">
            <tbody>
              <Calendar.Weeks>
                {(week) => (
                  <tr>
                    <For each={week}>
                      {(day) => (
                        <Calendar.Cell date={day.date}>
                          <Calendar.Day date={day.date} data-testid={`cal4-${day.date}`}>
                            {day.label}
                          </Calendar.Day>
                        </Calendar.Cell>
                      )}
                    </For>
                  </tr>
                )}
              </Calendar.Weeks>
            </tbody>
          </Calendar.Grid>
        </Calendar.Root>
        <button type="button" data-testid="cal4-jump" onClick={() => setShownMonth("2030-12-01")}>
          December 2030
        </button>
        <output data-testid="cal4-output">{shownMonth()}</output>
      </section>
      <section data-fixture="command">
        <Label for="in1" data-testid="in1-label">
          Name
        </Label>
        <Input id="in1" data-testid="in1" onValueChange={(next: string) => setNamed(next)} />
        <output data-testid="in1-output">{named()}</output>
        <Field.Root id="in2" name="email" data-testid="in2">
          <Label data-testid="in2-label">Email</Label>
          <Input type="email" required data-testid="in2-input" />
        </Field.Root>
        <Command.Root
          id="cm1"
          loop
          class="command"
          data-testid="cm1"
          onSelect={(next: string) => setDid(next)}
        >
          <Command.Input aria-label="Command" data-testid="cm1-input" />
          <Command.List class="palette" aria-label="Commands" data-testid="cm1-list">
            <Command.Group id="cm1-file" data-testid="cm1-file">
              <Command.GroupHeading data-testid="cm1-file-heading">File</Command.GroupHeading>
              <Command.Item value="new" id="cm1-new" class="item" data-testid="cm1-new">
                New
              </Command.Item>
              <Command.Item
                value="open"
                id="cm1-open"
                keywords={LOAD}
                class="item"
                data-testid="cm1-open"
              >
                Open
              </Command.Item>
            </Command.Group>
            <Command.Separator class="separator" data-testid="cm1-separator" />
            <Command.Group id="cm1-edit" data-testid="cm1-edit">
              <Command.GroupHeading data-testid="cm1-edit-heading">Edit</Command.GroupHeading>
              <Command.Item id="cm1-copy" class="item" data-testid="cm1-copy">
                Copy
              </Command.Item>
              <Command.Item
                value="paste"
                id="cm1-paste"
                disabled
                class="item"
                data-testid="cm1-paste"
              >
                Paste
              </Command.Item>
            </Command.Group>
            <Command.Empty data-testid="cm1-empty">Nothing found</Command.Empty>
          </Command.List>
        </Command.Root>
        <output data-testid="cm1-output">{did()}</output>
        <Command.Root
          id="cm2"
          class="command"
          data-testid="cm2"
          highlightedValue={cm2Lit()}
          onHighlightedValueChange={(next: string | null) => setCm2Lit(next)}
          onSelect={(next: string) => setCm2Ran((before) => `${before} root:${next}`)}
        >
          <Command.Input aria-label="Action" data-testid="cm2-input" />
          <Command.List class="palette" aria-label="Actions" data-testid="cm2-list">
            <Command.Group id="cm2-main" data-testid="cm2-main">
              <Command.Item
                value="alpha"
                id="cm2-alpha"
                class="item"
                data-testid="cm2-alpha"
                onSelect={cm2ByItem}
              >
                Alpha
              </Command.Item>
              <Command.Item
                value="beta"
                id="cm2-beta"
                class="item"
                data-testid="cm2-beta"
                onSelect={cm2ByItem}
              >
                Beta
              </Command.Item>
              <Command.Item
                value="create"
                id="cm2-create"
                alwaysRender
                class="item"
                data-testid="cm2-create"
                onSelect={cm2ByItem}
              >
                Create
              </Command.Item>
            </Command.Group>
            <Command.Group id="cm2-more" alwaysRender data-testid="cm2-more">
              <Command.GroupHeading data-testid="cm2-more-heading">More</Command.GroupHeading>
              <Command.Item value="gamma" id="cm2-gamma" class="item" data-testid="cm2-gamma">
                Gamma
              </Command.Item>
            </Command.Group>
            <Command.Empty data-testid="cm2-empty">Nothing found</Command.Empty>
          </Command.List>
        </Command.Root>
        <output data-testid="cm2-lit">{cm2Lit() ?? "none"}</output>
        <output data-testid="cm2-output">{cm2Ran()}</output>
        <button type="button" data-testid="cm2-none" onClick={() => setCm2Lit(null)}>
          None
        </button>
        <button type="button" data-testid="cm2-gamma-button" onClick={() => setCm2Lit("gamma")}>
          Gamma
        </button>
      </section>
      <section data-fixture="slider">
        <Slider.Root id="sl1" defaultValue={40} name="volume" data-testid="sl1">
          <Slider.Value data-testid="sl1-value" />
          <Slider.Control class="slider" data-testid="sl1-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" data-testid="sl1-fill" />
              <Slider.Thumb class="thumb" aria-label="Volume" data-testid="sl1-thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Slider.Root
          id="sl2"
          value={span()}
          onValueChange={(value) => setSpan(value as number[])}
          step={5}
          data-testid="sl2"
        >
          <Slider.Value data-testid="sl2-value" />
          <Slider.Control class="slider" data-testid="sl2-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" data-testid="sl2-fill" />
              <Slider.Thumb index={0} class="thumb" aria-label="From" data-testid="sl2-from" />
              <Slider.Thumb index={1} class="thumb" aria-label="To" data-testid="sl2-to" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <span data-testid="sl2-output">{span().join(",")}</span>
        <Slider.Root id="sl3" defaultValue={30} orientation="vertical" disabled data-testid="sl3">
          <Slider.Control class="slider" data-testid="sl3-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" data-testid="sl3-fill" />
              <Slider.Thumb class="thumb" aria-label="Level" data-testid="sl3-thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Slider.Root id="sl5" defaultValue={[20, 50, 80]} data-testid="sl5">
          <Slider.Control class="slider" data-testid="sl5-control">
            <Slider.Track class="slider-track">
              <Show when={low()}>
                <Slider.Thumb class="thumb" aria-label="Low" data-testid="sl5-low" />
              </Show>
              <Slider.Thumb class="thumb" aria-label="Middle" data-testid="sl5-middle" />
              <Slider.Thumb class="thumb" aria-label="High" data-testid="sl5-high" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <button data-testid="sl5-toggle" onClick={() => setLow((now) => !now)}>
          Low
        </button>
      </section>
      <section data-fixture="measures">
        <Slider.Root id="sl4" defaultValue={0} thumbAlignment="edge" data-testid="sl4">
          <Slider.Control class="slider" data-testid="sl4-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" data-testid="sl4-fill" />
              <Slider.Thumb
                class="thumb thumb-inside"
                aria-label="Inside"
                data-testid="sl4-thumb"
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Slider.Root
          id="sl6"
          min={-20}
          max={80}
          origin={0}
          defaultValue={30}
          thumbAlignment="edge"
          data-testid="sl6"
        >
          <Slider.Control class="slider" data-testid="sl6-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" data-testid="sl6-fill" />
              <Slider.Thumb
                class="thumb thumb-inside"
                aria-label="Balance"
                data-testid="sl6-thumb"
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Select.Root id="s3" defaultValue="Cherry">
          <Select.Trigger class="select-trigger" data-testid="s3-trigger">
            <Select.Value data-testid="s3-value" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner alignItemWithTrigger data-testid="s3-positioner">
              <Select.Popup class="popup" data-testid="s3-popup">
                <For each={FRUITS}>
                  {(each) => (
                    <Select.Item value={each} class="item" data-testid={`s3-${each}`}>
                      <Select.ItemText data-testid={`s3-${each}-text`}>{each}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </section>
      <section data-fixture="entry">
        <NumberField.Root
          id="nf1"
          name="qty"
          defaultValue={5}
          min={0}
          max={10}
          class="number-field"
          data-testid="nf1"
          labels={{ increment: "Augmenter", decrement: "Diminuer" }}
          onValueChange={(next: number | null) => setQty(String(next))}
        >
          <NumberField.ScrubArea class="scrub" data-testid="nf1-scrub">
            <span>Quantity</span>
            <NumberField.ScrubAreaCursor class="scrub-cursor" />
          </NumberField.ScrubArea>
          <NumberField.Group class="number-group" data-testid="nf1-group">
            <NumberField.Decrement data-testid="nf1-down">-</NumberField.Decrement>
            <NumberField.Input id="nf1-entry" aria-label="Quantity" data-testid="nf1-input" />
            <NumberField.Increment data-testid="nf1-up">+</NumberField.Increment>
          </NumberField.Group>
        </NumberField.Root>
        <output data-testid="nf1-output">{qty()}</output>
        <Autocomplete.Root
          id="ac1"
          name="place"
          onValueChange={(next: string) => setPlace(next)}
          onHighlightedValueChange={(next) => setAc1Lit(next)}
        >
          <Autocomplete.Input aria-label="Place" data-testid="ac1-input" />
          <Autocomplete.Portal>
            <Autocomplete.Positioner sideOffset={4} data-testid="ac1-positioner">
              <Autocomplete.Popup class="popup" aria-label="Places" data-testid="ac1-popup">
                <For each={PLACES}>
                  {(each) => (
                    <Autocomplete.Item
                      value={each}
                      id={`ac1-${each}`}
                      class="item"
                      data-testid={`ac1-${each}`}
                    >
                      {each}
                    </Autocomplete.Item>
                  )}
                </For>
                <Autocomplete.Empty data-testid="ac1-empty">No place</Autocomplete.Empty>
              </Autocomplete.Popup>
            </Autocomplete.Positioner>
          </Autocomplete.Portal>
        </Autocomplete.Root>
        <output data-testid="ac1-output">{place()}</output>
        <output data-testid="ac1-lit">{ac1Lit() ?? "none"}</output>
        <Select.Root id="s4" defaultValue="Row 1">
          <Select.Trigger data-testid="s4-trigger">
            <Select.Value data-testid="s4-value" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4} data-testid="s4-positioner">
              <Select.Popup class="popup arrowed" data-testid="s4-popup">
                <Select.ScrollUpArrow class="scroll-arrow" data-testid="s4-up" />
                <Select.List class="arrowed-list" data-testid="s4-list">
                  <For each={LINES}>
                    {(each) => (
                      <Select.Item value={each} class="item" data-testid={`s4-${each}`}>
                        <Select.ItemText>{each}</Select.ItemText>
                      </Select.Item>
                    )}
                  </For>
                </Select.List>
                <Select.ScrollDownArrow class="scroll-arrow" data-testid="s4-down" />
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Autocomplete.Root id="ac3" mode="both">
          <Autocomplete.Input aria-label="Place, completed" data-testid="ac3-input" />
          <Autocomplete.Portal>
            <Autocomplete.Positioner sideOffset={4} data-testid="ac3-positioner">
              <Autocomplete.Popup class="popup" aria-label="Places" data-testid="ac3-popup">
                <For each={PLACES}>
                  {(each) => (
                    <Autocomplete.Item
                      value={each}
                      id={`ac3-${each}`}
                      class="item"
                      data-testid={`ac3-${each}`}
                    >
                      {each}
                    </Autocomplete.Item>
                  )}
                </For>
              </Autocomplete.Popup>
            </Autocomplete.Positioner>
          </Autocomplete.Portal>
        </Autocomplete.Root>
      </section>
      <section data-fixture="picking">
        <DatePicker.Root
          id="dk1"
          locale="en-US"
          name="due"
          defaultValue="2026-03-14"
          onValueChange={(next: string | null) => setDue(String(next))}
        >
          <DatePicker.Field aria-label="Due" class="date-field" data-testid="dk1-field">
            <DatePicker.Segments>
              {(segment) => (
                <DatePicker.Segment
                  segment={segment}
                  data-testid={`dk1-${segment.type}-${segment.index}`}
                />
              )}
            </DatePicker.Segments>
            <DatePicker.Input />
          </DatePicker.Field>
          <DatePicker.Trigger aria-label="Pick a day" data-testid="dk1-trigger">
            Pick
          </DatePicker.Trigger>
          <DatePicker.Portal>
            <DatePicker.Positioner sideOffset={4} data-testid="dk1-positioner">
              <DatePicker.Popup class="popup" aria-label="Calendar" data-testid="dk1-popup">
                <DatePicker.Calendar class="calendar" data-testid="dk1-calendar">
                  <DatePicker.Previous aria-label="Previous month" data-testid="dk1-previous">
                    Previous
                  </DatePicker.Previous>
                  <DatePicker.Heading data-testid="dk1-heading" />
                  <DatePicker.Next aria-label="Next month" data-testid="dk1-next">
                    Next
                  </DatePicker.Next>
                  <DatePicker.Grid data-testid="dk1-grid">
                    <thead>
                      <tr>
                        <DatePicker.Weekdays>
                          {(weekday) => (
                            <DatePicker.HeadCell weekday={weekday}>
                              {weekday.short}
                            </DatePicker.HeadCell>
                          )}
                        </DatePicker.Weekdays>
                      </tr>
                    </thead>
                    <tbody>
                      <DatePicker.Weeks>
                        {(week) => (
                          <tr>
                            <For each={week}>
                              {(day) => (
                                <DatePicker.Cell date={day.date}>
                                  <DatePicker.Day date={day.date} data-testid={`dk1-${day.date}`}>
                                    {day.label}
                                  </DatePicker.Day>
                                </DatePicker.Cell>
                              )}
                            </For>
                          </tr>
                        )}
                      </DatePicker.Weeks>
                    </tbody>
                  </DatePicker.Grid>
                </DatePicker.Calendar>
              </DatePicker.Popup>
            </DatePicker.Positioner>
          </DatePicker.Portal>
        </DatePicker.Root>
        <output data-testid="dk1-output">{due()}</output>
        <DatePicker.Root
          id="dk2"
          mode="range"
          locale="en-US"
          name="trip"
          defaultMonth="2026-03-01"
          onValueChange={(next) => setTrip(JSON.stringify(next))}
        >
          <DatePicker.Field
            range="start"
            aria-label="Arrival"
            class="date-field"
            data-testid="dk2-start"
          >
            <DatePicker.Segments>
              {(segment) => (
                <DatePicker.Segment
                  segment={segment}
                  data-testid={`dk2-start-${segment.type}-${segment.index}`}
                />
              )}
            </DatePicker.Segments>
            <DatePicker.Input />
          </DatePicker.Field>
          <DatePicker.Field
            range="end"
            aria-label="Departure"
            class="date-field"
            data-testid="dk2-end"
          >
            <DatePicker.Segments>
              {(segment) => (
                <DatePicker.Segment
                  segment={segment}
                  data-testid={`dk2-end-${segment.type}-${segment.index}`}
                />
              )}
            </DatePicker.Segments>
            <DatePicker.Input />
          </DatePicker.Field>
          <DatePicker.Trigger aria-label="Pick the days" data-testid="dk2-trigger">
            Pick
          </DatePicker.Trigger>
          <DatePicker.Clear data-testid="dk2-clear">Clear</DatePicker.Clear>
          <DatePicker.Preset
            value={{ start: "2026-03-09", end: "2026-03-15" }}
            data-testid="dk2-week"
          >
            A week
          </DatePicker.Preset>
          <DatePicker.Portal>
            <DatePicker.Positioner sideOffset={4} data-testid="dk2-positioner">
              <DatePicker.Popup class="popup" aria-label="Calendar" data-testid="dk2-popup">
                <DatePicker.Calendar class="calendar" data-testid="dk2-calendar">
                  <DatePicker.Previous aria-label="Previous month" data-testid="dk2-previous">
                    Previous
                  </DatePicker.Previous>
                  <DatePicker.Heading data-testid="dk2-heading" />
                  <DatePicker.Next aria-label="Next month" data-testid="dk2-next">
                    Next
                  </DatePicker.Next>
                  <DatePicker.Grid data-testid="dk2-grid">
                    <thead>
                      <tr>
                        <DatePicker.Weekdays>
                          {(weekday) => (
                            <DatePicker.HeadCell weekday={weekday}>
                              {weekday.short}
                            </DatePicker.HeadCell>
                          )}
                        </DatePicker.Weekdays>
                      </tr>
                    </thead>
                    <tbody>
                      <DatePicker.Weeks>
                        {(week) => (
                          <tr>
                            <For each={week}>
                              {(day) => (
                                <DatePicker.Cell date={day.date}>
                                  <DatePicker.Day date={day.date} data-testid={`dk2-${day.date}`}>
                                    {day.label}
                                  </DatePicker.Day>
                                </DatePicker.Cell>
                              )}
                            </For>
                          </tr>
                        )}
                      </DatePicker.Weeks>
                    </tbody>
                  </DatePicker.Grid>
                </DatePicker.Calendar>
              </DatePicker.Popup>
            </DatePicker.Positioner>
          </DatePicker.Portal>
        </DatePicker.Root>
        <output data-testid="dk2-output">{trip()}</output>
        <Pagination.Root
          id="pg1"
          count={200}
          class="pagination"
          data-testid="pg1"
          labels={{
            previous: "Page précédente",
            next: "Page suivante",
            page: (page: number) => `Aller à la page ${page}`,
          }}
          onPageChange={(next: number) => setPaged(String(next))}
        >
          <Pagination.Previous data-testid="pg1-previous">Previous</Pagination.Previous>
          <Pagination.Items>
            {(entry) =>
              entry.type === "page" ? (
                <Pagination.Item page={entry.page} data-testid={`pg1-${entry.page}`}>
                  {entry.page}
                </Pagination.Item>
              ) : (
                <Pagination.Ellipsis data-testid={`pg1-${entry.key}`}>…</Pagination.Ellipsis>
              )
            }
          </Pagination.Items>
          <Pagination.Next data-testid="pg1-next">Next</Pagination.Next>
        </Pagination.Root>
        <output data-testid="pg1-output">{paged()}</output>
        <Select.Root id="s5" defaultValue="Apple">
          <Select.Trigger data-testid="s5-trigger">
            <Select.Value data-testid="s5-value" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4} data-testid="s5-positioner">
              <Select.Popup class="popup" data-testid="s5-popup">
                <Select.GroupLabel data-testid="s5-lone">Produce</Select.GroupLabel>
                <Select.Group id="s5-fruit" data-testid="s5-fruit">
                  <Select.GroupLabel data-testid="s5-fruit-label">Fruit</Select.GroupLabel>
                  <Select.Item value="Apple" class="item" data-testid="s5-Apple">
                    <Select.ItemText>Apple</Select.ItemText>
                  </Select.Item>
                  <Select.Item value="Pear" class="item" data-testid="s5-Pear">
                    <Select.ItemText>Pear</Select.ItemText>
                  </Select.Item>
                </Select.Group>
                <Select.Separator data-testid="s5-separator" />
                <Select.Group id="s5-roots" data-testid="s5-roots">
                  <Select.GroupLabel data-testid="s5-roots-label">Roots</Select.GroupLabel>
                  <Select.Item value="Carrot" class="item" data-testid="s5-Carrot">
                    <Select.ItemText>Carrot</Select.ItemText>
                  </Select.Item>
                </Select.Group>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </section>
      <section data-fixture="groups">
        <Autocomplete.Root id="ac2" defaultValue="Par">
          <Autocomplete.Input aria-label="City" data-testid="ac2-input" />
          <Autocomplete.Portal>
            <Autocomplete.Positioner sideOffset={4} data-testid="ac2-positioner">
              <Autocomplete.Popup class="popup" aria-label="Cities" data-testid="ac2-popup">
                <Autocomplete.GroupLabel data-testid="ac2-lone">Cities</Autocomplete.GroupLabel>
                <Autocomplete.Group id="ac2-north" data-testid="ac2-north">
                  <Autocomplete.GroupLabel data-testid="ac2-north-label">
                    North
                  </Autocomplete.GroupLabel>
                  <Autocomplete.Item value="Oslo" id="ac2-Oslo" class="item" data-testid="ac2-Oslo">
                    Oslo
                  </Autocomplete.Item>
                </Autocomplete.Group>
                <Autocomplete.Separator data-testid="ac2-separator" />
                <Autocomplete.Group id="ac2-west" data-testid="ac2-west">
                  <Autocomplete.GroupLabel data-testid="ac2-west-label">
                    West
                  </Autocomplete.GroupLabel>
                  <Autocomplete.Item
                    value="Paris"
                    id="ac2-Paris"
                    class="item"
                    data-testid="ac2-Paris"
                  >
                    Paris
                  </Autocomplete.Item>
                </Autocomplete.Group>
              </Autocomplete.Popup>
            </Autocomplete.Positioner>
          </Autocomplete.Portal>
        </Autocomplete.Root>
      </section>
      <section data-fixture="container">
        <div ref={setBox} data-testid="pc1-box" />
        <PortalProvider container={box()}>
          <Popover.Root id="pc1">
            <Popover.Trigger data-testid="pc1-trigger">Open in the box</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner sideOffset={4} data-testid="pc1-positioner">
                <Popover.Popup class="popup" aria-label="In the box" data-testid="pc1-popup">
                  Inside
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </PortalProvider>
      </section>
      <section data-fixture="field">
        <Form
          errors={rejected()}
          onFormSubmit={(values) => setSent(JSON.stringify(values))}
          data-testid="f1"
        >
          <Fieldset.Root id="fs1" data-testid="fs1">
            <Fieldset.Legend data-testid="fs1-legend">Account</Fieldset.Legend>
            <Field.Root id="fd1" name="email" data-testid="fd1">
              <Field.Label data-testid="fd1-label">Email</Field.Label>
              <Field.Control type="email" required data-testid="fd1-control" />
              <Field.Description data-testid="fd1-description">Your work address</Field.Description>
              <Field.Error data-testid="fd1-error" />
              <Field.Validity>
                {(validity) => <span data-testid="fd1-validity">{word(validity().valid)}</span>}
              </Field.Validity>
            </Field.Root>
            <Field.Root
              id="fd2"
              name="user"
              validationMode="onBlur"
              validate={taken}
              data-testid="fd2"
            >
              <Field.Label>User</Field.Label>
              <Field.Control data-testid="fd2-control" />
              <Field.Error data-testid="fd2-error" />
            </Field.Root>
          </Fieldset.Root>
          <button type="submit" data-testid="f1-submit">
            Send
          </button>
        </Form>
        <button data-testid="f1-reject" onClick={() => setRejected({ user: "Reserved" })}>
          Reject
        </button>
        <span data-testid="f1-sent">{sent()}</span>
        <Field.Root id="fd3" validationMode="onBlur" data-testid="fd3">
          <Field.Label data-testid="fd3-label">Code</Field.Label>
          <Field.Control id="fd3-own" required data-testid="fd3-control" />
          <Field.Error data-testid="fd3-error" />
          <Field.Error match="valueMissing" data-testid="fd3-missing" />
        </Field.Root>
      </section>

      <section data-fixture="field-handles">
        <div>
          <button type="button" data-testid="fd9-move" onClick={moveField}>
            Check the email
          </button>
          <output data-testid="fd9-state">{fieldTold()}</output>
          <button type="button" data-testid="fm9-move" onClick={moveForm}>
            Check the form
          </button>
          <output data-testid="fm9-state">{formTold()}</output>
        </div>
        <Form actionsRef={formHandle} aria-label="Outside" data-testid="fm9">
          <Field.Root id="fd9-email" name="email" actionsRef={fieldHandle} data-testid="fd9-email">
            <Field.Label>Email</Field.Label>
            <Field.Control required data-testid="fd9-email-control" />
            <Field.Error data-testid="fd9-email-error" />
          </Field.Root>
          <Field.Root id="fd9-city" name="city" data-testid="fd9-city">
            <Field.Label>City</Field.Label>
            <Field.Control required data-testid="fd9-city-control" />
            <Field.Error data-testid="fd9-city-error" />
          </Field.Root>
        </Form>
      </section>
      <section data-fixture="field-controls">
        <Form onFormSubmit={(values) => setSent2(JSON.stringify(values))} data-testid="f2">
          <Field.Root id="fc1" name="terms" data-testid="fc1">
            <Checkbox.Root required class="box" data-testid="fc1-box">
              <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
            </Checkbox.Root>
            <Field.Label data-testid="fc1-label">Accept</Field.Label>
            <Field.Error data-testid="fc1-error" />
          </Field.Root>
          <Field.Root id="fc2" name="plan" data-testid="fc2">
            <Field.Label data-testid="fc2-label">Plan</Field.Label>
            <RadioGroup.Root required data-testid="fc2-group">
              <RadioGroup.Item value="free" class="radio" data-testid="fc2-free" />
              <RadioGroup.Item value="pro" class="radio" data-testid="fc2-pro" />
            </RadioGroup.Root>
            <Field.Error data-testid="fc2-error" />
          </Field.Root>
          <Field.Root id="fc3" name="level" disabled data-testid="fc3">
            <Field.Label>Level</Field.Label>
            <Slider.Root defaultValue={10} data-testid="fc3-slider">
              <Slider.Control class="slider">
                <Slider.Track class="slider-track">
                  <Slider.Thumb class="thumb" data-testid="fc3-thumb" />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          </Field.Root>
          <Field.Root id="fc4" name="alerts" data-testid="fc4">
            <Field.Label data-testid="fc4-label">Alerts</Field.Label>
            <Switch.Root class="switch" data-testid="fc4-switch">
              <Switch.Thumb class="thumb" />
            </Switch.Root>
          </Field.Root>
          <Field.Root id="fc5" name="fruit" data-testid="fc5">
            <Field.Label data-testid="fc5-label">Fruit</Field.Label>
            <Select.Root id="fc5s" required>
              <Select.Trigger data-testid="fc5-trigger">
                <Select.Value placeholder="Pick a fruit" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner sideOffset={4}>
                  <Select.Popup class="popup" data-testid="fc5-popup">
                    <Select.Item value="Apple" class="item" data-testid="fc5-Apple">
                      <Select.ItemText>Apple</Select.ItemText>
                    </Select.Item>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
            <Field.Error data-testid="fc5-error" />
          </Field.Root>
          <button type="submit" data-testid="f2-submit">
            Send
          </button>
        </Form>
        <span data-testid="f2-sent">{sent2()}</span>
        <Field.Root id="fc6" name="title" validationMode="onBlur" data-testid="fc6">
          <Field.Label data-testid="fc6-label">Title</Field.Label>
          <Editable.Root required placeholder="Untitled" class="item" data-testid="fc6-editable">
            <Editable.Preview class="editable-preview" data-testid="fc6-preview" />
            <Editable.Input id="fc6-own" data-testid="fc6-input" />
          </Editable.Root>
          <Field.Error data-testid="fc6-error" />
        </Field.Root>
        <Field.Root id="fc7" name="at" validationMode="onBlur" data-testid="fc7">
          <Field.Label data-testid="fc7-label">At</Field.Label>
          <TimeField.Root required locale="en-US" class="date-field" data-testid="fc7-time">
            <TimeField.Segments>
              {(segment) => (
                <TimeField.Segment
                  segment={segment}
                  data-testid={`fc7-${segment.type}-${segment.index}`}
                />
              )}
            </TimeField.Segments>
            <TimeField.Input />
          </TimeField.Root>
          <Field.Error data-testid="fc7-error" />
        </Field.Root>
        {/* Controls that mark every part of theirs with the field's state: filled and invalid. */}
        <Field.Root id="fc8" name="score" invalid data-testid="fc8">
          <Rating.Root
            id="fc8r"
            defaultValue={2}
            aria-label="Stars"
            class="rating"
            data-testid="fc8-rating"
          >
            <Rating.Items>
              {(star) => (
                <Rating.Item place={star} class="star" data-testid={`fc8-${star}`}>
                  ★
                </Rating.Item>
              )}
            </Rating.Items>
          </Rating.Root>
        </Field.Root>
        <Field.Root id="fc9" name="labels" invalid data-testid="fc9">
          <TagsInput.Root id="fc9t" defaultValue={["red"]} class="tags" data-testid="fc9-tags">
            <TagsInput.List class="item" aria-label="Tags" data-testid="fc9-list">
              <TagsInput.Items>
                {(entry) => (
                  <TagsInput.Item entry={entry} class="tag" data-testid="fc9-item">
                    <TagsInput.ItemText data-testid="fc9-text" />
                  </TagsInput.Item>
                )}
              </TagsInput.Items>
            </TagsInput.List>
            <TagsInput.Input aria-label="Add a tag" data-testid="fc9-input" />
          </TagsInput.Root>
        </Field.Root>
        <Field.Root id="fc10" name="uploads" invalid data-testid="fc10">
          <FileUpload.Root id="fc10u" class="upload" data-testid="fc10-upload">
            <FileUpload.Trigger data-testid="fc10-trigger">Browse</FileUpload.Trigger>
          </FileUpload.Root>
        </Field.Root>
        <Field.Root id="fc11" name="shade" invalid data-testid="fc11">
          <ColorPicker.Root
            id="fc11p"
            defaultValue="#336699"
            class="item"
            data-testid="fc11-picker"
          >
            <ColorPicker.Swatch class="swatch" data-testid="fc11-swatch" />
            <ColorPicker.ValueText data-testid="fc11-text" />
          </ColorPicker.Root>
        </Field.Root>
      </section>
      <section data-fixture="checkbox-group">
        <form data-testid="cg1-form">
          <CheckboxGroup
            id="cg1"
            value={toppings()}
            onValueChange={setToppings}
            allValues={TOPPINGS}
            class="bar"
            data-testid="cg1"
          >
            <Checkbox.Root
              parent
              id="cg1-all-input"
              class="box"
              aria-label="All"
              data-testid="cg1-all"
            >
              <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
            </Checkbox.Root>
            <For each={TOPPINGS}>
              {(each) => (
                <Checkbox.Root
                  id={`cg1-${each}-input`}
                  name="topping"
                  value={each}
                  class="box"
                  aria-label={each}
                  data-testid={`cg1-${each}`}
                >
                  <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
                </Checkbox.Root>
              )}
            </For>
          </CheckboxGroup>
          <button type="reset" data-testid="cg1-reset">
            Reset
          </button>
        </form>
        <output data-testid="cg1-output">{toppings().join(",")}</output>
        <Field.Root id="cg2" name="extras" data-testid="cg2">
          <Field.Label data-testid="cg2-label">Extras</Field.Label>
          <CheckboxGroup defaultValue={["napkins"]} class="bar" data-testid="cg2-group">
            <For each={EXTRAS}>
              {(each) => (
                <Checkbox.Root
                  id={`cg2-${each}-input`}
                  value={each}
                  class="box"
                  aria-label={each}
                  data-testid={`cg2-${each}`}
                >
                  <Checkbox.Indicator class="mark">✓</Checkbox.Indicator>
                </Checkbox.Root>
              )}
            </For>
          </CheckboxGroup>
        </Field.Root>
      </section>
      <section data-fixture="read-only">
        <Slider.Root id="ro1" defaultValue={40} readOnly data-testid="ro1">
          <Slider.Control class="slider" data-testid="ro1-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="fill" />
              <Slider.Thumb class="thumb" aria-label="Level" data-testid="ro1-thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Select.Root id="ro2" defaultValue="Banana" readOnly>
          <Select.Trigger data-testid="ro2-trigger">
            <Select.Value data-testid="ro2-value" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={4}>
              <Select.Popup class="popup" data-testid="ro2-popup">
                <For each={LOCKED}>
                  {(each) => (
                    <Select.Item value={each} class="item" data-testid={`ro2-${each}`}>
                      <Select.ItemText>{each}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </section>
      <section data-fixture="direction">
        <button
          type="button"
          data-testid="dir-turn"
          onClick={() => setReading((now) => (now === "rtl" ? "ltr" : "rtl"))}
        >
          Turn
        </button>
        <div dir={reading()} data-testid="dir-box">
          <DirectionProvider direction={reading()}>
            <Tabs.Root id="dt1" defaultValue="one" data-testid="dt1">
              <Tabs.List class="tabs" data-testid="dt1-list">
                <Tabs.Tab value="one" data-testid="dt1-one">
                  One
                </Tabs.Tab>
                <Tabs.Tab value="two" data-testid="dt1-two">
                  Two
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="one">First</Tabs.Panel>
              <Tabs.Panel value="two">Second</Tabs.Panel>
            </Tabs.Root>
            <Slider.Root id="ds1" defaultValue={40} data-testid="ds1">
              <Slider.Control class="slider" data-testid="ds1-control">
                <Slider.Track class="slider-track">
                  <Slider.Indicator class="fill" />
                  <Slider.Thumb class="thumb" aria-label="Volume" data-testid="ds1-thumb" />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
            <Popover.Root id="dp1">
              <Popover.Trigger data-testid="dp1-trigger">Open popover</Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner sideOffset={8} align="start" data-testid="dp1-positioner">
                  <Popover.Popup class="popup" data-testid="dp1-popup">
                    <Popover.Title>Notifications</Popover.Title>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
            <button type="button" data-testid="dd1-open" onClick={() => setDirDialog(true)}>
              Open dialog
            </button>
            <Dialog.Root
              id="dd1"
              open={dirDialog()}
              onOpenChange={(next: boolean) => setDirDialog(next)}
            >
              <Dialog.Portal>
                <Dialog.Popup class="dialog" data-testid="dd1-popup">
                  <Dialog.Title>Settings</Dialog.Title>
                  <Dialog.Close data-testid="dd1-close">Close</Dialog.Close>
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
          </DirectionProvider>
        </div>
      </section>

      <section data-fixture="placing">
        <div dir="rtl" data-testid="pl1-box">
          <Popover.Root id="pl1">
            <Popover.Trigger data-testid="pl1-trigger">Beside</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner side="inline-end" sideOffset={8} data-testid="pl1-positioner">
                <Popover.Popup class="popup" data-testid="pl1-popup">
                  <Popover.Title>Beside</Popover.Title>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
        <div class="bar">
          <Popover.Root id="pl2">
            <Popover.Trigger data-testid="pl2-trigger">Anchored</Popover.Trigger>
            <span ref={setFirstAnchor} id="pl2-first" class="anchor" data-testid="pl2-first">
              First
            </span>
            <span ref={setSecondAnchor} id="pl2-second" class="anchor" data-testid="pl2-second">
              Second
            </span>
            <Popover.Portal>
              <Popover.Positioner
                anchor={() => (moved() ? secondAnchor() : firstAnchor())}
                align="start"
                sideOffset={4}
                data-testid="pl2-positioner"
              >
                <Popover.Popup class="popup" data-testid="pl2-popup">
                  <Popover.Title>Anchored</Popover.Title>
                  <button
                    type="button"
                    data-testid="pl2-move"
                    onClick={() => setMoved((now) => !now)}
                  >
                    Move
                  </button>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
        <div class="bar">
          <Combobox.Root
            id="pl3"
            value={sought()}
            onValueChange={(next) => setSought(next as string | null)}
          >
            <Combobox.Trigger data-testid="pl3-trigger">Pick a fruit</Combobox.Trigger>
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="pl3-positioner">
                <Combobox.Popup class="popup" aria-label="Pick a fruit" data-testid="pl3-popup">
                  <Combobox.Input
                    class="search"
                    aria-label="Search fruits"
                    data-testid="pl3-input"
                  />
                  <Combobox.List aria-label="Fruits" data-testid="pl3-list">
                    <For each={FRUITS}>
                      {(each) => (
                        <Combobox.Item
                          value={each}
                          id={`pl3-${each}`}
                          class="item"
                          data-testid={`pl3-${each}`}
                        >
                          {each}
                        </Combobox.Item>
                      )}
                    </For>
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
          <output data-testid="pl3-output">{sought() ?? "none"}</output>
        </div>
      </section>
      <section data-fixture="popover-more">
        <div class="bar">
          <Popover.Root id="pm1" modal>
            <Popover.Trigger data-testid="pm1-trigger">Modal popover</Popover.Trigger>
            <Popover.Portal>
              <Popover.Backdrop class="backdrop" data-testid="pm1-backdrop" />
              <Popover.Positioner
                sideOffset={8}
                arrowPadding={8}
                sticky
                data-testid="pm1-positioner"
              >
                <Popover.Popup class="popup pointed" data-testid="pm1-popup">
                  <Popover.Arrow class="arrow" data-testid="pm1-arrow" />
                  <Popover.Title>Modal</Popover.Title>
                  <button type="button" data-testid="pm1-first">
                    First
                  </button>
                  <Popover.Close data-testid="pm1-close">Close</Popover.Close>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
          <Popover.Root id="pm2" modal="trap-focus">
            <Popover.Trigger openOnHover delay={50} data-testid="pm2-trigger">
              Hover popover
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner sideOffset={8} data-testid="pm2-positioner">
                <Popover.Popup class="popup" data-testid="pm2-popup">
                  <Popover.Title>Hovered</Popover.Title>
                  <button type="button" data-testid="pm2-first">
                    First
                  </button>
                  <Popover.Close data-testid="pm2-close">Close</Popover.Close>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
          <Popover.Root id="pm3">
            <Popover.Trigger data-testid="pm3-trigger">Placed popover</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner
                side="top"
                align="start"
                positionMethod="fixed"
                sideOffset={anchorHigh}
                collisionPadding={{ left: 12, right: 12 }}
                collisionAvoidance={{ side: "none" }}
                data-testid="pm3-positioner"
              >
                <Popover.Popup class="popup" aria-label="Placed" data-testid="pm3-popup">
                  Placed
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </section>
      <section data-fixture="combobox-data">
        <div class="bar">
          <Combobox.Root
            id="cd1"
            items={PANTRY}
            autoHighlight
            onInputValueChange={(text) => setLooked(text)}
          >
            <Combobox.Trigger data-testid="cd1-trigger">
              <span data-testid="cd1-value">
                <Combobox.Value placeholder="Pick one" />
              </span>
            </Combobox.Trigger>
            <Combobox.Status data-testid="cd1-status">{pantryLeft(looked())}</Combobox.Status>
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="cd1-positioner">
                <Combobox.Popup class="popup" aria-label="Pantry" data-testid="cd1-popup">
                  <Combobox.Input
                    class="search"
                    aria-label="Search the pantry"
                    data-testid="cd1-input"
                  />
                  <Combobox.List aria-label="Pantry" data-testid="cd1-list">
                    <Combobox.Collection>
                      {(group) => (
                        <Combobox.Group
                          id={`cd1-g-${group.value}`}
                          data-testid={`cd1-g-${group.value}`}
                        >
                          <Combobox.GroupLabel>{group.label}</Combobox.GroupLabel>
                          <Combobox.Collection of={group}>
                            {(item) => (
                              <Combobox.Item
                                value={item.value}
                                id={`cd1-${item.value}`}
                                disabled={item.disabled}
                                class="item"
                                data-testid={`cd1-${item.value}`}
                              >
                                {item.label}
                              </Combobox.Item>
                            )}
                          </Combobox.Collection>
                        </Combobox.Group>
                      )}
                    </Combobox.Collection>
                  </Combobox.List>
                  <Combobox.Empty data-testid="cd1-empty">Nothing in the pantry</Combobox.Empty>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </div>
        <div class="bar">
          <Combobox.Root
            id="cd2"
            name="berry"
            items={BERRIES}
            defaultValue="cherry"
            readOnly={sealed()}
            autoHighlight
          >
            <Combobox.Input aria-label="Berry" data-testid="cd2-input" />
            <Combobox.Clear aria-label="Clear the berry" data-testid="cd2-clear">
              ×
            </Combobox.Clear>
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="cd2-positioner">
                <Combobox.Popup class="popup" aria-label="Berries" data-testid="cd2-popup">
                  <Combobox.Collection>
                    {(item) => (
                      <Combobox.Item
                        value={item.value}
                        id={`cd2-${item.value}`}
                        class="item"
                        data-testid={`cd2-${item.value}`}
                      >
                        {item.label}
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                  <Combobox.Empty data-testid="cd2-empty">No berry</Combobox.Empty>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
          <button type="button" data-testid="cd2-unlock" onClick={() => setSealed(false)}>
            Unlock
          </button>
        </div>
        <form class="bar" data-testid="cd3-form">
          <Combobox.Root
            id="cd3"
            name="city"
            defaultValue={CITIES[2]}
            itemToStringLabel={cityName}
            itemToStringValue={cityCode}
            autoHighlight
          >
            <Combobox.Input aria-label="City" data-testid="cd3-input" />
            <Combobox.Portal>
              <Combobox.Positioner sideOffset={4} data-testid="cd3-positioner">
                <Combobox.Popup class="popup" aria-label="Cities" data-testid="cd3-popup">
                  <For each={CITIES}>
                    {(each) => (
                      <Combobox.Item
                        value={each}
                        id={`cd3-${each.code}`}
                        class="item"
                        data-testid={`cd3-${each.code}`}
                      >
                        {each.name}
                      </Combobox.Item>
                    )}
                  </For>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </form>
      </section>

      <section data-fixture="editing">
        <form class="editing" data-testid="ef1-form">
          <div class="item">
            <Rating.Root
              id="rt1"
              name="stars"
              defaultValue={2}
              allowHalf
              aria-label="Stars"
              class="rating"
              data-testid="rt1"
              labels={{ item: (value: number, among: number) => `${value} sur ${among}` }}
              onValueChange={(next: number) => setStars(String(next))}
            >
              <Rating.Items>
                {(star) => (
                  <Rating.Item place={star} class="star" data-testid={`rt1-${star}`}>
                    ★
                  </Rating.Item>
                )}
              </Rating.Items>
            </Rating.Root>
            <output form="" data-testid="rt1-output">
              {stars()}
            </output>
          </div>
          <Steps.Root
            id="st1"
            linear
            class="steps"
            data-testid="st1"
            onStepChange={(next: number) => setStepped(String(next))}
          >
            <Steps.List class="item" aria-label="Sign up" data-testid="st1-list">
              <For each={STEPS}>
                {(each, index) => (
                  <Steps.Item index={index()} class="item" data-testid={`st1-item-${index()}`}>
                    <Steps.Trigger data-testid={`st1-trigger-${index()}`}>
                      <Steps.Indicator class="step-mark" data-testid={`st1-indicator-${index()}`}>
                        {index() + 1}
                      </Steps.Indicator>
                      {each}
                    </Steps.Trigger>
                    <Steps.Separator class="step-line" data-testid={`st1-separator-${index()}`} />
                  </Steps.Item>
                )}
              </For>
            </Steps.List>
            <For each={STEPS}>
              {(each, index) => (
                <Steps.Content index={index()} data-testid={`st1-content-${index()}`}>
                  {each} details
                </Steps.Content>
              )}
            </For>
            <Steps.Completed data-testid="st1-completed">All done</Steps.Completed>
            <div class="item">
              <Steps.Previous data-testid="st1-previous">Back</Steps.Previous>
              <Steps.Next data-testid="st1-next">Next</Steps.Next>
              <output form="" data-testid="st1-output">
                {stepped()}
              </output>
            </div>
          </Steps.Root>
          <Editable.Root
            id="ed1"
            name="title"
            defaultValue="Apollo"
            placeholder="Untitled"
            class="item"
            data-testid="ed1"
            onValueChange={(next: string) => setTitled(next)}
          >
            <Editable.Preview class="editable-preview" data-testid="ed1-preview" />
            <Editable.Input id="ed1-entry" aria-label="Title" data-testid="ed1-input" />
            <Editable.EditTrigger data-testid="ed1-edit">Edit</Editable.EditTrigger>
            <Editable.SubmitTrigger data-testid="ed1-submit">Save</Editable.SubmitTrigger>
            <Editable.CancelTrigger data-testid="ed1-cancel">Cancel</Editable.CancelTrigger>
            <output form="" data-testid="ed1-output">
              {titled()}
            </output>
          </Editable.Root>
          <PasswordInput.Root
            class="item"
            data-testid="pw1"
            onVisibleChange={(next: boolean) => setRevealed(String(next))}
          >
            <PasswordInput.Input
              id="pw1-input"
              name="secret"
              aria-label="Password"
              autocomplete="current-password"
              data-testid="pw1-input"
            />
            <PasswordInput.Toggle data-testid="pw1-toggle">
              <PasswordInput.Indicator
                class="eye"
                data-testid="pw1-indicator"
                render={(props, state) => (
                  <span {...props()}>{state().visible ? "shown" : "hidden"}</span>
                )}
              />
            </PasswordInput.Toggle>
            <output form="" data-testid="pw1-output">
              {revealed()}
            </output>
          </PasswordInput.Root>
          <button type="reset" data-testid="ef1-reset">
            Reset
          </button>
        </form>
      </section>
      <section data-fixture="tagging">
        <form class="editing" data-testid="tf1-form">
          <TagsInput.Root
            id="ti1"
            name="colors"
            defaultValue={["red", "green"]}
            max={4}
            class="tags"
            data-testid="ti1"
            labels={{
              remove: (tag: string) => `Retirer ${tag}`,
              edit: (tag: string) => `Modifier ${tag}`,
            }}
            onValueChange={(next: string[]) => setTagged(next.join(","))}
            onValueInvalid={(text: string, reason: string) => setRefused(`${text}:${reason}`)}
          >
            <TagsInput.List class="item" aria-label="Colors" data-testid="ti1-list">
              <TagsInput.Items>
                {(entry) => (
                  <TagsInput.Item entry={entry} class="tag" data-testid={`ti1-item-${entry.value}`}>
                    <TagsInput.ItemText data-testid={`ti1-text-${entry.value}`} />
                    <TagsInput.ItemInput data-testid={`ti1-edit-${entry.value}`} />
                    <TagsInput.ItemRemove data-testid={`ti1-remove-${entry.value}`}>
                      ×
                    </TagsInput.ItemRemove>
                  </TagsInput.Item>
                )}
              </TagsInput.Items>
            </TagsInput.List>
            <TagsInput.Input id="ti1-entry" aria-label="Add a color" data-testid="ti1-input" />
            <TagsInput.Clear data-testid="ti1-clear">Clear</TagsInput.Clear>
            <output form="" data-testid="ti1-output">
              {tagged()}
            </output>
            <output form="" data-testid="ti1-refused">
              {refused()}
            </output>
          </TagsInput.Root>
          <FileUpload.Root
            id="fu1"
            name="docs"
            multiple
            accept=".txt"
            maxFiles={2}
            class="upload"
            data-testid="fu1"
            labels={{ remove: (name: string) => `Retirer ${name}` }}
            onFilesChange={(next: File[]) => setUploaded(next.map((each) => each.name).join(","))}
            onFilesReject={(next: FileRejection[]) =>
              setTurnedAway(
                next.map((each) => `${each.file.name}:${each.reasons.join("+")}`).join(",")
              )
            }
          >
            <FileUpload.Dropzone class="dropzone" aria-label="Documents" data-testid="fu1-dropzone">
              <FileUpload.Trigger data-testid="fu1-trigger">Browse</FileUpload.Trigger>
            </FileUpload.Dropzone>
            <FileUpload.List class="files" data-testid="fu1-list">
              <FileUpload.Items>
                {(entry) => (
                  <FileUpload.Item
                    entry={entry}
                    class="item"
                    data-testid={`fu1-item-${entry.file.name}`}
                  >
                    <FileUpload.ItemName data-testid={`fu1-name-${entry.file.name}`} />
                    <FileUpload.ItemSize locale="en" data-testid={`fu1-size-${entry.file.name}`} />
                    <FileUpload.ItemRemove data-testid={`fu1-remove-${entry.file.name}`}>
                      ×
                    </FileUpload.ItemRemove>
                  </FileUpload.Item>
                )}
              </FileUpload.Items>
            </FileUpload.List>
            <FileUpload.Clear data-testid="fu1-clear">Clear</FileUpload.Clear>
            <output form="" data-testid="fu1-output">
              {uploaded()}
            </output>
            <output form="" data-testid="fu1-rejected">
              {turnedAway()}
            </output>
          </FileUpload.Root>
          <div class="item">
            <TimeField.Root
              id="tm1"
              name="at"
              locale="en-US"
              defaultValue="09:30"
              aria-label="Time"
              class="date-field"
              data-testid="tm1"
              onValueChange={(next: string | null) => setTimed(String(next))}
            >
              <TimeField.Segments>
                {(segment) => (
                  <TimeField.Segment
                    segment={segment}
                    data-testid={`tm1-${segment.type}-${segment.index}`}
                  />
                )}
              </TimeField.Segments>
              <TimeField.Input />
            </TimeField.Root>
            <output form="" data-testid="tm1-output">
              {timed()}
            </output>
          </div>
          <button type="reset" data-testid="tf1-reset">
            Reset
          </button>
        </form>
      </section>

      <section data-fixture="exploring">
        <div class="item">
          <Tree.Root
            id="tr1"
            aria-label="Files"
            defaultExpandedValue={["docs"]}
            defaultSelectedValue={["letter"]}
            class="tree"
            data-testid="tr1"
            onExpandedChange={(next: unknown[]) => setOpened(next.join(","))}
            onSelectedChange={(next: unknown[]) => setPicks(next.join(","))}
          >
            <Tree.Item value="docs" branch data-testid="tr1-docs">
              <Tree.ItemRow class="tree-row" data-testid="tr1-docs-row">
                <Tree.ItemIndicator class="tree-mark" data-testid="tr1-docs-mark">
                  ›
                </Tree.ItemIndicator>
                <Tree.ItemText data-testid="tr1-docs-text">Documents</Tree.ItemText>
              </Tree.ItemRow>
              <Tree.Group class="tree-group" data-testid="tr1-docs-group">
                <Tree.Item value="work" branch data-testid="tr1-work">
                  <Tree.ItemRow class="tree-row">
                    <Tree.ItemIndicator class="tree-mark" data-testid="tr1-work-mark">
                      ›
                    </Tree.ItemIndicator>
                    <Tree.ItemText>Work</Tree.ItemText>
                  </Tree.ItemRow>
                  <Tree.Group class="tree-group" data-testid="tr1-work-group">
                    <Tree.Item value="report" data-testid="tr1-report">
                      <Tree.ItemRow class="tree-row">
                        <Tree.ItemText>Report</Tree.ItemText>
                      </Tree.ItemRow>
                    </Tree.Item>
                    <Tree.Item value="budget" data-testid="tr1-budget">
                      <Tree.ItemRow class="tree-row">
                        <Tree.ItemText>Budget</Tree.ItemText>
                      </Tree.ItemRow>
                    </Tree.Item>
                  </Tree.Group>
                </Tree.Item>
                <Tree.Item value="letter" data-testid="tr1-letter">
                  <Tree.ItemRow class="tree-row">
                    <Tree.ItemText>Letter</Tree.ItemText>
                  </Tree.ItemRow>
                </Tree.Item>
                <Tree.Item value="old" disabled data-testid="tr1-old">
                  <Tree.ItemRow class="tree-row">
                    <Tree.ItemText>Old letter</Tree.ItemText>
                  </Tree.ItemRow>
                </Tree.Item>
              </Tree.Group>
            </Tree.Item>
            <Tree.Item value="music" branch data-testid="tr1-music">
              <Tree.ItemRow class="tree-row">
                <Tree.ItemIndicator class="tree-mark" data-testid="tr1-music-mark">
                  ›
                </Tree.ItemIndicator>
                <Tree.ItemText>Music</Tree.ItemText>
              </Tree.ItemRow>
              <Tree.Group class="tree-group" data-testid="tr1-music-group">
                <Tree.Item value="song" data-testid="tr1-song">
                  <Tree.ItemRow class="tree-row">
                    <Tree.ItemText>Song</Tree.ItemText>
                  </Tree.ItemRow>
                </Tree.Item>
              </Tree.Group>
            </Tree.Item>
            <Tree.Item value="notes" data-testid="tr1-notes">
              <Tree.ItemRow class="tree-row">
                <Tree.ItemText>Notes</Tree.ItemText>
              </Tree.ItemRow>
            </Tree.Item>
          </Tree.Root>
          <output form="" data-testid="tr1-expanded">
            {opened()}
          </output>
          <output form="" data-testid="tr1-selected">
            {picks()}
          </output>
        </div>
        <form class="editing" data-testid="pk1-form">
          <ColorPicker.Root
            id="pk1"
            name="color"
            defaultValue="#ff0000"
            alpha
            class="color-picker"
            data-testid="pk1"
            labels={{ areaRoleDescription: "curseur 2D" }}
            onValueChange={(next: string) => setHue(next)}
            onValueCommitted={(next: string) => setKept(next)}
            onFormatChange={(next: string) => setWritten(next)}
          >
            <ColorPicker.Area class="color-area" data-testid="pk1-area">
              <ColorPicker.AreaThumb
                class="color-thumb"
                aria-label="Colour"
                data-testid="pk1-area-thumb"
              />
            </ColorPicker.Area>
            <ColorPicker.ChannelSlider channel="hue" class="slider" data-testid="pk1-hue">
              <ColorPicker.ChannelSliderTrack class="slider-track" data-testid="pk1-hue-track">
                <ColorPicker.ChannelSliderThumb
                  class="thumb"
                  aria-label="Hue"
                  data-testid="pk1-hue-thumb"
                />
              </ColorPicker.ChannelSliderTrack>
            </ColorPicker.ChannelSlider>
            <ColorPicker.ChannelSlider channel="alpha" class="slider" data-testid="pk1-alpha">
              <ColorPicker.ChannelSliderTrack class="slider-track" data-testid="pk1-alpha-track">
                <ColorPicker.ChannelSliderThumb
                  class="thumb"
                  aria-label="Alpha"
                  data-testid="pk1-alpha-thumb"
                />
              </ColorPicker.ChannelSliderTrack>
            </ColorPicker.ChannelSlider>
            <div class="item">
              <ColorPicker.Swatch class="swatch" data-testid="pk1-swatch" />
              <ColorPicker.ChannelInput channel="hex" aria-label="Hex" data-testid="pk1-hex" />
              <ColorPicker.SwatchTrigger
                value="#0000ff"
                aria-label="Blue"
                class="swatch"
                data-testid="pk1-blue"
              />
              <ColorPicker.SwatchTrigger
                value="#00800080"
                aria-label="Green"
                class="swatch"
                data-testid="pk1-green"
              />
            </div>
            <div class="item">
              <ColorPicker.ValueText data-testid="pk1-text" />
              <ColorPicker.FormatTrigger data-testid="pk1-format" />
            </div>
          </ColorPicker.Root>
          <div class="item">
            <output form="" data-testid="pk1-output">
              {hue()}
            </output>
            <output form="" data-testid="pk1-committed">
              {kept()}
            </output>
            <output form="" data-testid="pk1-written">
              {written()}
            </output>
          </div>
          <button type="reset" data-testid="pk1-reset">
            Reset
          </button>
        </form>
        <div class="item">
          <button type="button" data-testid="tu1-open" onClick={() => setTouring(true)}>
            Tour
          </button>
          <output form="" data-testid="tu1-output">
            {String(touring())}
          </output>
          <output form="" data-testid="tu1-step">
            {toured()}
          </output>
        </div>
        <Tour.Root
          id="tu1"
          steps={TOUR}
          open={touring()}
          onOpenChange={(next: boolean) => setTouring(next)}
          onStepChange={(next: number) => setToured(String(next))}
        >
          <Tour.Portal>
            <Tour.Spotlight class="spotlight" data-testid="tu1-spotlight" />
            <Tour.Positioner sideOffset={8} data-testid="tu1-positioner">
              <Tour.Popup<PageStep> class="tour-popup" data-testid="tu1-popup">
                {(shown) => (
                  <>
                    <Tour.Arrow class="arrow" data-testid="tu1-arrow" />
                    <Tour.Title class="tour-title" data-testid="tu1-title">
                      {shown().step?.title}
                    </Tour.Title>
                    <Tour.Description data-testid="tu1-description">
                      {shown().step?.body}
                    </Tour.Description>
                    <div class="item">
                      <span data-testid="tu1-count">
                        {shown().current} of {shown().total}
                      </span>
                      <Tour.Previous data-testid="tu1-previous">Back</Tour.Previous>
                      <Tour.Next data-testid="tu1-next">
                        {shown().current === shown().total ? "Done" : "Next"}
                      </Tour.Next>
                      <Tour.Close data-testid="tu1-close">Skip</Tour.Close>
                    </div>
                  </>
                )}
              </Tour.Popup>
            </Tour.Positioner>
          </Tour.Portal>
        </Tour.Root>
      </section>

      <section data-fixture="segmented">
        <form class="editing" data-testid="sg1-form">
          <div class="item">
            <SegmentedControl.Root
              id="sg1"
              name="view"
              defaultValue="list"
              aria-label="View"
              class="segmented"
              data-testid="sg1"
              onValueChange={(next: string | null) => setViewed(String(next))}
            >
              <SegmentedControl.Indicator class="segment-mark" data-testid="sg1-mark" />
              <SegmentedControl.Item value="list" class="segment" data-testid="sg1-list">
                List
              </SegmentedControl.Item>
              <SegmentedControl.Item value="grid" class="segment" data-testid="sg1-grid">
                Grid
              </SegmentedControl.Item>
              <SegmentedControl.Item value="board" disabled class="segment" data-testid="sg1-board">
                Board
              </SegmentedControl.Item>
              <SegmentedControl.Item value="table" class="segment" data-testid="sg1-table">
                Table
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <output form="" data-testid="sg1-output">
              {viewed()}
            </output>
          </div>
          <button type="reset" data-testid="sg1-reset">
            Reset
          </button>
        </form>
        <div class="item">
          <SegmentedControl.Root
            id="sg2"
            value={alignment()}
            onValueChange={(next: string | null) => setAlignment(String(next))}
            orientation="vertical"
            loopFocus={false}
            aria-label="Align"
            class="segmented"
            data-testid="sg2"
          >
            <SegmentedControl.Indicator class="segment-mark" data-testid="sg2-mark" />
            <SegmentedControl.Item value="top" class="segment" data-testid="sg2-top">
              Top
            </SegmentedControl.Item>
            <SegmentedControl.Item value="middle" class="segment" data-testid="sg2-middle">
              Middle
            </SegmentedControl.Item>
            <SegmentedControl.Item value="bottom" class="segment" data-testid="sg2-bottom">
              Bottom
            </SegmentedControl.Item>
          </SegmentedControl.Root>
          <output form="" data-testid="sg2-output">
            {alignment()}
          </output>
          <button type="button" data-testid="sg2-set" onClick={() => setAlignment("bottom")}>
            To the bottom
          </button>
        </div>
        <Form onFormSubmit={(values) => setDensity(JSON.stringify(values))} data-testid="sg3-form">
          <Field.Root id="sg3-field" name="density" data-testid="sg3-field">
            <Field.Label data-testid="sg3-label">Density</Field.Label>
            <SegmentedControl.Root required class="segmented" data-testid="sg3">
              <SegmentedControl.Indicator class="segment-mark" data-testid="sg3-mark" />
              <SegmentedControl.Item value="compact" class="segment" data-testid="sg3-compact">
                Compact
              </SegmentedControl.Item>
              <SegmentedControl.Item value="roomy" class="segment" data-testid="sg3-roomy">
                Roomy
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <Field.Error data-testid="sg3-error" />
          </Field.Root>
          <button type="submit" data-testid="sg3-submit">
            Send
          </button>
          <output form="" data-testid="sg3-sent">
            {density()}
          </output>
        </Form>
        <div class="item">
          <SegmentedControl.Root
            id="sg4"
            disabled
            defaultValue="light"
            aria-label="Theme"
            class="segmented"
            data-testid="sg4"
          >
            <SegmentedControl.Indicator class="segment-mark" data-testid="sg4-mark" />
            <SegmentedControl.Item value="light" class="segment" data-testid="sg4-light">
              Light
            </SegmentedControl.Item>
            <SegmentedControl.Item value="dark" class="segment" data-testid="sg4-dark">
              Dark
            </SegmentedControl.Item>
          </SegmentedControl.Root>
        </div>
        <div class="item" dir="rtl">
          <SegmentedControl.Root
            id="sg5"
            defaultValue="one"
            aria-label="Pages"
            class="segmented"
            data-testid="sg5"
          >
            <SegmentedControl.Indicator class="segment-mark" data-testid="sg5-mark" />
            <SegmentedControl.Item value="one" class="segment" data-testid="sg5-one">
              One
            </SegmentedControl.Item>
            <SegmentedControl.Item value="two" class="segment" data-testid="sg5-two">
              Two
            </SegmentedControl.Item>
            <SegmentedControl.Item value="three" class="segment" data-testid="sg5-three">
              Three
            </SegmentedControl.Item>
          </SegmentedControl.Root>
        </div>
      </section>

      <section data-fixture="sorting">
        <SortableList.Root
          onMove={(move: SortableListMove, details: ChangeDetails) => {
            setFruits((now) => reordered(now, move.from, move.to))
            setSorted(`${String(move.value)}:${move.from}>${move.to}:${details.source}`)
          }}
        >
          <SortableList.List class="sortable" aria-label="Fruit" data-testid="so1">
            <For each={fruits()}>
              {(each) => (
                <SortableList.Item
                  value={each}
                  disabled={each === "cherry"}
                  class="sortable-item"
                  data-testid={`so1-${each}`}
                >
                  {ORCHARD[each]}
                </SortableList.Item>
              )}
            </For>
          </SortableList.List>
          <SortableList.Status class="sortable-status" data-testid="so1-status" />
        </SortableList.Root>
        <div class="item">
          <output form="" data-testid="so1-order">
            {fruits().join(",")}
          </output>
          <output form="" data-testid="so1-moved">
            {sorted()}
          </output>
        </div>
        <div dir="rtl" class="item">
          <SortableList.Root
            orientation="horizontal"
            handle
            instructions="Space moves it"
            message={stageWords}
            labels={{ handle: (item: string) => `Déplacer ${item}` }}
            onMove={(move: SortableListMove) =>
              setStages((now) => reordered(now, move.from, move.to))
            }
          >
            <SortableList.List class="sortable" aria-label="Stages" data-testid="so2">
              <For each={stages()}>
                {(stage) => (
                  <SortableList.Item
                    value={stage}
                    label={stage}
                    class="sortable-item"
                    data-testid={`so2-${stage}`}
                  >
                    <SortableList.Handle
                      class="sortable-handle"
                      data-testid={`so2-${stage}-handle`}
                    >
                      ⠿
                    </SortableList.Handle>
                    <span>{stage}</span>
                  </SortableList.Item>
                )}
              </For>
            </SortableList.List>
            <SortableList.Status class="sortable-status" data-testid="so2-status" />
          </SortableList.Root>
          <output form="" data-testid="so2-order">
            {stages().join(",")}
          </output>
        </div>
      </section>

      <section data-fixture="grid">
        <div class="item">
          <DataGrid.Root
            id="dg1"
            aria-label="Files"
            selectionMode="multiple"
            defaultSelectedValue={["notes"]}
            sort={gridSort()}
            onSortChange={(next: DataGridSort) => setGridSort(next)}
            onSelectedChange={(next: unknown[]) => setGridPicks(next.join(","))}
            class="data-grid"
            data-testid="dg1"
            labels={{
              selectAll: "Tout choisir",
              selectRow: (file: unknown) => `Choisir ${String(file)}`,
            }}
          >
            <DataGrid.Header data-testid="dg1-head">
              <DataGrid.Row data-testid="dg1-head-row">
                <DataGrid.ColumnHeader data-testid="dg1-h-pick">
                  <DataGrid.SelectAll class="grid-box" data-testid="dg1-all" />
                </DataGrid.ColumnHeader>
                <DataGrid.ColumnHeader column="name" sortable data-testid="dg1-h-name">
                  Name
                </DataGrid.ColumnHeader>
                <DataGrid.ColumnHeader column="size" sortable data-testid="dg1-h-size">
                  Size
                </DataGrid.ColumnHeader>
                <DataGrid.ColumnHeader data-testid="dg1-h-open">Open</DataGrid.ColumnHeader>
              </DataGrid.Row>
            </DataGrid.Header>
            <DataGrid.Body data-testid="dg1-body">
              <For each={sortFiles(gridSort())}>
                {(file) => (
                  <DataGrid.Row
                    value={file.id}
                    disabled={file.locked}
                    data-testid={`dg1-${file.id}`}
                  >
                    <DataGrid.Cell data-testid={`dg1-${file.id}-pick`}>
                      <DataGrid.SelectRow class="grid-box" data-testid={`dg1-${file.id}-box`} />
                    </DataGrid.Cell>
                    <DataGrid.Cell data-testid={`dg1-${file.id}-name`}>{file.name}</DataGrid.Cell>
                    <DataGrid.Cell data-testid={`dg1-${file.id}-size`}>
                      {file.size} KB
                    </DataGrid.Cell>
                    <DataGrid.Cell data-testid={`dg1-${file.id}-open`}>
                      <button
                        type="button"
                        data-testid={`dg1-${file.id}-button`}
                        onClick={() => setGridOpened(file.id)}
                      >
                        Open
                      </button>
                    </DataGrid.Cell>
                  </DataGrid.Row>
                )}
              </For>
            </DataGrid.Body>
          </DataGrid.Root>
        </div>
        <div class="item">
          <output form="" data-testid="dg1-selected">
            {gridPicks()}
          </output>
          <output form="" data-testid="dg1-sort">
            {gridSort() ? `${gridSort()!.column} ${gridSort()!.direction}` : ""}
          </output>
          <output form="" data-testid="dg1-opened">
            {gridOpened()}
          </output>
          <button type="button" data-testid="dg1-after">
            After
          </button>
        </div>
      </section>
      <section data-fixture="mentions">
        <TriggerMenu.Root
          id="mt1"
          triggers={MENTIONS}
          onOpenChange={(next, details) =>
            setMentionOpen(`${next ? "open" : "closed"} ${details.reason}`)
          }
          onSelect={(value, details) => setMentioned(`${details.trigger}${value}`)}
        >
          <TriggerMenu.Textarea
            aria-label="Message"
            class="mention-field"
            value={message()}
            onInput={(event) => setMessage(event.currentTarget.value)}
            data-testid="mt1"
          />
          <TriggerMenu.Portal>
            <TriggerMenu.Positioner sideOffset={4} data-testid="mt1-positioner">
              <TriggerMenu.Popup aria-label="Suggestions" class="popup" data-testid="mt1-popup">
                <TriggerMenu.Empty data-testid="mt1-empty">No one found</TriggerMenu.Empty>
                <TriggerMenu.Group id="mt1-people" trigger="@" data-testid="mt1-people">
                  <TriggerMenu.GroupLabel data-testid="mt1-people-label">
                    People
                  </TriggerMenu.GroupLabel>
                  <TriggerMenu.Item
                    value="hollis"
                    id="mt1-hollis"
                    class="item"
                    data-testid="mt1-hollis"
                  >
                    Hollis Grant
                  </TriggerMenu.Item>
                  <TriggerMenu.Item value="ines" id="mt1-ines" class="item" data-testid="mt1-ines">
                    Inès Moreau
                  </TriggerMenu.Item>
                  <TriggerMenu.Item value="kofi" id="mt1-kofi" class="item" data-testid="mt1-kofi">
                    Kofi Mensah
                  </TriggerMenu.Item>
                  <TriggerMenu.Item
                    value="tomasz"
                    disabled
                    id="mt1-tomasz"
                    class="item"
                    data-testid="mt1-tomasz"
                  >
                    Tomasz Wójcik
                  </TriggerMenu.Item>
                </TriggerMenu.Group>
                <TriggerMenu.Group id="mt1-commands" trigger="/" data-testid="mt1-commands">
                  <TriggerMenu.GroupLabel data-testid="mt1-commands-label">
                    Commands
                  </TriggerMenu.GroupLabel>
                  <TriggerMenu.Item
                    value="status"
                    id="mt1-status"
                    class="item"
                    data-testid="mt1-status"
                  >
                    status
                  </TriggerMenu.Item>
                  <TriggerMenu.Item
                    value="clear"
                    id="mt1-clear"
                    class="item"
                    data-testid="mt1-clear"
                  >
                    clear
                  </TriggerMenu.Item>
                </TriggerMenu.Group>
              </TriggerMenu.Popup>
            </TriggerMenu.Positioner>
          </TriggerMenu.Portal>
        </TriggerMenu.Root>
        <div class="item">
          <output form="" data-testid="mt1-output">
            {mentioned()}
          </output>
          <output form="" data-testid="mt1-open">
            {mentionOpen()}
          </output>
          <output form="" data-testid="mt1-text">
            {message()}
          </output>
        </div>
        <TriggerMenu.Root id="mt2" onSelect={(value) => setAssigned(value)}>
          <TriggerMenu.Input aria-label="Assignee" class="mention-field" data-testid="mt2" />
          <TriggerMenu.Portal>
            <TriggerMenu.Positioner sideOffset={4} data-testid="mt2-positioner">
              <TriggerMenu.Popup aria-label="People" class="popup" data-testid="mt2-popup">
                <TriggerMenu.Item
                  value="hollis"
                  id="mt2-hollis"
                  class="item"
                  data-testid="mt2-hollis"
                >
                  Hollis Grant
                </TriggerMenu.Item>
                <TriggerMenu.Item value="kofi" id="mt2-kofi" class="item" data-testid="mt2-kofi">
                  Kofi Mensah
                </TriggerMenu.Item>
              </TriggerMenu.Popup>
            </TriggerMenu.Positioner>
          </TriggerMenu.Portal>
        </TriggerMenu.Root>
        <output form="" data-testid="mt2-output">
          {assigned()}
        </output>
      </section>
      <section data-fixture="months">
        <form class="item" data-testid="mp1-form">
          <Field.Root id="mp1f" name="start" data-testid="mp1-field">
            <Field.Label data-testid="mp1-label">Start month</Field.Label>
            <MonthPicker.Root
              id="mp1"
              locale="en-US"
              required
              defaultValue="2026-03-01"
              min="2025-06-01"
              max="2027-05-01"
              isMonthUnavailable={noAugust}
              class="month-picker"
              data-testid="mp1"
              onValueChange={(next) => setStartMonth(String(next))}
            >
              <MonthPicker.Previous aria-label="Previous year" data-testid="mp1-previous">
                Previous
              </MonthPicker.Previous>
              <MonthPicker.Heading data-testid="mp1-heading" />
              <MonthPicker.Next aria-label="Next year" data-testid="mp1-next">
                Next
              </MonthPicker.Next>
              <MonthPicker.Grid data-testid="mp1-grid">
                <tbody>
                  <MonthPicker.Rows>
                    {(row) => (
                      <tr>
                        <For each={row}>
                          {(month) => (
                            <MonthPicker.Cell month={month.month}>
                              <MonthPicker.Month data-testid={`mp1-${month.month}`}>
                                {month.short}
                              </MonthPicker.Month>
                            </MonthPicker.Cell>
                          )}
                        </For>
                      </tr>
                    )}
                  </MonthPicker.Rows>
                </tbody>
              </MonthPicker.Grid>
              <MonthPicker.Input data-testid="mp1-input" />
            </MonthPicker.Root>
          </Field.Root>
          <button type="reset" data-testid="mp1-reset">
            Reset
          </button>
        </form>
        <output data-testid="mp1-output">{startMonth()}</output>
        <MonthPicker.Root
          id="mp2"
          locale="en-US"
          mode="range"
          columns={4}
          defaultYear="2026-01-01"
          class="month-picker"
          data-testid="mp2"
          value={period()}
          onValueChange={(next) => setPeriod(next)}
        >
          <MonthPicker.Previous aria-label="Previous year" data-testid="mp2-previous">
            Previous
          </MonthPicker.Previous>
          <MonthPicker.Heading data-testid="mp2-heading" />
          <MonthPicker.Next aria-label="Next year" data-testid="mp2-next">
            Next
          </MonthPicker.Next>
          <MonthPicker.Grid data-testid="mp2-grid">
            <tbody>
              <MonthPicker.Rows>
                {(row) => (
                  <tr>
                    <For each={row}>
                      {(month) => (
                        <MonthPicker.Cell month={month.month}>
                          <MonthPicker.Month data-testid={`mp2-${month.month}`}>
                            {month.long}
                          </MonthPicker.Month>
                        </MonthPicker.Cell>
                      )}
                    </For>
                  </tr>
                )}
              </MonthPicker.Rows>
            </tbody>
          </MonthPicker.Grid>
        </MonthPicker.Root>
        <output data-testid="mp2-output">{JSON.stringify(period())}</output>
      </section>
      <section data-fixture="years">
        <form class="item" data-testid="yp1-form">
          <Field.Root id="yp1f" name="born" data-testid="yp1-field">
            <Field.Label data-testid="yp1-label">Year</Field.Label>
            <YearPicker.Root
              id="yp1"
              locale="en-US"
              required
              defaultValue="2026-01-01"
              min="2018-06-01"
              max="2040-01-01"
              isYearUnavailable={no2023}
              class="year-picker"
              data-testid="yp1"
              onValueChange={(next) => setBornYear(String(next))}
            >
              <YearPicker.Previous aria-label="Previous years" data-testid="yp1-previous">
                Previous
              </YearPicker.Previous>
              <YearPicker.Heading data-testid="yp1-heading" />
              <YearPicker.Next aria-label="Next years" data-testid="yp1-next">
                Next
              </YearPicker.Next>
              <YearPicker.Grid data-testid="yp1-grid">
                <tbody>
                  <YearPicker.Rows>
                    {(row) => (
                      <tr>
                        <For each={row}>
                          {(year) => (
                            <YearPicker.Cell year={year.year}>
                              <YearPicker.Year data-testid={`yp1-${year.year}`}>
                                {year.label}
                              </YearPicker.Year>
                            </YearPicker.Cell>
                          )}
                        </For>
                      </tr>
                    )}
                  </YearPicker.Rows>
                </tbody>
              </YearPicker.Grid>
              <YearPicker.Input data-testid="yp1-input" />
            </YearPicker.Root>
          </Field.Root>
          <button type="reset" data-testid="yp1-reset">
            Reset
          </button>
        </form>
        <output data-testid="yp1-output">{bornYear()}</output>
        <YearPicker.Root
          id="yp2"
          locale="en-US"
          mode="range"
          yearsPerPage={10}
          columns={4}
          defaultPage="2020-01-01"
          class="year-picker"
          data-testid="yp2"
          value={years()}
          onValueChange={(next) => setYears(next)}
        >
          <YearPicker.Previous aria-label="Previous years" data-testid="yp2-previous">
            Previous
          </YearPicker.Previous>
          <YearPicker.Heading data-testid="yp2-heading" />
          <YearPicker.Next aria-label="Next years" data-testid="yp2-next">
            Next
          </YearPicker.Next>
          <YearPicker.Grid data-testid="yp2-grid">
            <tbody>
              <YearPicker.Rows>
                {(row) => (
                  <tr>
                    <For each={row}>
                      {(year) => (
                        <YearPicker.Cell year={year.year}>
                          <YearPicker.Year data-testid={`yp2-${year.year}`}>
                            {year.label}
                          </YearPicker.Year>
                        </YearPicker.Cell>
                      )}
                    </For>
                  </tr>
                )}
              </YearPicker.Rows>
            </tbody>
          </YearPicker.Grid>
        </YearPicker.Root>
        <output data-testid="yp2-output">{JSON.stringify(years())}</output>
      </section>
    </main>
  )
}
