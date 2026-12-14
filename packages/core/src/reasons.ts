import type { PartDefinition, ReasonOf } from "./part.ts"
import type { Vocabulary } from "./vocabulary.ts"

export type { ChangeNotice, DismissalReason } from "./part.ts"
export type { SliderChangeNotice } from "./slider.ts"
export type { ChangeReason } from "./reasons.vocabulary.ts"

// Each change callback's reasons by name, as its props type it, read from the part's
// `callbacks` in the vocabulary: one list for the types, the published vocabulary and the docs.
type Of<
  Component extends keyof Vocabulary,
  Part extends keyof Vocabulary[Component],
  Callback extends string,
> = Vocabulary[Component][Part] extends infer Definition extends PartDefinition
  ? ReasonOf<Definition, Callback>
  : never

/** Why an accordion's `onValueChange` is told. */
export type AccordionValueChangeReason = Of<"accordion", "root", "onValueChange">
/** Why an alert dialog's `onOpenChange` is told. */
export type AlertDialogOpenChangeReason = Of<"alertDialog", "root", "onOpenChange">
/** Why an autocomplete's `onValueChange` is told. */
export type AutocompleteValueChangeReason = Of<"autocomplete", "root", "onValueChange">
/** Why an autocomplete's `onOpenChange` is told. */
export type AutocompleteOpenChangeReason = Of<"autocomplete", "root", "onOpenChange">
/** Why an autocomplete's `onHighlightedValueChange` is told. */
export type AutocompleteHighlightedValueChangeReason = Of<
  "autocomplete",
  "root",
  "onHighlightedValueChange"
>
/** Why a calendar's `onValueChange` is told. */
export type CalendarValueChangeReason = Of<"calendar", "root", "onValueChange">
/** Why a calendar's `onMonthChange` is told. */
export type CalendarMonthChangeReason = Of<"calendar", "root", "onMonthChange">
/** Why a carousel's `onIndexChange` is told. */
export type CarouselIndexChangeReason = Of<"carousel", "root", "onIndexChange">
/** Why a carousel's `onPlayingChange` is told. */
export type CarouselPlayingChangeReason = Of<"carousel", "root", "onPlayingChange">
/** Why a checkbox's `onCheckedChange` is told. */
export type CheckboxCheckedChangeReason = Of<"checkbox", "root", "onCheckedChange">
/** Why a checkbox group's `onValueChange` is told. */
export type CheckboxGroupValueChangeReason = Of<"checkboxGroup", "root", "onValueChange">
/** Why a collapsible's `onOpenChange` is told. */
export type CollapsibleOpenChangeReason = Of<"collapsible", "root", "onOpenChange">
/** Why a color picker's `onValueChange` is told. */
export type ColorPickerValueChangeReason = Of<"colorPicker", "root", "onValueChange">
/** Why a color picker's `onValueCommitted` is told. */
export type ColorPickerValueCommittedReason = Of<"colorPicker", "root", "onValueCommitted">
/** Why a color picker's `onFormatChange` is told. */
export type ColorPickerFormatChangeReason = Of<"colorPicker", "root", "onFormatChange">
/** Why a combobox's `onValueChange` is told. */
export type ComboboxValueChangeReason = Of<"combobox", "root", "onValueChange">
/** Why a combobox's `onValuesChange` is told. */
export type ComboboxValuesChangeReason = Of<"combobox", "root", "onValuesChange">
/** Why a combobox's `onInputValueChange` is told. */
export type ComboboxInputValueChangeReason = Of<"combobox", "root", "onInputValueChange">
/** Why a combobox's `onOpenChange` is told. */
export type ComboboxOpenChangeReason = Of<"combobox", "root", "onOpenChange">
/** Why a combobox's `onHighlightedValueChange` is told. */
export type ComboboxHighlightedValueChangeReason = Of<
  "combobox",
  "root",
  "onHighlightedValueChange"
>
/** Why a command's `onInputValueChange` is told. */
export type CommandInputValueChangeReason = Of<"command", "root", "onInputValueChange">
/** Why a command's `onHighlightedValueChange` is told. */
export type CommandHighlightedValueChangeReason = Of<"command", "root", "onHighlightedValueChange">
/** Why a command's `onSelect` is told. */
export type CommandSelectReason = Of<"command", "root", "onSelect">
/** Why a command item's `onSelect` is told. */
export type CommandItemSelectReason = Of<"command", "item", "onSelect">
/** Why a data grid's `onSelectedChange` is told. */
export type DataGridSelectedChangeReason = Of<"dataGrid", "root", "onSelectedChange">
/** Why a data grid's `onSortChange` is told. */
export type DataGridSortChangeReason = Of<"dataGrid", "root", "onSortChange">
/** Why a date field's `onValueChange` is told. */
export type DateFieldValueChangeReason = Of<"dateField", "root", "onValueChange">
/** Why a date picker's `onValueChange` is told. */
export type DatePickerValueChangeReason = Of<"datePicker", "root", "onValueChange">
/** Why a date picker's `onOpenChange` is told. */
export type DatePickerOpenChangeReason = Of<"datePicker", "root", "onOpenChange">
/** Why a date picker's `onMonthChange` is told. */
export type DatePickerMonthChangeReason = Of<"datePicker", "root", "onMonthChange">
/** Why a dialog's `onOpenChange` is told. */
export type DialogOpenChangeReason = Of<"dialog", "root", "onOpenChange">
/** Why a drawer's `onOpenChange` is told. */
export type DrawerOpenChangeReason = Of<"drawer", "root", "onOpenChange">
/** Why a drawer's `onSnapPointChange` is told. */
export type DrawerSnapPointChangeReason = Of<"drawer", "root", "onSnapPointChange">
/** Why an editable's `onValueChange` is told. */
export type EditableValueChangeReason = Of<"editable", "root", "onValueChange">
/** Why an editable's `onEditingChange` is told. */
export type EditableEditingChangeReason = Of<"editable", "root", "onEditingChange">
/** Why a file upload's `onFilesChange` is told. */
export type FileUploadFilesChangeReason = Of<"fileUpload", "root", "onFilesChange">
/** Why a form's `onFormSubmit` is told. */
export type FormSubmitReason = Of<"form", "root", "onFormSubmit">
/** Why a hover card's `onOpenChange` is told. */
export type HoverCardOpenChangeReason = Of<"hoverCard", "root", "onOpenChange">
/** Why an input's `onValueChange` is told. */
export type InputValueChangeReason = Of<"input", "input", "onValueChange">
/** Why a listbox's `onValueChange` is told. */
export type ListboxValueChangeReason = Of<"listbox", "root", "onValueChange">
/** Why a menu's `onOpenChange` is told. */
export type MenuOpenChangeReason = Of<"menu", "root", "onOpenChange">
/** Why a menu checkbox item's `onCheckedChange` is told. */
export type MenuCheckboxItemCheckedChangeReason = Of<"menu", "checkboxItem", "onCheckedChange">
/** Why a menu radio group's `onValueChange` is told. */
export type MenuRadioGroupValueChangeReason = Of<"menu", "radioGroup", "onValueChange">
/** Why a message scroller's `onAtBottomChange` is told. */
export type MessageScrollerAtBottomChangeReason = Of<"messageScroller", "root", "onAtBottomChange">
/** Why a message scroller's `onAtTopChange` is told. */
export type MessageScrollerAtTopChangeReason = Of<"messageScroller", "root", "onAtTopChange">
/** Why a message scroller's `onCurrentItemChange` is told. */
export type MessageScrollerCurrentItemChangeReason = Of<
  "messageScroller",
  "root",
  "onCurrentItemChange"
>
/** Why a message scroller's `onItemsInViewChange` is told. */
export type MessageScrollerItemsInViewChangeReason = Of<
  "messageScroller",
  "root",
  "onItemsInViewChange"
>
/** Why a month picker's `onValueChange` is told. */
export type MonthPickerValueChangeReason = Of<"monthPicker", "root", "onValueChange">
/** Why a month picker's `onYearChange` is told. */
export type MonthPickerYearChangeReason = Of<"monthPicker", "root", "onYearChange">
/** Why a navigation menu's `onValueChange` is told. */
export type NavigationMenuValueChangeReason = Of<"navigationMenu", "root", "onValueChange">
/** Why a number field's `onValueChange` is told. */
export type NumberFieldValueChangeReason = Of<"numberField", "root", "onValueChange">
/** Why a number field's `onValueCommitted` is told. */
export type NumberFieldValueCommittedReason = Of<"numberField", "root", "onValueCommitted">
/** Why an otp's `onValueChange` is told. */
export type OtpValueChangeReason = Of<"otp", "root", "onValueChange">
/** Why an otp's `onValueComplete` is told. */
export type OtpValueCompleteReason = Of<"otp", "root", "onValueComplete">
/** Why a pagination's `onPageChange` is told. */
export type PaginationPageChangeReason = Of<"pagination", "root", "onPageChange">
/** Why a password input's `onVisibleChange` is told. */
export type PasswordInputVisibleChangeReason = Of<"passwordInput", "root", "onVisibleChange">
/** Why a password input's `onValueChange` is told. */
export type PasswordInputValueChangeReason = Of<"passwordInput", "root", "onValueChange">
/** Why a popover's `onOpenChange` is told. */
export type PopoverOpenChangeReason = Of<"popover", "root", "onOpenChange">
/** Why a radio group's `onValueChange` is told. */
export type RadioGroupValueChangeReason = Of<"radioGroup", "root", "onValueChange">
/** Why a rating's `onValueChange` is told. */
export type RatingValueChangeReason = Of<"rating", "root", "onValueChange">
/** Why a resizable's `onSizesChange` is told. */
export type ResizableSizesChangeReason = Of<"resizable", "group", "onSizesChange">
/** Why a resizable's `onLayoutChange` is told. */
export type ResizableLayoutChangeReason = Of<"resizable", "group", "onLayoutChange">
/** Why a resizable panel's `onResize` is told. */
export type ResizablePanelResizeReason = Of<"resizable", "panel", "onResize">
/** Why a segmented control's `onValueChange` is told. */
export type SegmentedControlValueChangeReason = Of<"segmentedControl", "root", "onValueChange">
/** Why a select's `onValueChange` is told. */
export type SelectValueChangeReason = Of<"select", "root", "onValueChange">
/** Why a select's `onValuesChange` is told. */
export type SelectValuesChangeReason = Of<"select", "root", "onValuesChange">
/** Why a select's `onOpenChange` is told. */
export type SelectOpenChangeReason = Of<"select", "root", "onOpenChange">
/** Why a slider's `onValueChange` is told. */
export type SliderValueChangeReason = Of<"slider", "root", "onValueChange">
/** Why a slider's `onValueCommitted` is told. */
export type SliderValueCommittedReason = Of<"slider", "root", "onValueCommitted">
/** Why a sortable list's `onMove` is told. */
export type SortableListMoveReason = Of<"sortableList", "root", "onMove">
/** Why a steps's `onStepChange` is told. */
export type StepsStepChangeReason = Of<"steps", "root", "onStepChange">
/** Why a switch's `onCheckedChange` is told. */
export type SwitchCheckedChangeReason = Of<"switch", "root", "onCheckedChange">
/** Why a tabs's `onValueChange` is told. */
export type TabsValueChangeReason = Of<"tabs", "root", "onValueChange">
/** Why a tags input's `onValueChange` is told. */
export type TagsInputValueChangeReason = Of<"tagsInput", "root", "onValueChange">
/** Why a time field's `onValueChange` is told. */
export type TimeFieldValueChangeReason = Of<"timeField", "root", "onValueChange">
/** Why a toast's `onClose` is told. */
export type ToastCloseReason = Of<"toast", "root", "onClose">
/** Why a toast action's `onAction` is told. */
export type ToastActionReason = Of<"toast", "action", "onAction">
/** Why a toggle's `onPressedChange` is told. */
export type TogglePressedChangeReason = Of<"toggle", "root", "onPressedChange">
/** Why a toggle group's `onValueChange` is told. */
export type ToggleGroupValueChangeReason = Of<"toggleGroup", "root", "onValueChange">
/**
 * Why a tooltip's or a hover card's `onOpenChange` is told: one controller, and one list of
 * reasons, the parts drawn for either.
 */
export type HoverPopupOpenChangeReason =
  // oxlint-disable-next-line typescript/no-duplicate-type-constituents -- the same list today, each component naming its own
  TooltipOpenChangeReason | HoverCardOpenChangeReason
/** Why a tooltip's `onOpenChange` is told. */
export type TooltipOpenChangeReason = Of<"tooltip", "root", "onOpenChange">
/** Why a tour's `onOpenChange` is told. */
export type TourOpenChangeReason = Of<"tour", "root", "onOpenChange">
/** Why a tour's `onStepChange` is told. */
export type TourStepChangeReason = Of<"tour", "root", "onStepChange">
/** Why a tree's `onExpandedChange` is told. */
export type TreeExpandedChangeReason = Of<"tree", "root", "onExpandedChange">
/** Why a tree's `onSelectedChange` is told. */
export type TreeSelectedChangeReason = Of<"tree", "root", "onSelectedChange">
/** Why a trigger menu's `onOpenChange` is told. */
export type TriggerMenuOpenChangeReason = Of<"triggerMenu", "root", "onOpenChange">
/** Why a trigger menu's `onQueryChange` is told. */
export type TriggerMenuQueryChangeReason = Of<"triggerMenu", "root", "onQueryChange">
/** Why a trigger menu's `onSelect` is told. */
export type TriggerMenuSelectReason = Of<"triggerMenu", "root", "onSelect">
/** Why a trigger menu item's `onSelect` is told. */
export type TriggerMenuItemSelectReason = Of<"triggerMenu", "item", "onSelect">
/** Why a year picker's `onValueChange` is told. */
export type YearPickerValueChangeReason = Of<"yearPicker", "root", "onValueChange">
/** Why a year picker's `onPageChange` is told. */
export type YearPickerPageChangeReason = Of<"yearPicker", "root", "onPageChange">
