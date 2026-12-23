import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, expectTypeOf, it } from "vite-plus/test"

import type { Named, OptionIsOn, Refusals } from "../../../tests/types/optional.ts"
import { createNumberField } from "./number-field.ts"
import { signal } from "./reactivity.ts"
import { POSITION_DEFAULTS, placedBy } from "./services/position.ts"
import type * as index from "./index.ts"
import type * as reactivity from "./reactivity.ts"
import type * as bind from "./bind.ts"
import type * as vocabulary from "./vocabulary.ts"
import type * as authoring from "./authoring.ts"
import type * as testing from "./testing.ts"
import type * as agent from "./agent.ts"
import type * as reasons from "./reasons.ts"
import type * as accordion from "./accordion.ts"
import type * as alertDialog from "./alert-dialog.ts"
import type * as avatar from "./avatar.ts"
import type * as button from "./button.ts"
import type * as checkbox from "./checkbox.ts"
import type * as checkboxGroup from "./checkbox-group.ts"
import type * as collapsible from "./collapsible.ts"
import type * as combobox from "./combobox.ts"
import type * as contextMenu from "./context-menu.ts"
import type * as dialog from "./dialog.ts"
import type * as direction from "./direction.ts"
import type * as field from "./field.ts"
import type * as fieldset from "./fieldset.ts"
import type * as form from "./form.ts"
import type * as hoverCard from "./hover-card.ts"
import type * as listbox from "./listbox.ts"
import type * as menu from "./menu.ts"
import type * as menubar from "./menubar.ts"
import type * as meter from "./meter.ts"
import type * as navigationMenu from "./navigation-menu.ts"
import type * as otp from "./otp.ts"
import type * as dateField from "./date-field.ts"
import type * as input from "./input.ts"
import type * as label from "./label.ts"
import type * as command from "./command.ts"
import type * as numberField from "./number-field.ts"
import type * as autocomplete from "./autocomplete.ts"
import type * as pagination from "./pagination.ts"
import type * as rating from "./rating.ts"
import type * as steps from "./steps.ts"
import type * as editable from "./editable.ts"
import type * as passwordInput from "./password-input.ts"
import type * as tagsInput from "./tags-input.ts"
import type * as fileUpload from "./file-upload.ts"
import type * as timeField from "./time-field.ts"
import type * as tree from "./tree.ts"
import type * as dataGrid from "./data-grid.ts"
import type * as colorPicker from "./color-picker.ts"
import type * as tour from "./tour.ts"
import type * as triggerMenu from "./trigger-menu.ts"
import type * as datePicker from "./date-picker.ts"
import type * as yearPicker from "./year-picker.ts"
import type * as calendar from "./calendar.ts"
import type * as monthPicker from "./month-picker.ts"
import type * as drawer from "./drawer.ts"
import type * as messageScroller from "./message-scroller.ts"
import type * as qrCode from "./qr-code.ts"
import type * as autosize from "./autosize.ts"
import type * as carousel from "./carousel.ts"
import type * as toast from "./toast.ts"
import type * as popover from "./popover.ts"
import type * as progress from "./progress.ts"
import type * as radioGroup from "./radio-group.ts"
import type * as segmentedControl from "./segmented-control.ts"
import type * as resizable from "./resizable.ts"
import type * as scrollArea from "./scroll-area.ts"
import type * as select from "./select.ts"
import type * as separator from "./separator.ts"
import type * as slider from "./slider.ts"
import type * as sortableList from "./sortable-list.ts"
import type * as switchEntry from "./switch.ts"
import type * as tabs from "./tabs.ts"
import type * as toggle from "./toggle.ts"
import type * as toggleGroup from "./toggle-group.ts"
import type * as toolbar from "./toolbar.ts"
import type * as tooltip from "./tooltip.ts"
import type { ReadonlySignal } from "./reactivity.ts"

// Every option the core takes: each function's arguments (a signal's or a getter's value read
// through), and the arguments of what it makes (a controller's `item(value, options)`). A
// component's own options reach the adapters' parts, which their own checks hold.

type Read<T> =
  T extends ReadonlySignal<infer Value> ? Value : T extends () => infer Value ? Value : T

type ArgumentRefusals<Function, Name extends string> = Function extends (
  ...given: infer Given
) => unknown
  ? {
      [At in keyof Given & `${number}`]: `${Name}(${At}).${Refusals<Read<Given[At]>> & string}`
    }[keyof Given & `${number}`]
  : never

type MadeRefusals<Made, Name extends string> = Made extends EventTarget
  ? never
  : Made extends object
    ? { [Key in keyof Made & string]: ArgumentRefusals<Made[Key], `${Name}().${Key}`> }[keyof Made &
        string]
    : never

type ModuleRefusals<Module, Entry extends string> = {
  [Name in keyof Module & string]: Module[Name] extends (...given: never[]) => unknown
    ? | ArgumentRefusals<Module[Name], `${Entry}: ${Name}`>
      | MadeRefusals<ReturnType<Module[Name]>, `${Entry}: ${Name}`>
    : never
}[keyof Module & string]

interface Entries {
  index: typeof index
  reactivity: typeof reactivity
  bind: typeof bind
  vocabulary: typeof vocabulary
  authoring: typeof authoring
  testing: typeof testing
  agent: typeof agent
  reasons: typeof reasons
  accordion: typeof accordion
  alertDialog: typeof alertDialog
  avatar: typeof avatar
  button: typeof button
  checkbox: typeof checkbox
  checkboxGroup: typeof checkboxGroup
  collapsible: typeof collapsible
  combobox: typeof combobox
  contextMenu: typeof contextMenu
  dialog: typeof dialog
  direction: typeof direction
  field: typeof field
  fieldset: typeof fieldset
  form: typeof form
  hoverCard: typeof hoverCard
  listbox: typeof listbox
  menu: typeof menu
  menubar: typeof menubar
  meter: typeof meter
  navigationMenu: typeof navigationMenu
  otp: typeof otp
  dateField: typeof dateField
  input: typeof input
  label: typeof label
  command: typeof command
  numberField: typeof numberField
  autocomplete: typeof autocomplete
  pagination: typeof pagination
  rating: typeof rating
  steps: typeof steps
  editable: typeof editable
  passwordInput: typeof passwordInput
  tagsInput: typeof tagsInput
  fileUpload: typeof fileUpload
  timeField: typeof timeField
  tree: typeof tree
  dataGrid: typeof dataGrid
  colorPicker: typeof colorPicker
  tour: typeof tour
  triggerMenu: typeof triggerMenu
  datePicker: typeof datePicker
  yearPicker: typeof yearPicker
  calendar: typeof calendar
  monthPicker: typeof monthPicker
  drawer: typeof drawer
  messageScroller: typeof messageScroller
  qrCode: typeof qrCode
  autosize: typeof autosize
  carousel: typeof carousel
  toast: typeof toast
  popover: typeof popover
  progress: typeof progress
  radioGroup: typeof radioGroup
  segmentedControl: typeof segmentedControl
  resizable: typeof resizable
  scrollArea: typeof scrollArea
  select: typeof select
  separator: typeof separator
  slider: typeof slider
  sortableList: typeof sortableList
  switch: typeof switchEntry
  tabs: typeof tabs
  toggle: typeof toggle
  toggleGroup: typeof toggleGroup
  toolbar: typeof toolbar
  tooltip: typeof tooltip
}

describe("every option the core takes", () => {
  it("is an entry's, and each entry is read here", () => {
    const manifest = JSON.parse(
      readFileSync(join(import.meta.dirname, "../package.json"), "utf8")
    ) as { exports: Record<string, string> }
    const source = readFileSync(import.meta.filename, "utf8")
    const read = [...source.matchAll(/^import type \* as \w+ from "\.\/(.+)"$/gm)].map(
      ([, file]) => `./src/${file}`
    )
    expect(read.toSorted()).toEqual(Object.values(manifest.exports).toSorted())
  })

  it("takes `undefined` given outright, as a component passing its own on gives it", () => {
    // Under `exactOptionalPropertyTypes`, which the repository's checks turn on.
    expectTypeOf<OptionIsOn>().toEqualTypeOf<true>()
    const none: Named<
      { [Entry in keyof Entries]: ModuleRefusals<Entries[Entry], Entry> }[keyof Entries]
    > = {}
    expectTypeOf(none).toEqualTypeOf<{}>()
  })
})

describe("an option given as `undefined`", () => {
  it("is one not given: a placement keeps the default under it", () => {
    expect(placedBy({ side: "top" }, { side: undefined, sideOffset: 8 })).toEqual({
      ...POSITION_DEFAULTS,
      side: "top",
      sideOffset: 8,
    })
    expect(placedBy({ align: undefined }, { sticky: undefined })).toEqual(POSITION_DEFAULTS)
  })

  it("is one not given: a number field's format keeps writing the number in full", () => {
    const field = createNumberField(
      signal({ id: "n", defaultValue: 1.23456, format: { maximumFractionDigits: undefined } })
    )
    expect(field.text.peek()).toBe("1.23456")
  })
})
