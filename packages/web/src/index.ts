// Importing an entry defines its element: `import "@kirana-ui/web/dialog"`. This one defines
// them all.
import "./accordion.ts"
import "./alert-dialog.ts"
import "./autocomplete.ts"
import "./autosize.ts"
import "./avatar.ts"
import "./button.ts"
import "./calendar.ts"
import "./carousel.ts"
import "./checkbox.ts"
import "./checkbox-group.ts"
import "./collapsible.ts"
import "./color-picker.ts"
import "./combobox.ts"
import "./command.ts"
import "./context-menu.ts"
import "./date-field.ts"
import "./date-picker.ts"
import "./dialog.ts"
import "./drawer.ts"
import "./editable.ts"
import "./field.ts"
import "./fieldset.ts"
import "./file-upload.ts"
import "./form.ts"
import "./hover-card.ts"
import "./input.ts"
import "./label.ts"
import "./listbox.ts"
import "./menu.ts"
import "./menubar.ts"
import "./message-scroller.ts"
import "./meter.ts"
import "./month-picker.ts"
import "./navigation-menu.ts"
import "./number-field.ts"
import "./otp.ts"
import "./pagination.ts"
import "./password-input.ts"
import "./popover.ts"
import "./progress.ts"
import "./qr-code.ts"
import "./radio-group.ts"
import "./rating.ts"
import "./resizable.ts"
import "./scroll-area.ts"
import "./segmented-control.ts"
import "./select.ts"
import "./separator.ts"
import "./slider.ts"
import "./sortable-list.ts"
import "./steps.ts"
import "./switch.ts"
import "./tabs.ts"
import "./tags-input.ts"
import "./time-field.ts"
import "./toast.ts"
import "./toggle.ts"
import "./toggle-group.ts"
import "./toolbar.ts"
import "./tooltip.ts"
import "./tour.ts"
import "./tree.ts"
import "./data-grid.ts"
import "./trigger-menu.ts"
import "./year-picker.ts"

export {
  controllerAround,
  defineElement,
  entryAround,
  hostAround,
  partAround,
  partProps,
} from "./runtime.ts"
export type { Drawn, Each, ElementSpec } from "./runtime.ts"
// The core's types an event's detail or a property names: imported from this package, the one
// a project installs.
// Types only: nothing of the core's is drawn in by them.
export type { Placed } from "./around.ts"
export type {
  Align,
  Anchor,
  AnchorOption,
  Bindable,
  ChangeDetails,
  ChangeSource,
  CollisionAvoidance,
  CollisionBoundary,
  CollisionPadding,
  ComponentDefinition,
  Direction,
  ItemLabels,
  ListCollection,
  OffsetData,
  OffsetFunction,
  Orientation,
  Part,
  PartDefinition,
  PartProps,
  PartState,
  PartStyle,
  PhysicalSide,
  PositionOptions,
  Presentation,
  ReadonlySignal,
  Side,
  Signal,
  StateDefinition,
  StateOf,
} from "@kirana-ui/core"
export type {
  YearPickerMode,
  YearPickerValue,
  YearPickerValueOf,
  YearPickerYear,
} from "@kirana-ui/core/year-picker"
export type {
  CalendarDay,
  CalendarMode,
  CalendarMonth,
  CalendarValue,
  CalendarValueOf,
  CalendarWeekday,
  DateRange,
  IsoDate,
} from "@kirana-ui/core/calendar"
export type {
  MonthPickerMode,
  MonthPickerMonth,
  MonthPickerValue,
  MonthPickerValueOf,
} from "@kirana-ui/core/month-picker"
export type { MenuActions, MenuState } from "@kirana-ui/core/menu"
export type { DateFieldSegment, DateUnit } from "@kirana-ui/core/date-field"
export type {
  DatePickerMode,
  DatePickerRange,
  DatePickerValue,
  DatePickerValueOf,
} from "@kirana-ui/core/date-picker"
export type { DrawerSide, DrawerSnapPoint } from "@kirana-ui/core/drawer"
export type { FieldActions, FieldState, FieldValidity, ValidityKey } from "@kirana-ui/core/field"
export type {
  FormActions,
  FormErrors,
  FormState,
  FormValues,
  ValidationMode,
} from "@kirana-ui/core/form"
export type { PaginationEntry } from "@kirana-ui/core/pagination"
export type { PopoverActions, PopoverState } from "@kirana-ui/core/popover"
export type { TagsInputEntry } from "@kirana-ui/core/tags-input"
export type {
  HourCycle,
  IsoTime,
  TimeFieldSegment,
  TimeGranularity,
  TimeUnit,
} from "@kirana-ui/core/time-field"
export type {
  FileRejection,
  FileRejectionReason,
  FileUploadEntry,
} from "@kirana-ui/core/file-upload"
export type { NavigationMenuActions, NavigationMenuState } from "@kirana-ui/core/navigation-menu"
export type { QrCorrection } from "@kirana-ui/core/qr-code"
export type { OtpValidation } from "@kirana-ui/core/otp"
export type { TreeSelectionMode } from "@kirana-ui/core/tree"
export type {
  DataGridSelectionMode,
  DataGridSort,
  DataGridSortDirection,
} from "@kirana-ui/core/data-grid"
export type {
  ColorFormat,
  ColorPickerInputChannel,
  ColorPickerSliderChannel,
  ColorPickerThumb,
  Hsva,
} from "@kirana-ui/core/color-picker"
export type { TourStep, TourTarget } from "@kirana-ui/core/tour"
export type {
  TriggerMenuChangeDetails,
  TriggerMenuChangeNotice,
  TriggerMenuChoice,
} from "@kirana-ui/core/trigger-menu"
export type { ResizableActions, ResizableLayout, ResizableSize } from "@kirana-ui/core/resizable"
export type { SelectShown } from "@kirana-ui/core/select"
export type { AutocompleteActions, AutocompleteState } from "@kirana-ui/core/autocomplete"
export type {
  ComboboxActions,
  ComboboxEntry,
  ComboboxGroupData,
  ComboboxGroupEntry,
  ComboboxItemData,
  ComboboxItemEntry,
  ComboboxShown,
  ComboboxState,
} from "@kirana-ui/core/combobox"
export type { SliderChangeDetails, SliderTold, SliderValue } from "@kirana-ui/core/slider"
export type { ImageStatus } from "@kirana-ui/core/avatar"
export type { HoverPopupActions, HoverPopupState } from "@kirana-ui/core/tooltip"
export type { CarouselActions, CarouselAutoplay, CarouselState } from "@kirana-ui/core/carousel"
export type {
  MessageScrollerActions,
  MessageScrollerBehavior,
  MessageScrollerBlock,
  MessageScrollerDirection,
  MessageScrollerInitial,
  MessageScrollerItemScrollOptions,
  MessageScrollerScrollOptions,
  MessageScrollerState,
} from "@kirana-ui/core/message-scroller"
export type { SortableListMessage, SortableListMove } from "@kirana-ui/core/sortable-list"
// Why a change was told: whether its reason is a dismissal, and each callback's reasons by
// name (`DialogOpenChangeReason` …), with `ChangeNotice` for a change that cannot be refused.
export { isDismissal } from "@kirana-ui/core"
export type * from "@kirana-ui/core/reasons"
// A component's handle, given through `actionsRef`: its actions, its state now (`state()`) and
// a way to follow it (`subscribe`).
export type { Handle } from "@kirana-ui/core"
export type { DialogActions, DialogState } from "@kirana-ui/core/dialog"
export type { ResizableState } from "@kirana-ui/core/resizable"
export type { SelectActions, SelectState } from "@kirana-ui/core/select"
