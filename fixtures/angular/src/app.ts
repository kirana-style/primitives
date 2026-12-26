import { Component, computed, inject, signal } from "@angular/core"
import { JapaneseCalendar } from "@internationalized/date"
import {
  KpAccordion,
  KpAccordionHeader,
  KpAccordionItem,
  KpAccordionPanel,
  KpAccordionTrigger,
  KpAvatar,
  KpAvatarFallback,
  KpAvatarImage,
  KpButton,
  KpCheckbox,
  KpCheckboxGroup,
  KpCheckboxIndicator,
  KpCollapsible,
  KpCollapsiblePanel,
  KpCollapsibleTrigger,
  KpAlertDialog,
  KpDialog,
  KpDialogBackdrop,
  KpDialogClose,
  KpDialogDescription,
  KpDialogPopup,
  KpDialogPortal,
  KpDialogTitle,
  KpDialogTrigger,
  KpDialogViewport,
  KpHoverCard,
  KpHoverCardPopup,
  KpHoverCardPortal,
  KpHoverCardPositioner,
  KpHoverCardTrigger,
  KpCombobox,
  KpComboboxChip,
  KpComboboxChipRemove,
  KpComboboxChips,
  KpComboboxClear,
  KpComboboxCollection,
  KpComboboxEmpty,
  KpComboboxHiddenInput,
  KpComboboxInput,
  KpComboboxItem,
  KpComboboxItemIndicator,
  KpComboboxList,
  KpComboboxPopup,
  KpComboboxPortal,
  KpComboboxPositioner,
  KpComboboxStatus,
  KpComboboxTrigger,
  KpComboboxValue,
  KpContextMenuTrigger,
  KpListbox,
  KpListboxGroup,
  KpListboxGroupLabel,
  KpListboxItem,
  KpListboxItemIndicator,
  KpMenu,
  KpMenubar,
  KpMenuCheckboxItem,
  KpMenuCheckboxItemIndicator,
  KpMenuGroup,
  KpMenuGroupLabel,
  KpMenuItem,
  KpMenuLinkItem,
  KpMenuPopup,
  KpMenuPortal,
  KpMenuPositioner,
  KpMenuRadioGroup,
  KpMenuRadioItem,
  KpMenuRadioItemIndicator,
  KpMenuSeparator,
  KpMenuSubmenuRoot,
  KpMenuSubmenuTrigger,
  KpMenuTrigger,
  KpMeter,
  KpNavigationMenu,
  KpNavigationMenuContent,
  KpNavigationMenuIcon,
  KpNavigationMenuItem,
  KpNavigationMenuLink,
  KpNavigationMenuList,
  KpNavigationMenuPopup,
  KpNavigationMenuPortal,
  KpNavigationMenuPositioner,
  KpNavigationMenuTrigger,
  KpNavigationMenuViewport,
  KpMeterIndicator,
  KpMeterLabel,
  KpMeterTrack,
  KpMeterValue,
  KpOtp,
  KpCommand,
  KpCommandEmpty,
  KpCommandGroup,
  KpCommandGroupHeading,
  KpCommandInput,
  KpCommandItem,
  KpCommandList,
  KpCommandSeparator,
  KpInput,
  KpLabel,
  KpPortalProvider,
  KpComboboxGroup,
  KpComboboxGroupLabel,
  KpComboboxSeparator,
  KpPagination,
  KpPaginationEllipsis,
  KpPaginationItem,
  KpPaginationItems,
  KpPaginationNext,
  KpPaginationPrevious,
  KpEditable,
  KpEditableCancelTrigger,
  KpEditableEditTrigger,
  KpEditableInput,
  KpEditablePreview,
  KpEditableSubmitTrigger,
  KpPasswordInput,
  KpPasswordInputIndicator,
  KpPasswordInputInput,
  KpPasswordInputToggle,
  KpRating,
  KpRatingItem,
  KpRatingItems,
  KpTree,
  KpTreeGroup,
  KpTreeItem,
  KpTreeItemIndicator,
  KpTreeItemRow,
  KpTreeItemText,
  KpDataGrid,
  KpDataGridBody,
  KpDataGridCell,
  KpDataGridColumnHeader,
  KpDataGridHeader,
  KpDataGridRow,
  KpDataGridSelectAll,
  KpDataGridSelectRow,
  KpColorPicker,
  KpColorPickerArea,
  KpColorPickerAreaThumb,
  KpColorPickerChannelInput,
  KpColorPickerChannelSlider,
  KpColorPickerChannelSliderThumb,
  KpColorPickerChannelSliderTrack,
  KpColorPickerFormatTrigger,
  KpColorPickerSwatch,
  KpColorPickerSwatchTrigger,
  KpColorPickerValueText,
  KpTour,
  KpTourArrow,
  KpTourClose,
  KpTourDescription,
  KpTourNext,
  KpTourPopup,
  KpTourPortal,
  KpTourPositioner,
  KpTourPrevious,
  KpTourSpotlight,
  KpTourTitle,
  KpTriggerMenu,
  KpTriggerMenuEmpty,
  KpTriggerMenuGroup,
  KpTriggerMenuGroupLabel,
  KpTriggerMenuInput,
  KpTriggerMenuItem,
  KpTriggerMenuPopup,
  KpTriggerMenuPortal,
  KpTriggerMenuPositioner,
  KpTriggerMenuTextarea,
  KpSteps,
  KpStepsCompleted,
  KpStepsContent,
  KpStepsIndicator,
  KpStepsItem,
  KpStepsList,
  KpStepsNext,
  KpStepsPrevious,
  KpStepsSeparator,
  KpStepsTrigger,
  KpTagsInput,
  KpTagsInputClear,
  KpTagsInputInput,
  KpTagsInputItem,
  KpTagsInputItemInput,
  KpTagsInputItemRemove,
  KpTagsInputItemText,
  KpTagsInputItems,
  KpTagsInputList,
  KpFileUpload,
  KpFileUploadClear,
  KpFileUploadDropzone,
  KpFileUploadItem,
  KpFileUploadItemName,
  KpFileUploadItemRemove,
  KpFileUploadItemSize,
  KpFileUploadItems,
  KpFileUploadList,
  KpFileUploadTrigger,
  KpTimeField,
  KpTimeFieldInput,
  KpTimeFieldSegment,
  KpTimeFieldSegments,
  KpDatePicker,
  KpDatePickerCalendar,
  KpDatePickerClear,
  KpDatePickerField,
  KpDatePickerPreset,
  KpSelectGroup,
  KpSelectGroupLabel,
  KpSelectSeparator,
  KpNumberField,
  KpNumberFieldDecrement,
  KpNumberFieldGroup,
  KpNumberFieldIncrement,
  KpNumberFieldInput,
  KpNumberFieldScrubArea,
  KpNumberFieldScrubAreaCursor,
  KpSelectList,
  KpSelectScrollDownArrow,
  KpSelectScrollUpArrow,
  KpDateField,
  KpDateFieldInput,
  KpDateFieldSegment,
  KpDateFieldSegments,
  KpCalendar,
  KpCalendarCell,
  KpCalendarDay,
  KpCalendarGrid,
  KpCalendarHeadCell,
  KpCalendarHeading,
  KpCalendarInput,
  KpCalendarMonths,
  KpCalendarNext,
  KpCalendarPrevious,
  KpCalendarWeekdays,
  KpCalendarWeeks,
  KpMonthPicker,
  KpMonthPickerCell,
  KpMonthPickerGrid,
  KpMonthPickerHeading,
  KpMonthPickerInput,
  KpMonthPickerMonth,
  KpMonthPickerNext,
  KpMonthPickerPrevious,
  KpMonthPickerRows,
  KpYearPicker,
  KpYearPickerCell,
  KpYearPickerGrid,
  KpYearPickerHeading,
  KpYearPickerInput,
  KpYearPickerNext,
  KpYearPickerPrevious,
  KpYearPickerRows,
  KpYearPickerYear,
  KpMessageScroller,
  KpMessageScrollerButton,
  KpMessageScrollerContent,
  KpMessageScrollerItem,
  KpMessageScrollerViewport,
  KpQrCode,
  KpQrCodeFrame,
  KpQrCodePattern,
  KpAutosizeTextarea,
  KpCarousel,
  KpCarouselIndicator,
  KpCarouselItem,
  KpCarouselNext,
  KpCarouselPrevious,
  KpCarouselViewport,
  KpToastAction,
  KpToastClose,
  KpToastDescription,
  KpToastList,
  KpToastRoot,
  KpToastContent,
  KpToastTitle,
  KpToastViewport,
  createToaster,
  KpOtpCaret,
  KpOtpGroup,
  KpOtpInput,
  KpOtpSeparator,
  KpOtpSlot,
  KpResizableGroup,
  KpResizableHandle,
  KpResizablePanel,
  KpPopover,
  KpPopoverArrow,
  KpPopoverBackdrop,
  KpPopoverClose,
  KpPopoverDescription,
  KpPopoverPopup,
  KpPopoverPortal,
  KpPopoverPositioner,
  KpPopoverTitle,
  KpPopoverTrigger,
  KpProgress,
  KpProgressIndicator,
  KpProgressLabel,
  KpProgressTrack,
  KpProgressValue,
  KpRadioGroup,
  KpRadioGroupIndicator,
  KpRadioGroupItem,
  KpSegmentedControl,
  KpSegmentedControlIndicator,
  KpSegmentedControlItem,
  KpSelect,
  KpSelectBackdrop,
  KpSelectInput,
  KpSelectItem,
  KpSelectItemIndicator,
  KpSelectItemText,
  KpSelectPopup,
  KpSelectPortal,
  KpSelectPositioner,
  KpSelectTrigger,
  KpSelectValue,
  KpField,
  KpFieldControl,
  KpFieldDescription,
  KpFieldError,
  KpFieldLabel,
  KpFieldValidity,
  KpFieldset,
  KpFieldsetLegend,
  KpForm,
  KpDirection,
  KpSeparator,
  KpSlider,
  KpSliderControl,
  KpSliderIndicator,
  KpSliderThumb,
  KpSliderTrack,
  KpSliderValue,
  KpSwitch,
  KpSwitchThumb,
  KpTabs,
  KpTabsIndicator,
  KpTabsList,
  KpTabsPanel,
  KpTabsTab,
  KpScrollArea,
  KpScrollAreaContent,
  KpScrollAreaCorner,
  KpScrollAreaScrollbar,
  KpScrollAreaThumb,
  KpScrollAreaViewport,
  KpToggle,
  KpToggleGroup,
  KpToolbar,
  KpToolbarButton,
  KpToolbarGroup,
  KpToolbarInput,
  KpToolbarLink,
  KpToolbarSeparator,
  KpTooltip,
  KpTooltipArrow,
  KpTooltipPopup,
  KpTooltipPortal,
  KpTooltipPositioner,
  KpTooltipTrigger,
  KpSortableList,
  KpSortableListHandle,
  KpSortableListItem,
  KpSortableListList,
  KpSortableListStatus,
} from "@kirana-ui/angular"
import type {
  MessageScrollerActions,
  NavigationMenuActions,
  CarouselActions,
  HoverPopupActions,
  CarouselState,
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
  TourStep,
  ChangeDetails,
  MenuActions,
  SortableListMessage,
  FieldActions,
  FormActions,
  SortableListMove,
  DataGridSort,
  TriggerMenuChangeDetails,
} from "@kirana-ui/angular"

import {
  KuiAutocomplete,
  KuiCode,
  KuiContextMenu,
  KuiPin,
  KuiDialog,
  KuiDialogClose,
  KuiDialogContent,
  KuiDialogTitle,
  KuiDialogTrigger,
  KuiDrawer,
  KuiMark,
  KuiReach,
  KuiTooltip,
  KuiTooltipPositioner,
  Reached,
} from "./design-system"

// A tour's steps: what each says is the page's own, kept beside the step. One is about an element
// of its own section, one about another section's, and the last about none.
interface PageStep extends TourStep {
  title: string
  body: string
}
/** A row of the fixture's conversation. */
interface Line {
  id: string
  text: string
  anchor?: boolean
}
// A value that is an object, named and sent by what its caller says of it.
interface City {
  code: string
  name: string
}
// The data grid's rows: the page draws them in the order its grid's sort asks for.
const FILES = [
  { id: "notes", name: "Notes", size: 4, locked: false },
  { id: "budget", name: "Budget", size: 12, locked: false },
  { id: "archive", name: "Archive", size: 30, locked: true },
  { id: "photo", name: "Photo", size: 8, locked: false },
]
// What the tour's popup tells its template of the step it shows.
interface Shown {
  step: TourStep | undefined
  current: number
  total: number
}
const TOUR: PageStep[] = [
  { id: "files", target: '[data-testid="tr1"]', title: "Files", body: "Documents and music." },
  { id: "stars", target: '[data-testid="rt1"]', title: "Stars", body: "How much it was liked." },
  { id: "done", title: "All set", body: "That is the whole page." },
]

/**
 * The page every adapter draws, element for element: the conformance run walks it and compares
 * the DOM of each state across adapters. Change it in all three fixtures at once.
 *
 * An input is bound (`[kpId]="'c1'"`), not written as an attribute: Angular leaves a static
 * attribute on the element beside the input that reads it.
 */
/** A list with one item moved, as a caller who holds the order moves it. */
function reordered<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

@Component({
  selector: "app-root",
  imports: [
    KuiAutocomplete,
    KuiCode,
    KuiContextMenu,
    KuiReach,
    KuiPin,
    KuiDialog,
    KuiDialogClose,
    KuiDialogContent,
    KuiDialogTitle,
    KuiDialogTrigger,
    KuiDrawer,
    KuiMark,
    KuiTooltip,
    KuiTooltipPositioner,
    KpAccordion,
    KpAccordionHeader,
    KpAccordionItem,
    KpAccordionPanel,
    KpAccordionTrigger,
    KpAvatar,
    KpAvatarFallback,
    KpAvatarImage,
    KpButton,
    KpCheckbox,
    KpCheckboxGroup,
    KpCheckboxIndicator,
    KpCollapsible,
    KpCollapsiblePanel,
    KpCollapsibleTrigger,
    KpAlertDialog,
    KpDialog,
    KpDialogBackdrop,
    KpDialogClose,
    KpDialogDescription,
    KpDialogPopup,
    KpDialogPortal,
    KpDialogTitle,
    KpDialogTrigger,
    KpDialogViewport,
    KpHoverCard,
    KpHoverCardPopup,
    KpHoverCardPortal,
    KpHoverCardPositioner,
    KpHoverCardTrigger,
    KpCombobox,
    KpComboboxChip,
    KpComboboxChipRemove,
    KpComboboxChips,
    KpComboboxClear,
    KpComboboxCollection,
    KpComboboxEmpty,
    KpComboboxHiddenInput,
    KpComboboxInput,
    KpComboboxItem,
    KpComboboxItemIndicator,
    KpComboboxList,
    KpComboboxPopup,
    KpComboboxPortal,
    KpComboboxPositioner,
    KpComboboxStatus,
    KpComboboxTrigger,
    KpComboboxValue,
    KpContextMenuTrigger,
    KpListbox,
    KpListboxGroup,
    KpListboxGroupLabel,
    KpListboxItem,
    KpListboxItemIndicator,
    KpMenu,
    KpMenubar,
    KpMenuCheckboxItem,
    KpMenuCheckboxItemIndicator,
    KpMenuGroup,
    KpMenuGroupLabel,
    KpMenuItem,
    KpMenuLinkItem,
    KpMenuPopup,
    KpMenuPortal,
    KpMenuPositioner,
    KpMenuRadioGroup,
    KpMenuRadioItem,
    KpMenuRadioItemIndicator,
    KpMenuSeparator,
    KpMenuSubmenuRoot,
    KpMenuSubmenuTrigger,
    KpMenuTrigger,
    KpMeter,
    KpNavigationMenu,
    KpNavigationMenuContent,
    KpNavigationMenuIcon,
    KpNavigationMenuItem,
    KpNavigationMenuLink,
    KpNavigationMenuList,
    KpNavigationMenuPopup,
    KpNavigationMenuPortal,
    KpNavigationMenuPositioner,
    KpNavigationMenuTrigger,
    KpNavigationMenuViewport,
    KpMeterIndicator,
    KpMeterLabel,
    KpMeterTrack,
    KpMeterValue,
    KpOtp,
    KpCommand,
    KpCommandEmpty,
    KpCommandGroup,
    KpCommandGroupHeading,
    KpCommandInput,
    KpCommandItem,
    KpCommandList,
    KpCommandSeparator,
    KpInput,
    KpLabel,
    KpPortalProvider,
    KpComboboxGroup,
    KpComboboxGroupLabel,
    KpComboboxSeparator,
    KpPagination,
    KpPaginationEllipsis,
    KpPaginationItem,
    KpPaginationItems,
    KpPaginationNext,
    KpPaginationPrevious,
    KpEditable,
    KpEditableCancelTrigger,
    KpEditableEditTrigger,
    KpEditableInput,
    KpEditablePreview,
    KpEditableSubmitTrigger,
    KpPasswordInput,
    KpPasswordInputIndicator,
    KpPasswordInputInput,
    KpPasswordInputToggle,
    KpRating,
    KpRatingItem,
    KpRatingItems,
    KpTree,
    KpTreeGroup,
    KpTreeItem,
    KpTreeItemIndicator,
    KpTreeItemRow,
    KpTreeItemText,
    KpDataGrid,
    KpDataGridBody,
    KpDataGridCell,
    KpDataGridColumnHeader,
    KpDataGridHeader,
    KpDataGridRow,
    KpDataGridSelectAll,
    KpDataGridSelectRow,
    KpColorPicker,
    KpColorPickerArea,
    KpColorPickerAreaThumb,
    KpColorPickerChannelInput,
    KpColorPickerChannelSlider,
    KpColorPickerChannelSliderThumb,
    KpColorPickerChannelSliderTrack,
    KpColorPickerFormatTrigger,
    KpColorPickerSwatch,
    KpColorPickerSwatchTrigger,
    KpColorPickerValueText,
    KpTour,
    KpTourArrow,
    KpTourClose,
    KpTourDescription,
    KpTourNext,
    KpTourPopup,
    KpTourPortal,
    KpTourPositioner,
    KpTourPrevious,
    KpTourSpotlight,
    KpTourTitle,
    KpTriggerMenu,
    KpTriggerMenuEmpty,
    KpTriggerMenuGroup,
    KpTriggerMenuGroupLabel,
    KpTriggerMenuInput,
    KpTriggerMenuItem,
    KpTriggerMenuPopup,
    KpTriggerMenuPortal,
    KpTriggerMenuPositioner,
    KpTriggerMenuTextarea,
    KpSteps,
    KpStepsCompleted,
    KpStepsContent,
    KpStepsIndicator,
    KpStepsItem,
    KpStepsList,
    KpStepsNext,
    KpStepsPrevious,
    KpStepsSeparator,
    KpStepsTrigger,
    KpTagsInput,
    KpTagsInputClear,
    KpTagsInputInput,
    KpTagsInputItem,
    KpTagsInputItemInput,
    KpTagsInputItemRemove,
    KpTagsInputItemText,
    KpTagsInputItems,
    KpTagsInputList,
    KpFileUpload,
    KpFileUploadClear,
    KpFileUploadDropzone,
    KpFileUploadItem,
    KpFileUploadItemName,
    KpFileUploadItemRemove,
    KpFileUploadItemSize,
    KpFileUploadItems,
    KpFileUploadList,
    KpFileUploadTrigger,
    KpTimeField,
    KpTimeFieldInput,
    KpTimeFieldSegment,
    KpTimeFieldSegments,
    KpDatePicker,
    KpDatePickerCalendar,
    KpDatePickerClear,
    KpDatePickerField,
    KpDatePickerPreset,
    KpSelectGroup,
    KpSelectGroupLabel,
    KpSelectSeparator,
    KpNumberField,
    KpNumberFieldDecrement,
    KpNumberFieldGroup,
    KpNumberFieldIncrement,
    KpNumberFieldInput,
    KpNumberFieldScrubArea,
    KpNumberFieldScrubAreaCursor,
    KpSelectList,
    KpSelectScrollDownArrow,
    KpSelectScrollUpArrow,
    KpDateField,
    KpDateFieldInput,
    KpDateFieldSegment,
    KpDateFieldSegments,
    KpCalendar,
    KpCalendarCell,
    KpCalendarDay,
    KpCalendarGrid,
    KpCalendarHeadCell,
    KpCalendarHeading,
    KpCalendarInput,
    KpCalendarMonths,
    KpCalendarNext,
    KpCalendarPrevious,
    KpCalendarWeekdays,
    KpCalendarWeeks,
    KpMonthPicker,
    KpMonthPickerCell,
    KpMonthPickerGrid,
    KpMonthPickerHeading,
    KpMonthPickerInput,
    KpMonthPickerMonth,
    KpMonthPickerNext,
    KpMonthPickerPrevious,
    KpMonthPickerRows,
    KpYearPicker,
    KpYearPickerCell,
    KpYearPickerGrid,
    KpYearPickerHeading,
    KpYearPickerInput,
    KpYearPickerNext,
    KpYearPickerPrevious,
    KpYearPickerRows,
    KpYearPickerYear,
    KpMessageScroller,
    KpMessageScrollerButton,
    KpMessageScrollerContent,
    KpMessageScrollerItem,
    KpMessageScrollerViewport,
    KpQrCode,
    KpQrCodeFrame,
    KpQrCodePattern,
    KpAutosizeTextarea,
    KpCarousel,
    KpCarouselIndicator,
    KpCarouselItem,
    KpCarouselNext,
    KpCarouselPrevious,
    KpCarouselViewport,
    KpToastAction,
    KpToastClose,
    KpToastDescription,
    KpToastList,
    KpToastRoot,
    KpToastContent,
    KpToastTitle,
    KpToastViewport,
    KpOtpCaret,
    KpOtpGroup,
    KpOtpInput,
    KpOtpSeparator,
    KpOtpSlot,
    KpResizableGroup,
    KpResizableHandle,
    KpResizablePanel,
    KpPopover,
    KpPopoverArrow,
    KpPopoverBackdrop,
    KpPopoverClose,
    KpPopoverDescription,
    KpPopoverPopup,
    KpPopoverPortal,
    KpPopoverPositioner,
    KpPopoverTitle,
    KpPopoverTrigger,
    KpProgress,
    KpProgressIndicator,
    KpProgressLabel,
    KpProgressTrack,
    KpProgressValue,
    KpRadioGroup,
    KpRadioGroupIndicator,
    KpRadioGroupItem,
    KpSegmentedControl,
    KpSegmentedControlIndicator,
    KpSegmentedControlItem,
    KpSelect,
    KpSelectBackdrop,
    KpSelectInput,
    KpSelectItem,
    KpSelectItemIndicator,
    KpSelectItemText,
    KpSelectPopup,
    KpSelectPortal,
    KpSelectPositioner,
    KpSelectTrigger,
    KpSelectValue,
    KpField,
    KpFieldControl,
    KpFieldDescription,
    KpFieldError,
    KpFieldLabel,
    KpFieldValidity,
    KpFieldset,
    KpFieldsetLegend,
    KpForm,
    KpDirection,
    KpSeparator,
    KpSlider,
    KpSliderControl,
    KpSliderIndicator,
    KpSliderThumb,
    KpSliderTrack,
    KpSliderValue,
    KpSwitch,
    KpSwitchThumb,
    KpTabs,
    KpTabsIndicator,
    KpTabsList,
    KpTabsPanel,
    KpTabsTab,
    KpScrollArea,
    KpScrollAreaContent,
    KpScrollAreaCorner,
    KpScrollAreaScrollbar,
    KpScrollAreaThumb,
    KpScrollAreaViewport,
    KpToggle,
    KpToggleGroup,
    KpToolbar,
    KpToolbarButton,
    KpToolbarGroup,
    KpToolbarInput,
    KpToolbarLink,
    KpToolbarSeparator,
    KpTooltip,
    KpTooltipArrow,
    KpTooltipPopup,
    KpTooltipPortal,
    KpTooltipPositioner,
    KpTooltipTrigger,
    KpSortableList,
    KpSortableListHandle,
    KpSortableListItem,
    KpSortableListList,
    KpSortableListStatus,
  ],
  template: `
    <main>
      <section data-fixture="collapsible">
        <div kpCollapsible [kpId]="'c1'">
          <button kpCollapsibleTrigger data-testid="c1-trigger">Details</button>
          <div *kpCollapsiblePanel class="panel" data-testid="c1-panel">
            <p>Panel content</p>
            <div kpCollapsible [kpId]="'c2'">
              <button kpCollapsibleTrigger data-testid="c2-trigger">Nested</button>
              <div *kpCollapsiblePanel class="panel" data-testid="c2-panel">
                <p>Nested content</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section data-fixture="collapsible-controlled">
        <button data-testid="c3-outside" (click)="controlled.set(!controlled())">
          Toggle from outside
        </button>
        <div kpCollapsible [kpId]="'c3'" [(open)]="controlled">
          <button kpCollapsibleTrigger data-testid="c3-trigger">Controlled</button>
          <div *kpCollapsiblePanel="{ keepMounted: true }" class="panel" data-testid="c3-panel">
            <p>Kept in the page</p>
          </div>
        </div>
        <div kpCollapsible [kpId]="'c4'" [defaultOpen]="true" [disabled]="true">
          <button kpCollapsibleTrigger data-testid="c4-trigger">Disabled, open</button>
          <div *kpCollapsiblePanel class="panel" data-testid="c4-panel">
            <p>Open from the start</p>
          </div>
        </div>
      </section>

      <section data-fixture="composition">
        <label>
          <input
            type="checkbox"
            data-testid="k1-lock"
            [checked]="locked()"
            (change)="locked.set($any($event.target).checked)"
          />
          Lock
        </label>
        <div kpCollapsible [kpId]="'k1'">
          <button
            kpCollapsibleTrigger
            class="mine"
            type="submit"
            aria-expanded="true"
            data-testid="k1-trigger"
            (click)="press($event)"
          >
            Composed {{ presses() }}
          </button>
          <div
            *kpCollapsiblePanel
            class="panel"
            data-testid="k1-panel"
            [style.color]="presses() % 2 ? 'red' : 'blue'"
          >
            <p>Composed content</p>
          </div>
        </div>
        <div kpCollapsible [kpId]="'k2'" [(open)]="layered">
          <button
            kpCollapsibleTrigger
            class="handed asked"
            title="asked"
            lang="en"
            data-testid="k2-trigger"
            (click)="pressLayered($event)"
          >
            Layered {{ handed() }}/{{ asked() }}
          </button>
          <button kpCollapsibleTrigger data-testid="k2-state">
            {{ layered() ? "Open" : "Closed" }}
          </button>
          <div *kpCollapsiblePanel class="panel" data-testid="k2-panel">
            <p>Layered content</p>
          </div>
        </div>
        <div class="item">
          <a class="tag asked" title="handed" href="#k2" data-testid="k3-tag">Tag</a>
          <span class="tag" data-testid="k3-plain">Plain</span>
        </div>
        <div class="item">
          <button
            kuiMark
            #mark="kuiMark"
            class="mine"
            data-testid="k4-mark"
            (click)="marks.set(marks() + 1)"
          >
            {{ mark.active() ? "On" : "Off" }} {{ marks() }}
          </button>
        </div>
      </section>

      <section data-fixture="own-attributes">
        <div kpCollapsible [kpId]="'k5'">
          <!-- The element's own attributes, one bound: those the part has a value for are the part's. -->
          <button
            kpCollapsibleTrigger
            aria-controls="k5-note"
            [attr.aria-expanded]="'true'"
            data-testid="k5-trigger"
          >
            Own trigger
          </button>
          <span id="k5-note">Note</span>
          <div *kpCollapsiblePanel class="panel" data-testid="k5-panel">
            <p>Own content</p>
          </div>
        </div>
        <div kpCalendar [kpId]="'k6'" [locale]="'en-US'" [defaultMonth]="'2026-04-01'" class="item">
          <div kpCalendarHeading data-testid="k6-heading">A caption of its own</div>
          <button kpCalendarNext aria-label="Next month" data-testid="k6-next">Next</button>
          <table kpCalendarGrid data-testid="k6-grid"></table>
        </div>
      </section>

      <section data-fixture="handles">
        <!-- Each part's element reached by the page's own handle (a directive beside the
             part's), on the part's element, twice on one element, on a panel and a popup drawn
             only while open, the popup in a portal. -->
        <div kpCollapsible [kpId]="'rh1'" data-testid="rh1-root" [kuiReach]="'root again'">
          <button kpCollapsibleTrigger data-testid="rh1-trigger" [kuiReach]="'trigger'">
            Reach
          </button>
          <div *kpCollapsiblePanel class="panel" data-testid="rh1-panel" [kuiReach]="'panel'">
            <p>Reached</p>
          </div>
        </div>
        <ng-container kpPopover [kpId]="'rh2'">
          <button kpPopoverTrigger data-testid="rh2-trigger" [kuiReach]="'wrapped'">
            Open reached
          </button>
          <ng-template kpPopoverPortal>
            <div kpPopoverPositioner>
              <div kpPopoverPopup class="popup" data-testid="rh2-popup" [kuiReach]="'popup'">
                <button kpPopoverClose data-testid="rh2-close">Close</button>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <!-- Written once asked: a server hands no element to a handle, and the page it sends is
             compared with the one drawn. -->
        <button type="button" data-testid="rh1-show" (click)="showHandles.set(true)">
          Show handles
        </button>
        <output data-testid="rh1-reached">{{ showHandles() ? reached.holding() : "" }}</output>
      </section>

      <section data-fixture="design">
        <ng-container kuiDialog [kpId]="'ds1'">
          <button kuiDialogTrigger data-testid="ds1-trigger">Wrapped dialog</button>
          <div kuiDialogContent [popupTestid]="'ds1-popup'">
            <h2 kuiDialogTitle data-testid="ds1-title">Wrapped title</h2>
            <button kuiDialogClose data-testid="ds1-close">Close</button>
          </div>
        </ng-container>
        <label class="item">
          <input
            type="checkbox"
            data-testid="ds2-off"
            [checked]="tipOff()"
            (change)="tipOff.set($any($event.target).checked)"
          />
          Off
        </label>
        <ng-container kuiTooltip [kpId]="'ds2'" [off]="tipOff()">
          <button kpTooltipTrigger data-testid="ds2-trigger">Quick</button>
          <ng-template kpTooltipPortal>
            <div kuiTooltipPositioner>
              <div kpTooltipPopup class="tip" data-testid="ds2-popup">At once</div>
            </div>
          </ng-template>
        </ng-container>
        <div class="item">
          <div kuiCode [kpId]="'ds3a'" [length]="2">
            <input kpOtpInput aria-label="Text code" data-testid="ds3a-input" />
          </div>
          <div kuiCode [kpId]="'ds3b'" [length]="2" [mode]="'numeric'">
            <input kpOtpInput aria-label="Number code" data-testid="ds3b-input" />
          </div>
        </div>
        <div class="item">
          <div kuiPin [kpId]="'ds3c'" [length]="2" [digits]="true" [code]="'42'">
            <input kpOtpInput aria-label="Given code" data-testid="ds3c-input" />
          </div>
          <div kuiPin [kpId]="'ds3d'" [length]="2">
            <input kpOtpInput aria-label="Own code" data-testid="ds3d-input" />
          </div>
        </div>
      </section>

      <section data-fixture="controls">
        <form data-testid="f1-form">
          <label data-testid="x1-label">
            <span kpCheckbox [kpId]="'x1'" [name]="'terms'" class="box" data-testid="x1">
              <span *kpCheckboxIndicator class="mark">✓</span>
            </span>
            Accept
          </label>
          <span
            kpCheckbox
            [kpId]="'x2'"
            [defaultChecked]="true"
            [disabled]="true"
            class="box"
            data-testid="x2"
          >
            <span *kpCheckboxIndicator class="mark">✓</span>
          </span>
          <span kpCheckbox [kpId]="'x3'" [indeterminate]="true" class="box" data-testid="x3">
            <span *kpCheckboxIndicator class="mark">–</span>
          </span>
          <span
            kpSwitch
            [kpId]="'w1'"
            [name]="'alerts'"
            [(checked)]="alerts"
            class="switch"
            data-testid="w1"
          >
            <span kpSwitchThumb class="thumb"></span>
          </span>
          <label for="w1" data-testid="w1-label">Alerts</label>
          <div kpRadioGroup [kpId]="'r1'" [name]="'plan'" [defaultValue]="'pro'" data-testid="r1">
            @for (each of plans; track each) {
              <label>
                <span
                  kpRadioGroupItem
                  [value]="each"
                  [disabled]="each === 'team'"
                  class="radio"
                  [attr.data-testid]="'r1-' + each"
                  [kpId]="'r1-' + each + '-radio'"
                >
                  <span *kpRadioGroupIndicator class="dot"></span>
                </span>
                {{ each }}
              </label>
            }
          </div>
          <label for="r1-free-radio" data-testid="r1-label">Free plan</label>
          <button type="reset" data-testid="f1-reset">Reset</button>
        </form>
        <output data-testid="w1-output">{{ alerts() ? "on" : "off" }}</output>
      </section>

      <section data-fixture="tabs">
        <div kpTabs [kpId]="'t1'" [defaultValue]="'account'" data-testid="t1">
          <div kpTabsList class="tabs" data-testid="t1-list">
            <button kpTabsTab [value]="'account'" data-testid="t1-account">Account</button>
            <button kpTabsTab [value]="'password'" data-testid="t1-password">Password</button>
            <button kpTabsTab [value]="'billing'" [disabled]="true" data-testid="t1-billing">
              Billing
            </button>
            <button kpTabsTab [value]="'team'" data-testid="t1-team">Team</button>
            <span kpTabsIndicator class="tab-mark" data-testid="t1-mark"></span>
          </div>
          <div *kpTabsPanel="'account'" data-testid="t1-panel-account">
            <p>Account settings</p>
            <div kpTabs [kpId]="'t2'" [defaultValue]="'one'" data-testid="t2">
              <div kpTabsList class="tabs" data-testid="t2-list">
                <button kpTabsTab [value]="'one'" data-testid="t2-one">One</button>
                <button kpTabsTab [value]="'two'" data-testid="t2-two">Two</button>
              </div>
              <div *kpTabsPanel="'one'" data-testid="t2-panel-one">First</div>
              <div *kpTabsPanel="'two'" data-testid="t2-panel-two">Second</div>
            </div>
          </div>
          <div *kpTabsPanel="'password'" data-testid="t1-panel-password">
            <p>Password settings</p>
          </div>
          <div *kpTabsPanel="'billing'" data-testid="t1-panel-billing">
            <p>Billing settings</p>
          </div>
          <div *kpTabsPanel="'team'" data-testid="t1-panel-team">
            <p>Team settings</p>
          </div>
        </div>
      </section>

      <section data-fixture="accordion">
        <div kpAccordion [kpId]="'a1'" data-testid="a1">
          @for (each of sections; track each) {
            <div
              kpAccordionItem
              [value]="each"
              [disabled]="each === 'three'"
              [attr.data-testid]="'a1-' + each"
            >
              <h3 kpAccordionHeader>
                <button kpAccordionTrigger [attr.data-testid]="'a1-' + each + '-trigger'">
                  Section {{ each }}
                </button>
              </h3>
              <div *kpAccordionPanel class="fold" [attr.data-testid]="'a1-' + each + '-panel'">
                <p>Content {{ each }}</p>
              </div>
            </div>
          }
        </div>
        <div kpAccordion [kpId]="'a2'" [multiple]="true" [defaultValue]="['x']" data-testid="a2">
          @for (each of ["x", "y"]; track each) {
            <div kpAccordionItem [value]="each" [attr.data-testid]="'a2-' + each">
              <h3 kpAccordionHeader>
                <button kpAccordionTrigger [attr.data-testid]="'a2-' + each + '-trigger'">
                  Part {{ each }}
                </button>
              </h3>
              <div *kpAccordionPanel class="fold" [attr.data-testid]="'a2-' + each + '-panel'">
                <p>Content {{ each }}</p>
              </div>
            </div>
          }
        </div>
      </section>

      <section data-fixture="hover">
        <button data-testid="h0">Before</button>
        <ng-container kpTooltip [kpId]="'h1'" [delay]="100">
          <button kpTooltipTrigger data-testid="h1-trigger">Save</button>
          <ng-template kpTooltipPortal>
            <div kpTooltipPositioner [sideOffset]="8" data-testid="h1-positioner">
              <div kpTooltipPopup class="tip" data-testid="h1-popup">
                Save the file
                <div kpTooltipArrow class="arrow" data-testid="h1-arrow"></div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpTooltip [kpId]="'h2'" [delay]="100">
          <button kpTooltipTrigger data-testid="h2-trigger">Open</button>
          <ng-template kpTooltipPortal>
            <div kpTooltipPositioner [sideOffset]="8" data-testid="h2-positioner">
              <div kpTooltipPopup class="tip" data-testid="h2-popup">Open a file</div>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpTooltip [kpId]="'h4'" [delay]="100">
          <a kpTooltipTrigger href="#guide" data-testid="h4-trigger">Guide</a>
          <ng-template kpTooltipPortal>
            <div kpTooltipPositioner [sideOffset]="8">
              <div kpTooltipPopup class="tip">Read the guide</div>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpHoverCard [kpId]="'v1'" [delay]="100" [closeDelay]="100">
          <a kpHoverCardTrigger href="#profile" data-testid="v1-trigger">&#64;kirana</a>
          <ng-template kpHoverCardPortal>
            <div
              kpHoverCardPositioner
              [side]="'bottom'"
              [sideOffset]="8"
              data-testid="v1-positioner"
            >
              <div kpHoverCardPopup class="tip" data-testid="v1-popup">
                <p>Styles, compiled.</p>
                <a href="#follow" data-testid="v1-link">Follow</a>
              </div>
            </div>
          </ng-template>
        </ng-container>
        @if (tipKept()) {
          <ng-container kpTooltip [kpId]="'h3'" [delay]="100" [closeDelay]="2000">
            <button kpTooltipTrigger data-testid="h3-trigger">Share</button>
            <ng-template kpTooltipPortal>
              <div kpTooltipPositioner [sideOffset]="8" data-testid="h3-positioner">
                <div kpTooltipPopup class="tip" data-testid="h3-popup">Share the file</div>
              </div>
            </ng-template>
          </ng-container>
        }
        <button data-testid="h3-remove" (click)="tipKept.set(false)">Remove</button>
      </section>

      <section data-fixture="hover-handles">
        <div>
          <button type="button" data-testid="tt9-move" (click)="moveTooltip()">
            Show the tooltip
          </button>
          <output data-testid="tt9-state">{{ tooltipTold() }}</output>
          <button type="button" data-testid="hc9-move" (click)="moveHoverCard()">
            Show the card
          </button>
          <output data-testid="hc9-state">{{ hoverCardTold() }}</output>
        </div>
        <div>
          <ng-container kpTooltip [kpId]="'tt9'" [actionsRef]="tooltipHandle">
            <button kpTooltipTrigger data-testid="tt9-trigger">Copy</button>
            <ng-template kpTooltipPortal>
              <div kpTooltipPositioner [sideOffset]="8" data-testid="tt9-positioner">
                <div kpTooltipPopup class="tip" data-testid="tt9-popup">Copied</div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div>
          <ng-container kpHoverCard [kpId]="'hc9'" [actionsRef]="hoverCardHandle">
            <a kpHoverCardTrigger href="#kirana" data-testid="hc9-trigger">Kirana</a>
            <ng-template kpHoverCardPortal>
              <div
                kpHoverCardPositioner
                [side]="'bottom'"
                [sideOffset]="8"
                data-testid="hc9-positioner"
              >
                <div kpHoverCardPopup class="tip" data-testid="hc9-popup">Styles, compiled.</div>
              </div>
            </ng-template>
          </ng-container>
        </div>
      </section>

      <section data-fixture="simple">
        <button kpButton data-testid="b1" (click)="count.set(count() + 1)">
          Count {{ count() }}
        </button>
        <button kpButton [disabled]="true" [focusableWhenDisabled]="true" data-testid="b2">
          Disabled, in the tab order
        </button>
        <span kpButton [nativeButton]="false" data-testid="b3" (click)="count.set(count() + 1)">
          Not a button element
        </span>
        <a
          kpButton
          [nativeButton]="false"
          href="#bl1-docs"
          data-testid="bl1"
          (click)="count.set(count() + 1)"
        >
          Docs
        </a>
        <form data-testid="b4-form" (submit)="$event.preventDefault(); submits.set(submits() + 1)">
          <button kpButton type="submit" data-testid="b4">Sent {{ submits() }}</button>
        </form>
        <button kpToggle aria-label="Bold" data-testid="g1">B</button>
        <div kpSeparator data-testid="sp1"></div>
        <div kpSeparator [orientation]="'vertical'" data-testid="sp2"></div>
        <button data-testid="pr1-more" (click)="done.set(100)">Finish</button>
        <div kpProgress [kpId]="'pr1'" [value]="done()" data-testid="pr1">
          <span kpProgressLabel>Upload</span>
          <div kpProgressTrack class="track">
            <div kpProgressIndicator class="fill" data-testid="pr1-fill"></div>
          </div>
          <span kpProgressValue data-testid="pr1-value"></span>
        </div>
        <div kpProgress [kpId]="'pr2'" [value]="null" data-testid="pr2">
          <div kpProgressTrack class="track">
            <div kpProgressIndicator class="fill" data-testid="pr2-fill"></div>
          </div>
        </div>
        <div kpMeter [kpId]="'m1'" [value]="30" [max]="60" data-testid="m1">
          <span kpMeterLabel>Disk</span>
          <div kpMeterTrack class="track">
            <div kpMeterIndicator class="fill" data-testid="m1-fill"></div>
          </div>
          <span kpMeterValue data-testid="m1-value"></span>
        </div>
        <button data-testid="av-load" (click)="pictures.set(true)">Load pictures</button>
        <span kpAvatar class="avatar" data-testid="av1" (loadingStatusChanged)="heard.set($event)">
          <img
            *kpAvatarImage="pictures() ? pixel : undefined"
            alt="Kirana"
            data-testid="av1-image"
          />
          <span *kpAvatarFallback data-testid="av1-fallback">K</span>
        </span>
        <span data-testid="av1-status">{{ heard() }}</span>
        <span kpAvatar class="avatar" data-testid="av2">
          <img
            *kpAvatarImage="pictures() ? broken : undefined"
            alt="Nobody"
            data-testid="av2-image"
          />
          <span *kpAvatarFallback data-testid="av2-fallback">N</span>
        </span>
        <span kpAvatar class="avatar" data-testid="av3">
          <img
            kpAvatarImage
            [attr.src]="pictures() ? pixel : null"
            alt="Kept"
            data-testid="av3-image"
          />
          <span *kpAvatarFallback="{ delay: 60000 }" data-testid="av3-fallback">L</span>
        </span>
        <ng-container kpAlertDialog [kpId]="'ad1'">
          <button kpDialogTrigger data-testid="ad1-trigger">Delete</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="ad1-backdrop"></div>
            <div kpDialogPopup class="dialog" data-testid="ad1-popup">
              <h2 kpDialogTitle>Delete the file?</h2>
              <p kpDialogDescription>This cannot be undone.</p>
              <button kpDialogClose data-testid="ad1-cancel">Cancel</button>
            </div>
          </ng-template>
        </ng-container>
      </section>

      <section data-fixture="dialog">
        <ng-container kpDialog [kpId]="'d1'">
          <button kpDialogTrigger data-testid="d1-trigger">Open dialog</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="d1-backdrop"></div>
            <div kpDialogPopup class="dialog" data-testid="d1-popup">
              <h2 kpDialogTitle>Edit profile</h2>
              <p kpDialogDescription>Change your name.</p>
              <input data-testid="d1-input" aria-label="Name" />
              <ng-container kpDialog [kpId]="'d2'">
                <button kpDialogTrigger data-testid="d2-trigger">Open nested</button>
                <ng-template kpDialogPortal>
                  <div kpDialogBackdrop class="backdrop" data-testid="d2-backdrop"></div>
                  <div kpDialogPopup class="dialog" data-testid="d2-popup">
                    <h2 kpDialogTitle>Are you sure?</h2>
                    <button kpDialogClose data-testid="d2-close">Back</button>
                  </div>
                </ng-template>
              </ng-container>
              <button kpDialogClose data-testid="d1-close">Close</button>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpDialog [kpId]="'d3'">
          <button kpDialogTrigger data-testid="d3-trigger">Open long dialog</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="d3-backdrop"></div>
            <div kpDialogViewport class="viewport" data-testid="d3-viewport">
              <div kpDialogPopup class="dialog long" data-testid="d3-popup">
                <h2 kpDialogTitle>Terms</h2>
                <p kpDialogDescription>Longer than the page: its viewport scrolls.</p>
                <button kpDialogClose data-testid="d3-close">Close</button>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>

      <section data-fixture="popover">
        <ng-container kpPopover [kpId]="'p1'">
          <button kpPopoverTrigger data-testid="p1-trigger">Open popover</button>
          <ng-template kpPopoverPortal>
            <div kpPopoverPositioner [sideOffset]="8" [align]="'start'" data-testid="p1-positioner">
              <div kpPopoverPopup class="popup" data-testid="p1-popup">
                <h2 kpPopoverTitle>Notifications</h2>
                <p kpPopoverDescription>You are all caught up.</p>
                <button kpPopoverClose data-testid="p1-close">Close</button>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>

      <section data-fixture="popover-handle">
        <div>
          <button type="button" data-testid="p9-move" (click)="movePopover()">
            Open from outside
          </button>
          <output data-testid="p9-state">{{ popoverTold() }}</output>
        </div>
        <ng-container kpPopover [kpId]="'p9'" [actionsRef]="popoverHandle">
          <button kpPopoverTrigger data-testid="p9-trigger">Details</button>
          <ng-template kpPopoverPortal>
            <div kpPopoverPositioner [sideOffset]="8" data-testid="p9-positioner">
              <div kpPopoverPopup class="popup" aria-label="Details" data-testid="p9-popup">
                <button kpPopoverClose data-testid="p9-close">Close</button>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>

      <section data-fixture="select">
        <form data-testid="s1-form">
          <ng-container kpSelect [kpId]="'s1'" [name]="'fruit'" [(value)]="fruit">
            <button kpSelectTrigger data-testid="s1-trigger">
              <span kpSelectValue [placeholder]="'Pick a fruit'" data-testid="s1-value"></span>
            </button>
            <ng-template kpSelectPortal>
              <div kpSelectPositioner [sideOffset]="4" data-testid="s1-positioner">
                <div kpSelectPopup class="popup" data-testid="s1-popup">
                  @for (each of fruits; track each) {
                    <div
                      kpSelectItem
                      [value]="each"
                      [disabled]="each === 'Blueberry'"
                      class="item"
                      [attr.data-testid]="'s1-' + each"
                    >
                      <span kpSelectItemText>{{ each }}</span>
                      <span *kpSelectItemIndicator>✓</span>
                    </div>
                  }
                </div>
              </div>
            </ng-template>
            <!-- Written by hand, as a page from before the trigger drew it: drawn once. -->
            <input kpSelectInput />
          </ng-container>
        </form>
        <output data-testid="s1-output">{{ fruit() ?? "none" }}</output>
        <div class="bar">
          <ng-container kpSelect [kpId]="'ss1'" [presentation]="'sheet'" [defaultValue]="'Banana'">
            <button kpSelectTrigger data-testid="ss1-trigger">
              <span kpSelectValue [placeholder]="'Pick a fruit'"></span>
            </button>
            <ng-template kpSelectPortal>
              <div kpSelectBackdrop class="backdrop" data-testid="ss1-backdrop"></div>
              <div kpSelectPositioner class="sheet" data-testid="ss1-positioner">
                <div kpSelectPopup class="popup" data-testid="ss1-popup">
                  @for (each of fruits; track each) {
                    <div
                      kpSelectItem
                      [value]="each"
                      class="item"
                      [attr.data-testid]="'ss1-' + each"
                    >
                      <span kpSelectItemText>{{ each }}</span>
                    </div>
                  }
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
      </section>
      <section data-fixture="select-multiple">
        <form class="bar" data-testid="sm1-form">
          <ng-container
            kpSelect
            [kpId]="'sm1'"
            [name]="'basket'"
            [multiple]="true"
            [(values)]="basket"
          >
            <button kpSelectTrigger data-testid="sm1-trigger">
              <span kpSelectValue [placeholder]="'Pick fruits'" data-testid="sm1-value"></span>
            </button>
            <ng-template kpSelectPortal>
              <div kpSelectPositioner [sideOffset]="4" data-testid="sm1-positioner">
                <div kpSelectPopup class="popup" data-testid="sm1-popup">
                  @for (each of fruits; track each) {
                    <div
                      kpSelectItem
                      [value]="each"
                      [disabled]="each === 'Blueberry'"
                      class="item"
                      [attr.data-testid]="'sm1-' + each"
                    >
                      <span kpSelectItemText>{{ each }}</span>
                      <span *kpSelectItemIndicator>✓</span>
                    </div>
                  }
                </div>
              </div>
            </ng-template>
          </ng-container>
          <button type="reset" data-testid="sm1-reset">Reset</button>
        </form>
        <output data-testid="sm1-output">{{ basket().join(",") || "none" }}</output>
        <ng-container kpSelect [kpId]="'sm2'" [items]="sizes" [defaultValue]="'m'">
          <button kpSelectTrigger data-testid="sm2-trigger">
            <span *kpSelectValue="let shown" data-testid="sm2-value"
              >{{ shown.label }} ({{ shown.value }})</span
            >
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4" data-testid="sm2-positioner">
              <div kpSelectPopup class="popup" data-testid="sm2-popup">
                @for (each of sizeKeys; track each) {
                  <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'sm2-' + each">
                    <span kpSelectItemText>{{ sizes[each] }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
        <ng-container
          kpSelect
          [kpId]="'sm3'"
          [items]="sizes"
          [multiple]="true"
          [defaultValue]="['l', 's']"
        >
          <button kpSelectTrigger data-testid="sm3-trigger">
            <span *kpSelectValue="let shown" class="bar" data-testid="sm3-value">
              @for (label of shown.labels; track label) {
                <b>{{ label }}</b>
              }
            </span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4" data-testid="sm3-positioner">
              <div kpSelectPopup class="popup" data-testid="sm3-popup">
                @for (each of sizeKeys; track each) {
                  <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'sm3-' + each">
                    <span kpSelectItemText>{{ sizes[each] }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
        <form class="bar" data-testid="sm4-form">
          <ng-container
            kpSelect
            [kpId]="'sm4'"
            [name]="'city'"
            [defaultValue]="cities[2]"
            [itemToStringLabel]="cityName"
            [itemToStringValue]="cityCode"
          >
            <button kpSelectTrigger data-testid="sm4-trigger">
              <span kpSelectValue data-testid="sm4-value"></span>
            </button>
            <ng-template kpSelectPortal>
              <div kpSelectPositioner [sideOffset]="4" data-testid="sm4-positioner">
                <div kpSelectPopup class="popup" data-testid="sm4-popup">
                  @for (each of cities; track each.code) {
                    <div
                      kpSelectItem
                      [value]="each"
                      class="item"
                      [attr.data-testid]="'sm4-' + each.code"
                    >
                      <span kpSelectItemText>{{ each.name }}</span>
                    </div>
                  }
                </div>
              </div>
            </ng-template>
          </ng-container>
        </form>
      </section>
      <section data-fixture="control">
        <button type="button" data-testid="hc-follow" (click)="follow()">Follow</button>
        <button type="button" data-testid="hd5-open" (click)="dialogHandle.current?.open()">
          Open from outside
        </button>
        <button type="button" data-testid="hs5-open" (click)="selectHandle.current?.open()">
          Pick from outside
        </button>
        <output data-testid="hd5-state">{{ dialogFollowed() }}</output>
        <output data-testid="hs5-state">{{ selectFollowed() }}</output>
        <ng-container kpDialog [kpId]="'hd5'" [actionsRef]="dialogHandle">
          <button kpDialogTrigger data-testid="hd5-trigger">Open dialog</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="hd5-backdrop"></div>
            <div kpDialogPopup class="dialog" data-testid="hd5-popup">
              <h2 kpDialogTitle>Followed</h2>
              <button kpDialogClose data-testid="hd5-close">Close</button>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpSelect [kpId]="'hs5'" [defaultValue]="'Apple'" [actionsRef]="selectHandle">
          <button kpSelectTrigger data-testid="hs5-trigger">
            <span kpSelectValue [placeholder]="'Pick a fruit'"></span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4" data-testid="hs5-positioner">
              <div kpSelectPopup class="popup" data-testid="hs5-popup">
                @for (each of ["Apple", "Pear"]; track each) {
                  <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'hs5-' + each">
                    <span kpSelectItemText>{{ each }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="menu">
        <ng-container kpMenu [kpId]="'mn1'">
          <button kpMenuTrigger data-testid="mn1-trigger">File</button>
          <ng-template kpMenuPortal>
            <div kpMenuPositioner [sideOffset]="4" data-testid="mn1-positioner">
              <div kpMenuPopup class="popup" data-testid="mn1-popup">
                <div kpMenuGroupLabel data-testid="mn1-lone">Document</div>
                <div kpMenuItem class="item" data-testid="mn1-new" (click)="action.set('new')">
                  <span>New</span><kbd aria-hidden="true">⌘N</kbd>
                </div>
                <div kpMenuItem class="item" [disabled]="true" data-testid="mn1-open">Open</div>
                <div kpMenuItem class="item" data-testid="mn1-print" (click)="action.set('print')">
                  Print
                </div>
                <div kpMenuSeparator data-testid="mn1-separator"></div>
                <div kpMenuCheckboxItem class="item" [defaultChecked]="true" data-testid="mn1-wrap">
                  <span *kpMenuCheckboxItemIndicator>✓</span>
                  <span>Word wrap</span>
                </div>
                <div kpMenuGroup [kpId]="'mn1-g'" data-testid="mn1-group">
                  <div kpMenuGroupLabel data-testid="mn1-label">View</div>
                  <div kpMenuRadioGroup [(value)]="view" data-testid="mn1-views">
                    <div kpMenuRadioItem [value]="'list'" class="item" data-testid="mn1-list">
                      <span *kpMenuRadioItemIndicator>•</span>
                      <span>List</span>
                    </div>
                    <div kpMenuRadioItem [value]="'grid'" class="item" data-testid="mn1-grid">
                      <span *kpMenuRadioItemIndicator>•</span>
                      <span>Grid</span>
                    </div>
                  </div>
                </div>
                <ng-container kpMenuSubmenuRoot [kpId]="'mn1s'">
                  <div kpMenuSubmenuTrigger class="item" data-testid="mn1-share">Share</div>
                  <ng-template kpMenuPortal>
                    <div kpMenuPositioner data-testid="mn1s-positioner">
                      <div kpMenuPopup class="popup" data-testid="mn1s-popup">
                        <div
                          kpMenuItem
                          class="item"
                          data-testid="mn1s-mail"
                          (click)="action.set('mail')"
                        >
                          Mail
                        </div>
                        <div
                          kpMenuItem
                          class="item"
                          data-testid="mn1s-link"
                          (click)="action.set('link')"
                        >
                          Link
                        </div>
                      </div>
                    </div>
                  </ng-template>
                </ng-container>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="mn1-output">{{ action() }} {{ view() }}</output>
      </section>
      <section data-fixture="context-menu">
        <ng-container kpContextMenu [kpId]="'cm1'">
          <div kpContextMenuTrigger class="area" data-testid="cm1-area">Press here</div>
          <ng-template kpMenuPortal>
            <div kpMenuPositioner [alignOffset]="4" data-testid="cm1-positioner">
              <div kpMenuPopup class="popup" aria-label="Actions" data-testid="cm1-popup">
                <div
                  kpMenuItem
                  class="item"
                  data-testid="cm1-copy"
                  (click)="picked.set('cm1-copy')"
                >
                  Copy
                </div>
                <div
                  kpMenuItem
                  class="item"
                  data-testid="cm1-paste"
                  (click)="picked.set('cm1-paste')"
                >
                  Paste
                </div>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>

      <section data-fixture="menu-handle">
        <div>
          <button type="button" data-testid="m9-move" (click)="moveMenu()">Open the menu</button>
          <output data-testid="m9-state">{{ menuTold() }}</output>
          <button type="button" data-testid="cm9-move" (click)="moveContextMenu()">
            Open the area's
          </button>
          <output data-testid="cm9-state">{{ contextMenuTold() }}</output>
        </div>
        <ng-container kpMenu [kpId]="'m9'" [actionsRef]="menuHandle">
          <button kpMenuTrigger data-testid="m9-trigger">Actions</button>
          <ng-template kpMenuPortal>
            <div kpMenuPositioner data-testid="m9-positioner">
              <div kpMenuPopup class="popup" aria-label="Actions" data-testid="m9-popup">
                <div kpMenuItem class="item" data-testid="m9-copy">Copy</div>
                <div kpMenuItem class="item" data-testid="m9-paste">Paste</div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <!-- A design system's context menu: the kind is given to the menu it hosts. -->
        <ng-container kuiContextMenu [kpId]="'cm9'" [actionsRef]="contextMenuHandle">
          <div kpContextMenuTrigger class="area" data-testid="cm9-area">Press here</div>
          <ng-template kpMenuPortal>
            <div kpMenuPositioner data-testid="cm9-positioner">
              <div kpMenuPopup class="popup" aria-label="Actions" data-testid="cm9-popup">
                <div kpMenuItem class="item" data-testid="cm9-copy">Copy</div>
                <div kpMenuItem class="item" data-testid="cm9-paste">Paste</div>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="menubar">
        <div kpMenubar [kpId]="'mb1'" class="bar" data-testid="mb1">
          <ng-container kpMenu [kpId]="'mb1f'">
            <button kpMenuTrigger data-testid="mb1-file">File</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="mb1f-positioner">
                <div kpMenuPopup class="popup" data-testid="mb1f-popup">
                  <div
                    kpMenuItem
                    class="item"
                    data-testid="mb1f-new"
                    (click)="picked.set('mb1f-new')"
                  >
                    New
                  </div>
                  <div
                    kpMenuItem
                    class="item"
                    data-testid="mb1f-save"
                    (click)="picked.set('mb1f-save')"
                  >
                    Save
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpMenu [kpId]="'mb1e'">
            <button kpMenuTrigger data-testid="mb1-edit">Edit</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="mb1e-positioner">
                <div kpMenuPopup class="popup" data-testid="mb1e-popup">
                  <div
                    kpMenuItem
                    class="item"
                    data-testid="mb1e-undo"
                    (click)="picked.set('mb1e-undo')"
                  >
                    Undo
                  </div>
                  <ng-container kpMenuSubmenuRoot [kpId]="'mb1em'">
                    <div kpMenuSubmenuTrigger class="item" data-testid="mb1e-find">Find</div>
                    <ng-template kpMenuPortal>
                      <div kpMenuPositioner data-testid="mb1em-positioner">
                        <div kpMenuPopup class="popup" data-testid="mb1em-popup">
                          <div
                            kpMenuItem
                            class="item"
                            data-testid="mb1em-next"
                            (click)="picked.set('mb1em-next')"
                          >
                            Next
                          </div>
                        </div>
                      </div>
                    </ng-template>
                  </ng-container>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpMenu [kpId]="'mb1v'" [disabled]="true">
            <button kpMenuTrigger data-testid="mb1-view">View</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="mb1v-positioner">
                <div kpMenuPopup class="popup" data-testid="mb1v-popup">
                  <div
                    kpMenuItem
                    class="item"
                    data-testid="mb1v-zoom"
                    (click)="picked.set('mb1v-zoom')"
                  >
                    Zoom
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpMenu [kpId]="'mb1h'">
            <button kpMenuTrigger data-testid="mb1-help">Help</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="mb1h-positioner">
                <div kpMenuPopup class="popup" data-testid="mb1h-popup">
                  <div
                    kpMenuItem
                    class="item"
                    data-testid="mb1h-about"
                    (click)="picked.set('mb1h-about')"
                  >
                    About
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <output data-testid="mb1-output">{{ picked() }}</output>
      </section>
      <section data-fixture="listbox">
        <div kpListbox [kpId]="'lb1'" aria-label="Fruit" [(value)]="chosen" data-testid="lb1">
          @for (each of fruits; track each) {
            <div
              kpListboxItem
              [value]="each"
              [disabled]="each === 'Blueberry'"
              class="item"
              [attr.data-testid]="'lb1-' + each"
            >
              <span>{{ each }}</span>
              <span *kpListboxItemIndicator>✓</span>
            </div>
          }
        </div>
        <div kpListbox [kpId]="'lb2'" aria-label="Plans" [multiple]="true" data-testid="lb2">
          <div kpListboxGroup [kpId]="'lb2-g'" data-testid="lb2-group">
            <div kpListboxGroupLabel data-testid="lb2-label">Plans</div>
            @for (each of plans; track each) {
              <div kpListboxItem [value]="each" class="item" [attr.data-testid]="'lb2-' + each">
                <span>{{ each }}</span>
              </div>
            }
          </div>
        </div>
        <output data-testid="lb1-output">{{ chosen().join(",") }}</output>
      </section>
      <section data-fixture="combobox">
        <form data-testid="cb1-form">
          <ng-container
            kpCombobox
            [kpId]="'cb1'"
            [name]="'pick'"
            [autoHighlight]="true"
            [(value)]="pick"
            (highlightedValueChanged)="cb1Lit.set($any($event.value))"
          >
            <input kpComboboxInput aria-label="Fruit" data-testid="cb1-input" />
            <button kpComboboxTrigger aria-label="Show fruits" data-testid="cb1-trigger">▾</button>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="cb1-positioner">
                <div kpComboboxPopup class="popup" aria-label="Fruits" data-testid="cb1-popup">
                  @for (each of fruits; track each) {
                    <div
                      kpComboboxItem
                      [value]="each"
                      [kpId]="'cb1-' + each"
                      [disabled]="each === 'Blueberry'"
                      class="item"
                      [attr.data-testid]="'cb1-' + each"
                    >
                      <span>{{ each }}</span>
                      <span *kpComboboxItemIndicator>✓</span>
                    </div>
                  }
                  <div *kpComboboxEmpty data-testid="cb1-empty">No fruit</div>
                </div>
              </div>
            </ng-template>
            <input kpComboboxHiddenInput />
          </ng-container>
        </form>
        <output data-testid="cb1-output">{{ pick() ?? "none" }}</output>
        <output data-testid="cb1-lit">{{ cb1Lit() ?? "none" }}</output>
      </section>

      <section data-fixture="combobox-handle">
        <div>
          <button type="button" data-testid="cb9-move" (click)="moveCombobox()">
            Open the combobox
          </button>
          <output data-testid="cb9-state">{{ comboboxTold() }}</output>
          <button type="button" data-testid="ac9-move" (click)="moveAutocomplete()">
            Open the autocomplete
          </button>
          <output data-testid="ac9-state">{{ autocompleteTold() }}</output>
        </div>
        <div>
          <ng-container kpCombobox [kpId]="'cb9'" [actionsRef]="comboboxHandle">
            <input kpComboboxInput aria-label="Fruit" data-testid="cb9-input" />
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="cb9-positioner">
                <div kpComboboxPopup class="popup" aria-label="Fruit" data-testid="cb9-popup">
                  <div
                    kpComboboxItem
                    [kpId]="'cb9-Apple'"
                    [value]="'Apple'"
                    class="item"
                    data-testid="cb9-Apple"
                  >
                    Apple
                  </div>
                  <div
                    kpComboboxItem
                    [kpId]="'cb9-Pear'"
                    [value]="'Pear'"
                    class="item"
                    data-testid="cb9-Pear"
                  >
                    Pear
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div>
          <!-- A design system's autocomplete: the kind is given to the combobox it hosts. -->
          <ng-container kuiAutocomplete [kpId]="'ac9'" [actionsRef]="autocompleteHandle">
            <input kpComboboxInput aria-label="Any fruit" data-testid="ac9-input" />
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="ac9-positioner">
                <div kpComboboxPopup class="popup" aria-label="Any fruit" data-testid="ac9-popup">
                  <div
                    kpComboboxItem
                    [kpId]="'ac9-Apple'"
                    [value]="'Apple'"
                    class="item"
                    data-testid="ac9-Apple"
                  >
                    Apple
                  </div>
                  <div
                    kpComboboxItem
                    [kpId]="'ac9-Pear'"
                    [value]="'Pear'"
                    class="item"
                    data-testid="ac9-Pear"
                  >
                    Pear
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
      </section>
      <section data-fixture="menu-more">
        <div class="bar">
          <button type="button" data-testid="mm1-outside" (click)="outside.set(outside() + 1)">
            Outside
          </button>
          <ng-container kpMenu [kpId]="'mm1'" [modal]="true">
            <button kpMenuTrigger data-testid="mm1-trigger">Modal</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="mm1-positioner">
                <div kpMenuPopup class="popup" data-testid="mm1-popup">
                  <div kpMenuItem class="item" data-testid="mm1-plain">Plain</div>
                  <a kpMenuLinkItem class="item" href="#mm1-linked" data-testid="mm1-link">Link</a>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div kpMenubar [kpId]="'vb1'" [orientation]="'vertical'" class="column" data-testid="vb1">
          <ng-container kpMenu [kpId]="'vb1a'">
            <button kpMenuTrigger data-testid="vb1-one">One</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="vb1a-positioner">
                <div kpMenuPopup class="popup" data-testid="vb1a-popup">
                  <div kpMenuItem class="item" data-testid="vb1a-x">Alpha</div>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpMenu [kpId]="'vb1b'">
            <button kpMenuTrigger data-testid="vb1-two">Two</button>
            <ng-template kpMenuPortal>
              <div kpMenuPositioner data-testid="vb1b-positioner">
                <div kpMenuPopup class="popup" data-testid="vb1b-popup">
                  <div kpMenuItem class="item" data-testid="vb1b-x">Beta</div>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <output data-testid="mm1-output">{{ outside() }}</output>
      </section>
      <section data-fixture="toolbar">
        <div kpToggleGroup aria-label="Alignment" [(value)]="align" class="bar" data-testid="tg1">
          <button kpToggle [value]="'left'" data-testid="tg1-left">Left</button>
          <button kpToggle [value]="'centre'" data-testid="tg1-centre">Centre</button>
          <button kpToggle [value]="'justify'" [disabled]="true" data-testid="tg1-justify">
            Justify
          </button>
          <button kpToggle [value]="'right'" data-testid="tg1-right">Right</button>
        </div>
        <output data-testid="tg1-output">{{ align().join(",") }}</output>
        <div kpToggleGroup aria-label="Kept" class="bar" data-testid="tg2">
          <button
            kpToggle
            [value]="'kept'"
            (pressedChanged)="$event.details.cancel()"
            data-testid="tg2-kept"
          >
            Kept
          </button>
          <button kpToggle [defaultPressed]="true" data-testid="tg2-own">Own</button>
        </div>
        <div kpToolbar aria-label="Editing" [loopFocus]="true" class="bar" data-testid="tb1">
          <button kpToolbarButton data-testid="tb1-save">Save</button>
          <button
            kpToolbarButton
            [disabled]="true"
            [focusableWhenDisabled]="false"
            data-testid="tb1-gone"
          >
            Gone
          </button>
          <a kpToolbarLink href="#tb1-help" data-testid="tb1-link">Help</a>
          <div kpToolbarSeparator data-testid="tb1-line"></div>
          <input kpToolbarInput aria-label="Zoom" value="100" data-testid="tb1-zoom" />
          <div kpToolbarGroup data-testid="tb1-group">
            <div
              kpToggleGroup
              [multiple]="true"
              aria-label="Marks"
              class="bar"
              data-testid="tb1-marks"
            >
              <button kpToggle [value]="'bold'" data-testid="tb1-bold">Bold</button>
              <button kpToggle [value]="'italic'" data-testid="tb1-italic">Italic</button>
            </div>
          </div>
          <button kpToggle data-testid="tb1-pin">Pin</button>
        </div>
        <div kpToolbar aria-label="Locked" class="bar" data-testid="tb2">
          <button kpToolbarButton data-testid="tb2-first">First</button>
          <div kpToolbarGroup [disabled]="true" data-testid="tb2-set">
            <button kpToolbarButton data-testid="tb2-cut">Cut</button>
            <a kpToolbarLink href="#tb2-help" data-testid="tb2-help">Help</a>
            <button kpToggle data-testid="tb2-mark">Mark</button>
          </div>
          <button kpToolbarButton data-testid="tb2-last">Last</button>
        </div>
      </section>
      <section data-fixture="scroll-area">
        <div kpScrollArea class="scroll" data-testid="sa1">
          <div kpScrollAreaViewport class="scroll-view" data-testid="sa1-view">
            <div kpScrollAreaContent data-testid="sa1-content">
              <div [class]="tall() ? 'scroll-tall' : 'scroll-short'" data-testid="sa1-box">
                Content
              </div>
            </div>
          </div>
          <div *kpScrollAreaScrollbar class="scroll-bar" data-testid="sa1-y">
            <div kpScrollAreaThumb class="scroll-thumb" data-testid="sa1-y-thumb"></div>
          </div>
          <div *kpScrollAreaScrollbar="'horizontal'" class="scroll-bar" data-testid="sa1-x">
            <div kpScrollAreaThumb class="scroll-thumb" data-testid="sa1-x-thumb"></div>
          </div>
          <div *kpScrollAreaCorner class="scroll-corner" data-testid="sa1-corner"></div>
        </div>
        <button type="button" data-testid="sa1-grow" (click)="tall.set(!tall())">Grow</button>
        <div kpScrollArea class="scroll-wide" data-testid="sa2">
          <div kpScrollAreaViewport class="scroll-view" data-testid="sa2-view">
            <div class="scroll-pictures" data-testid="sa2-row">
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  [attr.src]="rowLoaded() ? wide : null"
                  alt=""
                  data-testid="sa2-picture-1"
                />
              </div>
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  [attr.src]="rowLoaded() ? wide : null"
                  alt=""
                  data-testid="sa2-picture-2"
                />
              </div>
              <div class="scroll-figure">
                <img
                  class="scroll-picture"
                  [attr.src]="rowLoaded() ? wide : null"
                  alt=""
                  data-testid="sa2-picture-3"
                />
              </div>
            </div>
            <div *kpScrollAreaScrollbar="'horizontal'" class="scroll-bar" data-testid="sa2-x">
              <div kpScrollAreaThumb class="scroll-thumb" data-testid="sa2-x-thumb"></div>
            </div>
          </div>
          <div *kpScrollAreaScrollbar class="scroll-bar" data-testid="sa2-y">
            <div kpScrollAreaThumb class="scroll-thumb" data-testid="sa2-y-thumb"></div>
          </div>
          <div *kpScrollAreaCorner class="scroll-corner" data-testid="sa2-corner"></div>
        </div>
        <button type="button" data-testid="sa2-load" (click)="rowLoaded.set(true)">
          Load pictures
        </button>
      </section>
      <section data-fixture="navigation-menu">
        <nav kpNavigationMenu [kpId]="'nm1'" aria-label="Site" data-testid="nm1">
          <ul kpNavigationMenuList class="nav-list" data-testid="nm1-list">
            <li kpNavigationMenuItem [value]="'products'">
              <button kpNavigationMenuTrigger class="nav-trigger" data-testid="nm1-products">
                <span>Products</span>
                <span kpNavigationMenuIcon>▾</span>
              </button>
              <div *kpNavigationMenuContent class="nav-content" data-testid="nm1-products-content">
                <a kpNavigationMenuLink href="#apps" data-testid="nm1-apps">apps</a>
                <a kpNavigationMenuLink href="#tools" data-testid="nm1-tools">tools</a>
              </div>
            </li>
            <li kpNavigationMenuItem>
              <button kpNavigationMenuTrigger class="nav-trigger" data-testid="nm1-docs">
                <span>Docs</span>
                <span kpNavigationMenuIcon>▾</span>
              </button>
              <div
                *kpNavigationMenuContent
                class="nav-content nav-narrow"
                data-testid="nm1-docs-content"
              >
                <a kpNavigationMenuLink href="#guide" data-testid="nm1-guide">guide</a>
              </div>
            </li>
            <li kpNavigationMenuItem>
              <a kpNavigationMenuLink href="#pricing" [active]="true" data-testid="nm1-pricing">
                Pricing
              </a>
            </li>
          </ul>
          <ng-template kpNavigationMenuPortal>
            <div kpNavigationMenuPositioner [sideOffset]="4" data-testid="nm1-positioner">
              <div kpNavigationMenuPopup class="popup" data-testid="nm1-popup">
                <div kpNavigationMenuViewport data-testid="nm1-viewport"></div>
              </div>
            </div>
          </ng-template>
        </nav>
      </section>

      <section data-fixture="navigation-handle">
        <div>
          <button type="button" data-testid="nm9-move" (click)="moveNavigation()">
            Show the docs
          </button>
          <output data-testid="nm9-state">{{ navigationTold() }}</output>
        </div>
        <nav
          kpNavigationMenu
          [kpId]="'nm9'"
          [actionsRef]="navigationHandle"
          aria-label="Outside"
          data-testid="nm9"
        >
          <ul kpNavigationMenuList class="nav-list" data-testid="nm9-list">
            <li kpNavigationMenuItem [value]="'products'">
              <button kpNavigationMenuTrigger class="nav-trigger" data-testid="nm9-products">
                Products
              </button>
              <div *kpNavigationMenuContent class="nav-content" data-testid="nm9-products-content">
                <a kpNavigationMenuLink href="#prices" data-testid="nm9-prices">prices</a>
              </div>
            </li>
            <li kpNavigationMenuItem [value]="'docs'">
              <button kpNavigationMenuTrigger class="nav-trigger" data-testid="nm9-docs">
                Docs
              </button>
              <div *kpNavigationMenuContent class="nav-content" data-testid="nm9-docs-content">
                <a kpNavigationMenuLink href="#guides" data-testid="nm9-guides">guides</a>
              </div>
            </li>
          </ul>
          <ng-template kpNavigationMenuPortal>
            <div kpNavigationMenuPositioner [sideOffset]="4" data-testid="nm9-positioner">
              <div kpNavigationMenuPopup class="popup" data-testid="nm9-popup">
                <div kpNavigationMenuViewport data-testid="nm9-viewport"></div>
              </div>
            </div>
          </ng-template>
        </nav>
      </section>
      <section data-fixture="virtual">
        <div
          kpListbox
          [kpId]="'vl1'"
          aria-label="Rows"
          [virtualized]="rows"
          class="virtual"
          data-testid="vl1"
          (scroll)="first.set(firstRow($any($event.currentTarget).scrollTop))"
        >
          <div class="virtual-space">
            @for (each of rowsFrom(first()); track each) {
              <div
                kpListboxItem
                [value]="each"
                [index]="each"
                class="item virtual-row"
                [style.top.px]="each * 24"
                [attr.data-testid]="'vl1-' + each"
              >
                {{ "Row " + each }}
              </div>
            }
          </div>
        </div>
        <ng-container
          kpCombobox
          [kpId]="'cp1'"
          [inline]="true"
          [autoHighlight]="true"
          (valueChanged)="ran.set($event.value)"
        >
          <input kpComboboxInput aria-label="Command" data-testid="cp1-input" />
          <div kpComboboxPopup class="palette" aria-label="Commands" data-testid="cp1-list">
            @for (each of commands; track each) {
              <div
                kpComboboxItem
                [value]="each"
                [kpId]="'cp1-' + each"
                class="item"
                [attr.data-testid]="'cp1-' + each"
              >
                {{ each }}
              </div>
            }
            <div *kpComboboxEmpty data-testid="cp1-empty">Nothing found</div>
          </div>
        </ng-container>
        <output data-testid="cp1-output">{{ ran() }}</output>
        <div
          kpCommand
          [kpId]="'vc1'"
          [loop]="true"
          [virtualized]="runs"
          class="command"
          data-testid="vc1"
          (itemSelected)="runRan.set($event.value)"
        >
          <input kpCommandInput aria-label="Run" data-testid="vc1-input" />
          <div
            kpCommandList
            class="virtual"
            aria-label="Runs"
            data-testid="vc1-list"
            (scroll)="runFirst.set(firstRow($any($event.currentTarget).scrollTop))"
          >
            <div class="virtual-space">
              @for (each of rowsFrom(runFirst()); track each) {
                <div
                  kpCommandItem
                  [index]="each"
                  [kpId]="'vc1-' + each"
                  class="item virtual-row"
                  [style.top.px]="each * 24"
                  [attr.data-testid]="'vc1-' + each"
                >
                  {{ "Row " + each }}
                </div>
              }
            </div>
          </div>
        </div>
        <output data-testid="vc1-output">{{ runRan() }}</output>
        <div kpField [kpId]="'fcb'" [name]="'city'" data-testid="fcb">
          <label kpFieldLabel data-testid="fcb-label">City</label>
          <ng-container kpCombobox [kpId]="'fcbc'" [required]="true" [autoHighlight]="true">
            <input kpComboboxInput data-testid="fcb-input" />
            <button *kpComboboxClear aria-label="Clear" data-testid="fcb-clear">×</button>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner data-testid="fcb-positioner">
                <div kpComboboxPopup class="popup" aria-label="Cities" data-testid="fcb-popup">
                  <div
                    kpComboboxItem
                    [value]="'Oslo'"
                    [kpId]="'fcb-Oslo'"
                    class="item"
                    data-testid="fcb-Oslo"
                  >
                    Oslo
                  </div>
                  <div
                    kpComboboxItem
                    [value]="'Rome'"
                    [kpId]="'fcb-Rome'"
                    class="item"
                    data-testid="fcb-Rome"
                  >
                    Rome
                  </div>
                </div>
              </div>
            </ng-template>
            <input kpComboboxHiddenInput />
          </ng-container>
        </div>
        <form data-testid="cbm-form">
          <ng-container
            kpCombobox
            [kpId]="'cbm'"
            [name]="'tags'"
            [multiple]="true"
            [autoHighlight]="true"
            [(value)]="tags"
          >
            <div kpComboboxChips class="bar" data-testid="cbm-chips">
              @for (each of tags(); track each) {
                <span
                  kpComboboxChip
                  [value]="each"
                  class="chip"
                  [attr.data-testid]="'cbm-chip-' + each"
                >
                  <span>{{ each }}</span>
                  <button
                    kpComboboxChipRemove
                    [attr.aria-label]="'Remove ' + each"
                    [attr.data-testid]="'cbm-remove-' + each"
                  >
                    ×
                  </button>
                </span>
              }
              <input kpComboboxInput aria-label="Tags" data-testid="cbm-input" />
            </div>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner data-testid="cbm-positioner">
                <div kpComboboxPopup class="popup" aria-label="Tags" data-testid="cbm-popup">
                  @for (each of commands; track each) {
                    <div
                      kpComboboxItem
                      [value]="each"
                      [kpId]="'cbm-' + each"
                      class="item"
                      [attr.data-testid]="'cbm-' + each"
                    >
                      {{ each }}
                    </div>
                  }
                </div>
              </div>
            </ng-template>
            <input kpComboboxHiddenInput />
          </ng-container>
        </form>
      </section>
      <section data-fixture="widgets">
        <form data-testid="otp1-form">
          <div
            kpOtp
            [kpId]="'otp1'"
            [length]="4"
            [name]="'code'"
            class="otp"
            data-testid="otp1"
            (valueCompleted)="code.set($event.value)"
          >
            <input
              kpOtpInput
              id="otp1-entry"
              aria-label="Code"
              class="otp-input"
              data-testid="otp1-input"
            />
            <div kpOtpGroup class="otp-group">
              <div kpOtpSlot [index]="0" class="otp-slot" data-testid="otp1-0">
                <div *kpOtpCaret class="otp-caret"></div>
              </div>
              <div kpOtpSlot [index]="1" class="otp-slot" data-testid="otp1-1">
                <div *kpOtpCaret class="otp-caret"></div>
              </div>
            </div>
            <div kpOtpSeparator class="otp-mark"></div>
            <div kpOtpGroup class="otp-group">
              <div kpOtpSlot [index]="2" class="otp-slot" data-testid="otp1-2">
                <div *kpOtpCaret class="otp-caret"></div>
              </div>
              <div kpOtpSlot [index]="3" class="otp-slot" data-testid="otp1-3">
                <div *kpOtpCaret class="otp-caret"></div>
              </div>
            </div>
          </div>
        </form>
        <output data-testid="otp1-output">{{ code() }}</output>
        <div class="otp-row">
          <div
            kpOtp
            [kpId]="'otp2'"
            [length]="2"
            [validationType]="'alpha'"
            class="otp"
            data-testid="otp2"
          >
            <input kpOtpInput aria-label="Letters" class="otp-input" data-testid="otp2-input" />
            <div kpOtpGroup class="otp-group">
              <div kpOtpSlot [index]="0" class="otp-slot" data-testid="otp2-0"></div>
              <div kpOtpSlot [index]="1" class="otp-slot" data-testid="otp2-1"></div>
            </div>
          </div>
          <div
            kpOtp
            [kpId]="'otp3'"
            [length]="3"
            [pattern]="'[A-F0-9]'"
            class="otp"
            data-testid="otp3"
          >
            <input kpOtpInput aria-label="Hex" class="otp-input" data-testid="otp3-input" />
            <div kpOtpGroup class="otp-group">
              <div kpOtpSlot [index]="0" class="otp-slot" data-testid="otp3-0"></div>
              <div kpOtpSlot [index]="1" class="otp-slot" data-testid="otp3-1"></div>
              <div kpOtpSlot [index]="2" class="otp-slot" data-testid="otp3-2"></div>
            </div>
          </div>
        </div>
        <div
          kpResizableGroup
          [kpId]="'rs1'"
          class="split"
          data-testid="rs1"
          (sizesChanged)="shares.set(rounded($event.sizes))"
        >
          <div
            kpResizablePanel
            [defaultSize]="25"
            [minSize]="10"
            class="split-panel"
            data-testid="rs1-a"
          >
            A
          </div>
          <div kpResizableHandle aria-label="Resize" class="split-bar" data-testid="rs1-bar"></div>
          <div kpResizablePanel [defaultSize]="75" class="split-panel" data-testid="rs1-b">B</div>
        </div>
        <output data-testid="rs1-output">{{ shares() }}</output>
        <div
          kpResizableGroup
          [kpId]="'rs2'"
          class="split"
          data-testid="rs2"
          [defaultLayout]="{ 'rs2-main': 75, 'rs2-side': 25 }"
          [actionsRef]="splitActions"
          (layoutChanged)="laidOut.set(showLayout($event.layout))"
        >
          <div kpResizablePanel [kpId]="'rs2-main'" class="split-panel" data-testid="rs2-main">
            Main
          </div>
          <div
            kpResizableHandle
            aria-label="Resize the side"
            class="split-bar"
            data-testid="rs2-bar"
          ></div>
          <div
            kpResizablePanel
            [kpId]="'rs2-side'"
            [minSize]="'60px'"
            [collapsible]="true"
            [collapsedSize]="'20px'"
            (resized)="sideSize.set(roundedOne($event.size))"
            class="split-panel"
            data-testid="rs2-side"
          >
            Side
          </div>
        </div>
        <div class="item">
          <output data-testid="rs2-output">{{ laidOut() }}</output>
          <output data-testid="rs2-side-size">{{ sideSize() }}</output>
          <button
            type="button"
            data-testid="rs2-collapse"
            (click)="splitActions.current?.collapse('rs2-side')"
          >
            Fold
          </button>
          <button
            type="button"
            data-testid="rs2-resize"
            (click)="splitActions.current?.resize('rs2-side', '120px')"
          >
            Wider
          </button>
        </div>
      </section>
      <section data-fixture="pieces">
        <div kpQrCode [kpId]="'qr1'" [value]="'https://kirana.style'" class="qr" data-testid="qr1">
          <svg kpQrCodeFrame aria-label="A link" class="qr-frame" data-testid="qr1-frame">
            <path kpQrCodePattern data-testid="qr1-pattern" />
          </svg>
        </div>
        <textarea
          kpAutosizeTextarea
          aria-label="Note"
          rows="1"
          class="note"
          data-testid="au1"
        ></textarea>
        <div
          kpCarousel
          [kpId]="'cr1'"
          aria-label="Pictures"
          class="carousel"
          data-testid="cr1"
          [labels]="pictureWords"
          (indexChanged)="slide.set('' + $event.index)"
        >
          <div kpCarouselViewport class="carousel-view" data-testid="cr1-view">
            <div kpCarouselItem [index]="0" class="carousel-item" data-testid="cr1-0">One</div>
            <div kpCarouselItem class="carousel-item" data-testid="cr1-1">Two</div>
            <div kpCarouselItem [index]="2" class="carousel-item" data-testid="cr1-2">Three</div>
          </div>
          <button kpCarouselPrevious data-testid="cr1-previous">Previous</button>
          <button kpCarouselNext data-testid="cr1-next">Next</button>
          <button
            kpCarouselIndicator
            [index]="0"
            aria-label="Slide 1"
            data-testid="cr1-dot-0"
          ></button>
          <button
            kpCarouselIndicator
            [index]="1"
            aria-label="Slide 2"
            data-testid="cr1-dot-1"
          ></button>
          <button
            kpCarouselIndicator
            [index]="2"
            aria-label="Slide 3"
            data-testid="cr1-dot-2"
          ></button>
        </div>
        <output data-testid="cr1-output">{{ slide() }}</output>
        <button type="button" data-testid="cr2-play" (click)="turning.set(!turning())">
          {{ turning() ? "Pause" : "Play" }}
        </button>
        <button type="button" data-testid="cr2-first" (click)="turnings.current?.goTo(0)">
          First
        </button>
        <button type="button" data-testid="cr2-follow" (click)="followTurning()">Follow</button>
        <output data-testid="cr2-followed">{{ turnedTo() }}</output>
        <div
          kpCarousel
          #cr2="kpCarousel"
          [kpId]="'cr2'"
          aria-label="Turning"
          aria-roledescription="gallery"
          class="carousel"
          data-testid="cr2"
          [count]="3"
          [autoplay]="300"
          [(playing)]="turning"
          [actionsRef]="turnings"
        >
          <div kpCarouselViewport class="carousel-view" data-testid="cr2-view">
            <div kpCarouselItem [index]="0" class="carousel-item" data-testid="cr2-0">One</div>
            <div
              kpCarouselItem
              [index]="1"
              aria-roledescription="photo"
              class="carousel-item"
              data-testid="cr2-1"
            >
              Two
            </div>
            <div kpCarouselItem [index]="2" class="carousel-item" data-testid="cr2-2">Three</div>
          </div>
          <output data-testid="cr2-state">{{ turned(cr2.state()) }}</output>
          <output data-testid="cr2-ways">{{ ways(cr2.state()) }}</output>
        </div>
      </section>
      <section data-fixture="toast">
        <button
          type="button"
          data-testid="ts1-add"
          (click)="
            toaster.add({ title: 'Saved', description: 'Your changes are kept.', type: 'success' })
          "
        >
          Add a toast
        </button>
        <button
          type="button"
          data-testid="ts1-brief"
          (click)="toaster.add({ title: 'Gone soon', duration: 300 })"
        >
          Add a brief toast
        </button>
        <button type="button" data-testid="ts1-undo" (click)="addToastWithAction()">
          Add a toast with an action
        </button>
        <button
          type="button"
          data-testid="ts1-alert"
          (click)="toaster.add({ title: 'Connection lost', type: 'error', priority: 'assertive' })"
        >
          Add an urgent toast
        </button>
        <output data-testid="ts1-output">{{ toastAction() }}</output>
        <div kpToastViewport [kpId]="'ts1'" [toaster]="toaster" class="toasts" data-testid="ts1">
          <div
            *kpToastList="let toast"
            kpToastRoot
            [toast]="toast"
            class="toast"
            [attr.data-testid]="'ts1-' + toast.id"
          >
            <div
              kpToastContent
              class="toast-content"
              [attr.data-testid]="'ts1-' + toast.id + '-content'"
            >
              <div kpToastTitle class="toast-title">{{ toast.title }}</div>
              @if (toast.description) {
                <div kpToastDescription></div>
              }
            </div>
            @if (toast.action) {
              <button kpToastAction [attr.data-testid]="'ts1-' + toast.id + '-action'"></button>
            }
            <button
              kpToastClose
              aria-label="Close"
              [attr.data-testid]="'ts1-' + toast.id + '-close'"
            >
              Close
            </button>
          </div>
        </div>
        <button
          type="button"
          data-testid="ts2-add"
          (click)="toaster.add({ title: 'Up here', placement: 'top' })"
        >
          Add a toast at the top
        </button>
        <div
          kpToastViewport
          [kpId]="'ts2'"
          [toaster]="toaster"
          [placement]="'top'"
          [swipeDirection]="upOrRight"
          class="toasts"
          data-testid="ts2"
        >
          <div
            *kpToastList="let toast"
            kpToastRoot
            [toast]="toast"
            class="toast"
            [attr.data-testid]="'ts2-' + toast.id"
          >
            <div kpToastContent class="toast-content">
              <div kpToastTitle class="toast-title">{{ toast.title }}</div>
            </div>
            <button
              kpToastClose
              aria-label="Close"
              [attr.data-testid]="'ts2-' + toast.id + '-close'"
            >
              Close
            </button>
          </div>
        </div>
      </section>
      <section data-fixture="sheets">
        <ng-container
          kpDrawer
          [kpId]="'dw1'"
          (openChanged)="drawn.set($event.open ? 'open' : $event.details.reason)"
        >
          <button kpDialogTrigger data-testid="dw1-trigger">Open drawer</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="dw1-backdrop"></div>
            <div kpDialogPopup class="drawer" data-testid="dw1-popup">
              <h2 kpDialogTitle>Filters</h2>
              <button type="button" data-testid="dw1-apply">Apply</button>
              <button kpDialogClose data-testid="dw1-close">Close</button>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="dw1-output">{{ drawn() }}</output>
        <!-- A design system's drawer: the kind is given to the dialog it hosts. -->
        <ng-container
          kuiDrawer
          [kpId]="'dw2'"
          [snapPoints]="[0.5, 1]"
          (snapPointChanged)="rests.set('' + $event.snapPoint)"
        >
          <button kpDialogTrigger data-testid="dw2-trigger">Open a drawer that rests</button>
          <ng-template kpDialogPortal>
            <div kpDialogBackdrop class="backdrop" data-testid="dw2-backdrop"></div>
            <div kpDialogPopup class="drawer" data-testid="dw2-popup">
              <h2 kpDialogTitle>Details</h2>
              <button kpDialogClose data-testid="dw2-close">Close</button>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="dw2-output">{{ rests() }}</output>
        <div
          kpMessageScroller
          #chat="kpMessageScroller"
          [kpId]="'ms1'"
          [peek]="20"
          [labels]="chatWords"
          [actionsRef]="chatActions"
          class="chat"
          data-testid="ms1"
        >
          <div kpMessageScrollerViewport class="chat-view" data-testid="ms1-view">
            <div kpMessageScrollerContent class="chat-lines" data-testid="ms1-content">
              @for (line of chatLines(); track line.id) {
                <div
                  kpMessageScrollerItem
                  [value]="line.id"
                  [anchor]="line.anchor ?? false"
                  class="chat-line"
                  [attr.data-testid]="'ms1-' + line.id"
                >
                  {{ line.text }}
                </div>
              }
            </div>
          </div>
          <div class="chat-bar">
            <button kpMessageScrollerButton [direction]="firstWay()" data-testid="ms1-first">
              First
            </button>
            <button kpMessageScrollerButton [behavior]="'instant'" data-testid="ms1-button">
              Newest
            </button>
            <button
              type="button"
              data-testid="ms1-goto"
              (click)="chatActions.current?.scrollToItem('m3')"
            >
              Go to message 3
            </button>
            <button
              type="button"
              data-testid="ms1-show"
              (click)="
                chatActions.current?.scrollToItem('m5', { block: 'end', behavior: 'instant' })
              "
            >
              Show message 5
            </button>
            <output data-testid="ms1-where">{{ where(chat.state()) }}</output>
            <output data-testid="ms1-current">{{ chat.state().currentItem ?? "none" }}</output>
          </div>
        </div>
        <div class="chat-bar">
          <button
            type="button"
            data-testid="ms1-add"
            (click)="chatLines.set(grow('add', chatLines()))"
          >
            Add a message
          </button>
          <button
            type="button"
            data-testid="ms1-ask"
            (click)="chatLines.set(grow('ask', chatLines()))"
          >
            Ask
          </button>
          <button
            type="button"
            data-testid="ms1-older"
            (click)="chatLines.set(grow('older', chatLines()))"
          >
            Load older
          </button>
          <button
            type="button"
            data-testid="ms1-turn"
            (click)="firstWay.set(firstWay() === 'top' ? 'bottom' : 'top')"
          >
            Turn the first button
          </button>
        </div>
        <div
          kpMessageScroller
          [kpId]="'ms2'"
          [initial]="'last-anchor'"
          [peek]="20"
          class="chat"
          data-testid="ms2"
        >
          <div
            kpMessageScrollerViewport
            class="chat-view"
            data-testid="ms2-view"
            role="group"
            aria-label="Saved"
          >
            <div
              kpMessageScrollerContent
              class="chat-lines"
              data-testid="ms2-content"
              role="list"
              aria-relevant="all"
            >
              @for (line of saved; track line.id) {
                <div
                  kpMessageScrollerItem
                  [value]="line.id"
                  [anchor]="line.anchor ?? false"
                  class="chat-line"
                >
                  {{ line.text }}
                </div>
              }
            </div>
          </div>
        </div>
      </section>
      <section data-fixture="dates">
        <div
          kpCalendar
          [kpId]="'cal1'"
          [locale]="'en-US'"
          [defaultFocusedValue]="'2026-03-15'"
          class="calendar"
          data-testid="cal1"
          [(value)]="pickedDay"
          (valueChanged)="dated.set('' + $event.value)"
        >
          <button kpCalendarPrevious aria-label="Previous month" data-testid="cal1-previous">
            Previous
          </button>
          <div kpCalendarHeading data-testid="cal1-heading"></div>
          <button kpCalendarNext aria-label="Next month" data-testid="cal1-next">Next</button>
          <table kpCalendarGrid data-testid="cal1-grid">
            <thead>
              <tr>
                <th *kpCalendarWeekdays="let weekday" kpCalendarHeadCell [weekday]="weekday">
                  {{ weekday.short }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *kpCalendarWeeks="let week">
                @for (day of week; track day.date) {
                  <td kpCalendarCell [date]="day.date">
                    <button kpCalendarDay [attr.data-testid]="'cal1-' + day.date">
                      {{ day.label }}
                    </button>
                  </td>
                }
              </tr>
            </tbody>
          </table>
        </div>
        <output data-testid="cal1-output">{{ dated() }}</output>
        <form data-testid="df1-form">
          <div
            kpDateField
            [kpId]="'df1'"
            [locale]="'en-US'"
            [name]="'born'"
            aria-label="Date of birth"
            class="date-field"
            data-testid="df1"
            (valueChanged)="born.set('' + $event.value)"
          >
            <span
              *kpDateFieldSegments="let segment"
              kpDateFieldSegment
              [segment]="segment"
              [attr.data-testid]="'df1-' + segment.type + '-' + segment.index"
            ></span>
            <input kpDateFieldInput />
          </div>
        </form>
        <output data-testid="df1-output">{{ born() }}</output>
        <div
          kpDateField
          [kpId]="'df2'"
          [locale]="'en-US'"
          [calendarSystem]="japanese"
          [defaultValue]="'2019-05-01'"
          aria-label="Day of the era"
          class="date-field"
          data-testid="df2"
          (valueChanged)="reign.set('' + $event.value)"
        >
          <span
            *kpDateFieldSegments="let segment"
            kpDateFieldSegment
            [segment]="segment"
            [attr.data-testid]="'df2-' + segment.type + '-' + segment.index"
          ></span>
        </div>
        <output data-testid="df2-output">{{ reign() }}</output>
      </section>
      <section data-fixture="calendars">
        <div
          kpCalendar
          [kpId]="'cal2'"
          [locale]="'en-US'"
          [mode]="'range'"
          [months]="2"
          [defaultMonth]="'2026-03-01'"
          [defaultFocusedValue]="'2026-03-15'"
          class="calendar calendar-months"
          data-testid="cal2"
          [(value)]="pickedRange"
          (valueChanged)="stay.set(json($event.value))"
        >
          <button kpCalendarPrevious aria-label="Previous month" data-testid="cal2-previous">
            Previous
          </button>
          <button kpCalendarNext aria-label="Next month" data-testid="cal2-next">Next</button>
          <div class="months">
            <div *kpCalendarMonths="let month" [attr.data-testid]="'cal2-month-' + month.index">
              <div kpCalendarHeading [attr.data-testid]="'cal2-heading-' + month.index"></div>
              <table kpCalendarGrid [attr.data-testid]="'cal2-grid-' + month.index">
                <thead>
                  <tr>
                    <th *kpCalendarWeekdays="let weekday" kpCalendarHeadCell [weekday]="weekday">
                      {{ weekday.twoLetter }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr *kpCalendarWeeks="let week">
                    @for (day of week; track day.date) {
                      <td kpCalendarCell [date]="day.date">
                        <button
                          kpCalendarDay
                          [date]="day.date"
                          [attr.data-testid]="'cal2-' + month.index + '-' + day.date"
                        >
                          {{ day.label }}
                        </button>
                      </td>
                    }
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <output data-testid="cal2-output">{{ stay() }}</output>
        <form data-testid="cal3-form">
          <div
            kpCalendar
            [kpId]="'cal3'"
            [locale]="'en-US'"
            [mode]="'multiple'"
            [name]="'days'"
            [maxDays]="3"
            [required]="true"
            [defaultValue]="['2026-03-02']"
            [defaultFocusedValue]="'2026-03-15'"
            class="calendar"
            data-testid="cal3"
            (valueChanged)="chosenDays.set('' + $event.value)"
          >
            <div kpCalendarHeading data-testid="cal3-heading"></div>
            <table kpCalendarGrid data-testid="cal3-grid">
              <tbody>
                <tr *kpCalendarWeeks="let week">
                  @for (day of week; track day.date) {
                    <td kpCalendarCell [date]="day.date">
                      <button
                        kpCalendarDay
                        [date]="day.date"
                        [attr.data-testid]="'cal3-' + day.date"
                      >
                        {{ day.label }}
                      </button>
                    </td>
                  }
                </tr>
              </tbody>
            </table>
            <input kpCalendarInput data-testid="cal3-input" />
          </div>
          <button type="reset" data-testid="cal3-reset">Reset</button>
        </form>
        <output data-testid="cal3-output">{{ chosenDays() }}</output>
        <div
          kpCalendar
          [kpId]="'cal4'"
          [locale]="'en-US'"
          [(month)]="shownMonth"
          [defaultFocusedValue]="'2026-03-15'"
          class="calendar"
          data-testid="cal4"
        >
          <button kpCalendarPrevious aria-label="Previous month" data-testid="cal4-previous">
            Previous
          </button>
          <div kpCalendarHeading data-testid="cal4-heading"></div>
          <button kpCalendarNext aria-label="Next month" data-testid="cal4-next">Next</button>
          <table kpCalendarGrid data-testid="cal4-grid">
            <tbody>
              <tr *kpCalendarWeeks="let week">
                @for (day of week; track day.date) {
                  <td kpCalendarCell [date]="day.date">
                    <button kpCalendarDay [date]="day.date" [attr.data-testid]="'cal4-' + day.date">
                      {{ day.label }}
                    </button>
                  </td>
                }
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" data-testid="cal4-jump" (click)="shownMonth.set('2030-12-01')">
          December 2030
        </button>
        <output data-testid="cal4-output">{{ shownMonth() }}</output>
      </section>
      <section data-fixture="command">
        <label kpLabel for="in1" data-testid="in1-label">Name</label>
        <input kpInput id="in1" data-testid="in1" (valueChanged)="named.set($event.value)" />
        <output data-testid="in1-output">{{ named() }}</output>
        <div kpField [kpId]="'in2'" [name]="'email'" data-testid="in2">
          <label kpLabel data-testid="in2-label">Email</label>
          <input kpInput type="email" required data-testid="in2-input" />
        </div>
        <div
          kpCommand
          [kpId]="'cm1'"
          [loop]="true"
          class="command"
          data-testid="cm1"
          (itemSelected)="did.set($event.value)"
        >
          <input kpCommandInput aria-label="Command" data-testid="cm1-input" />
          <div kpCommandList class="palette" aria-label="Commands" data-testid="cm1-list">
            <div kpCommandGroup [kpId]="'cm1-file'" data-testid="cm1-file">
              <div kpCommandGroupHeading data-testid="cm1-file-heading">File</div>
              <div
                kpCommandItem
                [value]="'new'"
                [kpId]="'cm1-new'"
                class="item"
                data-testid="cm1-new"
              >
                New
              </div>
              <div
                kpCommandItem
                [value]="'open'"
                [kpId]="'cm1-open'"
                [keywords]="load"
                class="item"
                data-testid="cm1-open"
              >
                Open
              </div>
            </div>
            <div kpCommandSeparator class="separator" data-testid="cm1-separator"></div>
            <div kpCommandGroup [kpId]="'cm1-edit'" data-testid="cm1-edit">
              <div kpCommandGroupHeading data-testid="cm1-edit-heading">Edit</div>
              <div kpCommandItem [kpId]="'cm1-copy'" class="item" data-testid="cm1-copy">Copy</div>
              <div
                kpCommandItem
                [value]="'paste'"
                [kpId]="'cm1-paste'"
                [disabled]="true"
                class="item"
                data-testid="cm1-paste"
              >
                Paste
              </div>
            </div>
            <div *kpCommandEmpty data-testid="cm1-empty">Nothing found</div>
          </div>
        </div>
        <output data-testid="cm1-output">{{ did() }}</output>
        <div
          kpCommand
          [kpId]="'cm2'"
          [(highlightedValue)]="cm2Lit"
          class="command"
          data-testid="cm2"
          (itemSelected)="cm2Ran.set(cm2Ran() + ' root:' + $event.value)"
        >
          <input kpCommandInput aria-label="Action" data-testid="cm2-input" />
          <div kpCommandList class="palette" aria-label="Actions" data-testid="cm2-list">
            <div kpCommandGroup [kpId]="'cm2-main'" data-testid="cm2-main">
              <div
                kpCommandItem
                [value]="'alpha'"
                [kpId]="'cm2-alpha'"
                class="item"
                data-testid="cm2-alpha"
                (itemSelected)="cm2Ran.set('item:' + $event.value)"
              >
                Alpha
              </div>
              <div
                kpCommandItem
                [value]="'beta'"
                [kpId]="'cm2-beta'"
                class="item"
                data-testid="cm2-beta"
                (itemSelected)="cm2Ran.set('item:' + $event.value)"
              >
                Beta
              </div>
              <div
                kpCommandItem
                [value]="'create'"
                [kpId]="'cm2-create'"
                [alwaysRender]="true"
                class="item"
                data-testid="cm2-create"
                (itemSelected)="cm2Ran.set('item:' + $event.value)"
              >
                Create
              </div>
            </div>
            <div kpCommandGroup [kpId]="'cm2-more'" [alwaysRender]="true" data-testid="cm2-more">
              <div kpCommandGroupHeading data-testid="cm2-more-heading">More</div>
              <div
                kpCommandItem
                [value]="'gamma'"
                [kpId]="'cm2-gamma'"
                class="item"
                data-testid="cm2-gamma"
              >
                Gamma
              </div>
            </div>
            <div *kpCommandEmpty data-testid="cm2-empty">Nothing found</div>
          </div>
        </div>
        <output data-testid="cm2-lit">{{ cm2Lit() ?? "none" }}</output>
        <output data-testid="cm2-output">{{ cm2Ran() }}</output>
        <button type="button" data-testid="cm2-none" (click)="cm2Lit.set(null)">None</button>
        <button type="button" data-testid="cm2-gamma-button" (click)="cm2Lit.set('gamma')">
          Gamma
        </button>
      </section>
      <section data-fixture="slider">
        <div kpSlider [kpId]="'sl1'" [defaultValue]="40" [name]="'volume'" data-testid="sl1">
          <output kpSliderValue data-testid="sl1-value"></output>
          <div kpSliderControl class="slider" data-testid="sl1-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill" data-testid="sl1-fill"></div>
              <div kpSliderThumb class="thumb" aria-label="Volume" data-testid="sl1-thumb"></div>
            </div>
          </div>
        </div>
        <div kpSlider [kpId]="'sl2'" [(value)]="span" [step]="5" data-testid="sl2">
          <output kpSliderValue data-testid="sl2-value"></output>
          <div kpSliderControl class="slider" data-testid="sl2-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill" data-testid="sl2-fill"></div>
              <div
                kpSliderThumb
                [index]="0"
                class="thumb"
                aria-label="From"
                data-testid="sl2-from"
              ></div>
              <div
                kpSliderThumb
                [index]="1"
                class="thumb"
                aria-label="To"
                data-testid="sl2-to"
              ></div>
            </div>
          </div>
        </div>
        <span data-testid="sl2-output">{{ list(span()).join(",") }}</span>
        <div
          kpSlider
          [kpId]="'sl3'"
          [defaultValue]="30"
          [orientation]="'vertical'"
          [disabled]="true"
          data-testid="sl3"
        >
          <div kpSliderControl class="slider" data-testid="sl3-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill" data-testid="sl3-fill"></div>
              <div kpSliderThumb class="thumb" aria-label="Level" data-testid="sl3-thumb"></div>
            </div>
          </div>
        </div>
        <div kpSlider [kpId]="'sl5'" [defaultValue]="[20, 50, 80]" data-testid="sl5">
          <div kpSliderControl class="slider" data-testid="sl5-control">
            <div kpSliderTrack class="slider-track">
              @if (low()) {
                <div kpSliderThumb class="thumb" aria-label="Low" data-testid="sl5-low"></div>
              }
              <div kpSliderThumb class="thumb" aria-label="Middle" data-testid="sl5-middle"></div>
              <div kpSliderThumb class="thumb" aria-label="High" data-testid="sl5-high"></div>
            </div>
          </div>
        </div>
        <button data-testid="sl5-toggle" (click)="low.set(!low())">Low</button>
      </section>
      <section data-fixture="measures">
        <div kpSlider [kpId]="'sl4'" [defaultValue]="0" [thumbAlignment]="'edge'" data-testid="sl4">
          <div kpSliderControl class="slider" data-testid="sl4-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill" data-testid="sl4-fill"></div>
              <div
                kpSliderThumb
                class="thumb thumb-inside"
                aria-label="Inside"
                data-testid="sl4-thumb"
              ></div>
            </div>
          </div>
        </div>
        <div
          kpSlider
          [kpId]="'sl6'"
          [min]="-20"
          [max]="80"
          [origin]="0"
          [defaultValue]="30"
          [thumbAlignment]="'edge'"
          data-testid="sl6"
        >
          <div kpSliderControl class="slider" data-testid="sl6-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill" data-testid="sl6-fill"></div>
              <div
                kpSliderThumb
                class="thumb thumb-inside"
                aria-label="Balance"
                data-testid="sl6-thumb"
              ></div>
            </div>
          </div>
        </div>
        <ng-container kpSelect [kpId]="'s3'" [defaultValue]="'Cherry'">
          <button kpSelectTrigger class="select-trigger" data-testid="s3-trigger">
            <span kpSelectValue data-testid="s3-value"></span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [alignItemWithTrigger]="true" data-testid="s3-positioner">
              <div kpSelectPopup class="popup" data-testid="s3-popup">
                @for (each of fruits; track each) {
                  <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'s3-' + each">
                    <span kpSelectItemText [attr.data-testid]="'s3-' + each + '-text'">{{
                      each
                    }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="entry">
        <div
          kpNumberField
          [kpId]="'nf1'"
          [name]="'qty'"
          [defaultValue]="5"
          [min]="0"
          [max]="10"
          class="number-field"
          data-testid="nf1"
          [labels]="steppers"
          (valueChanged)="qty.set('' + $event.value)"
        >
          <span kpNumberFieldScrubArea class="scrub" data-testid="nf1-scrub">
            <span>Quantity</span>
            <span *kpNumberFieldScrubAreaCursor class="scrub-cursor"></span>
          </span>
          <div kpNumberFieldGroup class="number-group" data-testid="nf1-group">
            <button kpNumberFieldDecrement data-testid="nf1-down">-</button>
            <input
              kpNumberFieldInput
              id="nf1-entry"
              aria-label="Quantity"
              data-testid="nf1-input"
            />
            <button kpNumberFieldIncrement data-testid="nf1-up">+</button>
          </div>
        </div>
        <output data-testid="nf1-output">{{ qty() }}</output>
        <ng-container
          kpAutocomplete
          [kpId]="'ac1'"
          [name]="'place'"
          (valueChanged)="place.set('' + $event.value)"
          (highlightedValueChanged)="ac1Lit.set($any($event.value))"
        >
          <input kpComboboxInput aria-label="Place" data-testid="ac1-input" />
          <ng-template kpComboboxPortal>
            <div kpComboboxPositioner [sideOffset]="4" data-testid="ac1-positioner">
              <div kpComboboxPopup class="popup" aria-label="Places" data-testid="ac1-popup">
                @for (each of places; track each) {
                  <div
                    kpComboboxItem
                    [value]="each"
                    [kpId]="'ac1-' + each"
                    class="item"
                    [attr.data-testid]="'ac1-' + each"
                  >
                    {{ each }}
                  </div>
                }
                <div *kpComboboxEmpty data-testid="ac1-empty">No place</div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="ac1-output">{{ place() }}</output>
        <output data-testid="ac1-lit">{{ ac1Lit() ?? "none" }}</output>
        <ng-container kpSelect [kpId]="'s4'" [defaultValue]="'Row 1'">
          <button kpSelectTrigger data-testid="s4-trigger">
            <span kpSelectValue data-testid="s4-value"></span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4" data-testid="s4-positioner">
              <div kpSelectPopup class="popup arrowed" data-testid="s4-popup">
                <div *kpSelectScrollUpArrow class="scroll-arrow" data-testid="s4-up"></div>
                <div kpSelectList class="arrowed-list" data-testid="s4-list">
                  @for (each of numbered; track each) {
                    <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'s4-' + each">
                      <span kpSelectItemText>{{ each }}</span>
                    </div>
                  }
                </div>
                <div *kpSelectScrollDownArrow class="scroll-arrow" data-testid="s4-down"></div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <ng-container kpAutocomplete [kpId]="'ac3'" [mode]="'both'">
          <input kpComboboxInput aria-label="Place, completed" data-testid="ac3-input" />
          <ng-template kpComboboxPortal>
            <div kpComboboxPositioner [sideOffset]="4" data-testid="ac3-positioner">
              <div kpComboboxPopup class="popup" aria-label="Places" data-testid="ac3-popup">
                @for (each of places; track each) {
                  <div
                    kpComboboxItem
                    [value]="each"
                    [kpId]="'ac3-' + each"
                    class="item"
                    [attr.data-testid]="'ac3-' + each"
                  >
                    {{ each }}
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="picking">
        <ng-container
          kpDatePicker
          [kpId]="'dk1'"
          [locale]="'en-US'"
          [name]="'due'"
          [defaultValue]="'2026-03-14'"
          (valueChanged)="due.set('' + $event.value)"
        >
          <div kpDatePickerField aria-label="Due" class="date-field" data-testid="dk1-field">
            <span
              *kpDateFieldSegments="let segment"
              kpDateFieldSegment
              [segment]="segment"
              [attr.data-testid]="'dk1-' + segment.type + '-' + segment.index"
            ></span>
            <input kpDateFieldInput />
          </div>
          <button kpPopoverTrigger aria-label="Pick a day" data-testid="dk1-trigger">Pick</button>
          <ng-template kpPopoverPortal>
            <div kpPopoverPositioner [sideOffset]="4" data-testid="dk1-positioner">
              <div kpPopoverPopup class="popup" aria-label="Calendar" data-testid="dk1-popup">
                <div kpDatePickerCalendar class="calendar" data-testid="dk1-calendar">
                  <button kpCalendarPrevious aria-label="Previous month" data-testid="dk1-previous">
                    Previous
                  </button>
                  <div kpCalendarHeading data-testid="dk1-heading"></div>
                  <button kpCalendarNext aria-label="Next month" data-testid="dk1-next">
                    Next
                  </button>
                  <table kpCalendarGrid data-testid="dk1-grid">
                    <thead>
                      <tr>
                        <th
                          *kpCalendarWeekdays="let weekday"
                          kpCalendarHeadCell
                          [weekday]="weekday"
                        >
                          {{ weekday.short }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *kpCalendarWeeks="let week">
                        @for (day of week; track day.date) {
                          <td kpCalendarCell [date]="day.date">
                            <button
                              kpCalendarDay
                              [date]="day.date"
                              [attr.data-testid]="'dk1-' + day.date"
                            >
                              {{ day.label }}
                            </button>
                          </td>
                        }
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="dk1-output">{{ due() }}</output>
        <ng-container
          kpDatePicker
          [kpId]="'dk2'"
          [mode]="'range'"
          [locale]="'en-US'"
          [name]="'trip'"
          [defaultMonth]="'2026-03-01'"
          (valueChanged)="trip.set(json($event.value))"
        >
          <div
            kpDatePickerField
            [range]="'start'"
            aria-label="Arrival"
            class="date-field"
            data-testid="dk2-start"
          >
            <span
              *kpDateFieldSegments="let segment"
              kpDateFieldSegment
              [segment]="segment"
              [attr.data-testid]="'dk2-start-' + segment.type + '-' + segment.index"
            ></span>
            <input kpDateFieldInput />
          </div>
          <div
            kpDatePickerField
            [range]="'end'"
            aria-label="Departure"
            class="date-field"
            data-testid="dk2-end"
          >
            <span
              *kpDateFieldSegments="let segment"
              kpDateFieldSegment
              [segment]="segment"
              [attr.data-testid]="'dk2-end-' + segment.type + '-' + segment.index"
            ></span>
            <input kpDateFieldInput />
          </div>
          <button kpPopoverTrigger aria-label="Pick the days" data-testid="dk2-trigger">
            Pick
          </button>
          <button kpDatePickerClear data-testid="dk2-clear">Clear</button>
          <button kpDatePickerPreset [value]="presetWeek" data-testid="dk2-week">A week</button>
          <ng-template kpPopoverPortal>
            <div kpPopoverPositioner [sideOffset]="4" data-testid="dk2-positioner">
              <div kpPopoverPopup class="popup" aria-label="Calendar" data-testid="dk2-popup">
                <div kpDatePickerCalendar class="calendar" data-testid="dk2-calendar">
                  <button kpCalendarPrevious aria-label="Previous month" data-testid="dk2-previous">
                    Previous
                  </button>
                  <div kpCalendarHeading data-testid="dk2-heading"></div>
                  <button kpCalendarNext aria-label="Next month" data-testid="dk2-next">
                    Next
                  </button>
                  <table kpCalendarGrid data-testid="dk2-grid">
                    <thead>
                      <tr>
                        <th
                          *kpCalendarWeekdays="let weekday"
                          kpCalendarHeadCell
                          [weekday]="weekday"
                        >
                          {{ weekday.short }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *kpCalendarWeeks="let week">
                        @for (day of week; track day.date) {
                          <td kpCalendarCell [date]="day.date">
                            <button
                              kpCalendarDay
                              [date]="day.date"
                              [attr.data-testid]="'dk2-' + day.date"
                            >
                              {{ day.label }}
                            </button>
                          </td>
                        }
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </ng-template>
        </ng-container>
        <output data-testid="dk2-output">{{ trip() }}</output>
        <nav
          kpPagination
          [kpId]="'pg1'"
          [count]="200"
          class="pagination"
          data-testid="pg1"
          [labels]="pageWords"
          (pageChanged)="paged.set('' + $event.page)"
        >
          <button kpPaginationPrevious data-testid="pg1-previous">Previous</button>
          <ng-container *kpPaginationItems="let entry">
            @if (entry.type === "page") {
              <button kpPaginationItem [page]="entry.page" [attr.data-testid]="'pg1-' + entry.page">
                {{ entry.page }}
              </button>
            } @else {
              <span kpPaginationEllipsis [attr.data-testid]="'pg1-' + entry.key">…</span>
            }
          </ng-container>
          <button kpPaginationNext data-testid="pg1-next">Next</button>
        </nav>
        <output data-testid="pg1-output">{{ paged() }}</output>
        <ng-container kpSelect [kpId]="'s5'" [defaultValue]="'Apple'">
          <button kpSelectTrigger data-testid="s5-trigger">
            <span kpSelectValue data-testid="s5-value"></span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4" data-testid="s5-positioner">
              <div kpSelectPopup class="popup" data-testid="s5-popup">
                <div kpSelectGroupLabel data-testid="s5-lone">Produce</div>
                <div kpSelectGroup [kpId]="'s5-fruit'" data-testid="s5-fruit">
                  <div kpSelectGroupLabel data-testid="s5-fruit-label">Fruit</div>
                  <div kpSelectItem [value]="'Apple'" class="item" data-testid="s5-Apple">
                    <span kpSelectItemText>Apple</span>
                  </div>
                  <div kpSelectItem [value]="'Pear'" class="item" data-testid="s5-Pear">
                    <span kpSelectItemText>Pear</span>
                  </div>
                </div>
                <div kpSelectSeparator data-testid="s5-separator"></div>
                <div kpSelectGroup [kpId]="'s5-roots'" data-testid="s5-roots">
                  <div kpSelectGroupLabel data-testid="s5-roots-label">Roots</div>
                  <div kpSelectItem [value]="'Carrot'" class="item" data-testid="s5-Carrot">
                    <span kpSelectItemText>Carrot</span>
                  </div>
                </div>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="groups">
        <ng-container kpAutocomplete [kpId]="'ac2'" [defaultValue]="'Par'">
          <input kpComboboxInput aria-label="City" data-testid="ac2-input" />
          <ng-template kpComboboxPortal>
            <div kpComboboxPositioner [sideOffset]="4" data-testid="ac2-positioner">
              <div kpComboboxPopup class="popup" aria-label="Cities" data-testid="ac2-popup">
                <div kpComboboxGroupLabel data-testid="ac2-lone">Cities</div>
                <div kpComboboxGroup [kpId]="'ac2-north'" data-testid="ac2-north">
                  <div kpComboboxGroupLabel data-testid="ac2-north-label">North</div>
                  <div
                    kpComboboxItem
                    [value]="'Oslo'"
                    [kpId]="'ac2-Oslo'"
                    class="item"
                    data-testid="ac2-Oslo"
                  >
                    Oslo
                  </div>
                </div>
                <div kpComboboxSeparator data-testid="ac2-separator"></div>
                <div kpComboboxGroup [kpId]="'ac2-west'" data-testid="ac2-west">
                  <div kpComboboxGroupLabel data-testid="ac2-west-label">West</div>
                  <div
                    kpComboboxItem
                    [value]="'Paris'"
                    [kpId]="'ac2-Paris'"
                    class="item"
                    data-testid="ac2-Paris"
                  >
                    Paris
                  </div>
                </div>
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="container">
        <div #pcbox data-testid="pc1-box"></div>
        <ng-container kpPortalProvider [container]="pcbox">
          <ng-container kpPopover [kpId]="'pc1'">
            <button kpPopoverTrigger data-testid="pc1-trigger">Open in the box</button>
            <ng-template kpPopoverPortal>
              <div kpPopoverPositioner [sideOffset]="4" data-testid="pc1-positioner">
                <div kpPopoverPopup class="popup" aria-label="In the box" data-testid="pc1-popup">
                  Inside
                </div>
              </div>
            </ng-template>
          </ng-container>
        </ng-container>
      </section>
      <section data-fixture="field">
        <form
          kpForm
          [errors]="rejected()"
          (formSubmit)="sent.set(json($event.values))"
          data-testid="f1"
        >
          <fieldset kpFieldset [kpId]="'fs1'" data-testid="fs1">
            <div kpFieldsetLegend data-testid="fs1-legend">Account</div>
            <div kpField [kpId]="'fd1'" [name]="'email'" data-testid="fd1">
              <label kpFieldLabel data-testid="fd1-label">Email</label>
              <input kpFieldControl type="email" required data-testid="fd1-control" />
              <p kpFieldDescription data-testid="fd1-description">Your work address</p>
              <div *kpFieldError data-testid="fd1-error"></div>
              <ng-container *kpFieldValidity="let validity">
                <span data-testid="fd1-validity">{{ word(validity.valid) }}</span>
              </ng-container>
            </div>
            <div
              kpField
              [kpId]="'fd2'"
              [name]="'user'"
              [validationMode]="'onBlur'"
              [validate]="taken"
              data-testid="fd2"
            >
              <label kpFieldLabel>User</label>
              <input kpFieldControl data-testid="fd2-control" />
              <div *kpFieldError data-testid="fd2-error"></div>
            </div>
          </fieldset>
          <button type="submit" data-testid="f1-submit">Send</button>
        </form>
        <button data-testid="f1-reject" (click)="rejected.set({ user: 'Reserved' })">Reject</button>
        <span data-testid="f1-sent">{{ sent() }}</span>
        <div kpField [kpId]="'fd3'" [validationMode]="'onBlur'" data-testid="fd3">
          <label kpFieldLabel data-testid="fd3-label">Code</label>
          <input kpFieldControl id="fd3-own" required data-testid="fd3-control" />
          <div *kpFieldError data-testid="fd3-error"></div>
          <div *kpFieldError="'valueMissing'" data-testid="fd3-missing"></div>
        </div>
      </section>

      <section data-fixture="field-handles">
        <div>
          <button type="button" data-testid="fd9-move" (click)="moveField()">
            Check the email
          </button>
          <output data-testid="fd9-state">{{ fieldTold() }}</output>
          <button type="button" data-testid="fm9-move" (click)="moveForm()">Check the form</button>
          <output data-testid="fm9-state">{{ formTold() }}</output>
        </div>
        <form kpForm [actionsRef]="formHandle" aria-label="Outside" data-testid="fm9">
          <div
            kpField
            [kpId]="'fd9-email'"
            [name]="'email'"
            [actionsRef]="fieldHandle"
            data-testid="fd9-email"
          >
            <label kpFieldLabel>Email</label>
            <input kpFieldControl required data-testid="fd9-email-control" />
            <div *kpFieldError data-testid="fd9-email-error"></div>
          </div>
          <div kpField [kpId]="'fd9-city'" [name]="'city'" data-testid="fd9-city">
            <label kpFieldLabel>City</label>
            <input kpFieldControl required data-testid="fd9-city-control" />
            <div *kpFieldError data-testid="fd9-city-error"></div>
          </div>
        </form>
      </section>
      <section data-fixture="field-controls">
        <form kpForm (formSubmit)="sent2.set(json($event.values))" data-testid="f2">
          <div kpField [kpId]="'fc1'" [name]="'terms'" data-testid="fc1">
            <span kpCheckbox [required]="true" class="box" data-testid="fc1-box">
              <span *kpCheckboxIndicator class="mark">✓</span>
            </span>
            <label kpFieldLabel data-testid="fc1-label">Accept</label>
            <div *kpFieldError data-testid="fc1-error"></div>
          </div>
          <div kpField [kpId]="'fc2'" [name]="'plan'" data-testid="fc2">
            <label kpFieldLabel data-testid="fc2-label">Plan</label>
            <div kpRadioGroup [required]="true" data-testid="fc2-group">
              <span kpRadioGroupItem [value]="'free'" class="radio" data-testid="fc2-free"></span>
              <span kpRadioGroupItem [value]="'pro'" class="radio" data-testid="fc2-pro"></span>
            </div>
            <div *kpFieldError data-testid="fc2-error"></div>
          </div>
          <div kpField [kpId]="'fc3'" [name]="'level'" [disabled]="true" data-testid="fc3">
            <label kpFieldLabel>Level</label>
            <div kpSlider [defaultValue]="10" data-testid="fc3-slider">
              <div kpSliderControl class="slider">
                <div kpSliderTrack class="slider-track">
                  <div kpSliderThumb class="thumb" data-testid="fc3-thumb"></div>
                </div>
              </div>
            </div>
          </div>
          <div kpField [kpId]="'fc4'" [name]="'alerts'" data-testid="fc4">
            <label kpFieldLabel data-testid="fc4-label">Alerts</label>
            <span kpSwitch class="switch" data-testid="fc4-switch">
              <span kpSwitchThumb class="thumb"></span>
            </span>
          </div>
          <div kpField [kpId]="'fc5'" [name]="'fruit'" data-testid="fc5">
            <label kpFieldLabel data-testid="fc5-label">Fruit</label>
            <ng-container kpSelect [kpId]="'fc5s'" [required]="true">
              <button kpSelectTrigger data-testid="fc5-trigger">
                <span kpSelectValue [placeholder]="'Pick a fruit'"></span>
              </button>
              <ng-template kpSelectPortal>
                <div kpSelectPositioner [sideOffset]="4">
                  <div kpSelectPopup class="popup" data-testid="fc5-popup">
                    <div kpSelectItem [value]="'Apple'" class="item" data-testid="fc5-Apple">
                      <span kpSelectItemText>Apple</span>
                    </div>
                  </div>
                </div>
              </ng-template>
            </ng-container>
            <div *kpFieldError data-testid="fc5-error"></div>
          </div>
          <button type="submit" data-testid="f2-submit">Send</button>
        </form>
        <span data-testid="f2-sent">{{ sent2() }}</span>
        <div kpField [kpId]="'fc6'" [name]="'title'" [validationMode]="'onBlur'" data-testid="fc6">
          <label kpFieldLabel data-testid="fc6-label">Title</label>
          <div
            kpEditable
            [required]="true"
            [placeholder]="'Untitled'"
            class="item"
            data-testid="fc6-editable"
          >
            <span kpEditablePreview class="editable-preview" data-testid="fc6-preview"></span>
            <input kpEditableInput id="fc6-own" data-testid="fc6-input" />
          </div>
          <div *kpFieldError data-testid="fc6-error"></div>
        </div>
        <div kpField [kpId]="'fc7'" [name]="'at'" [validationMode]="'onBlur'" data-testid="fc7">
          <label kpFieldLabel data-testid="fc7-label">At</label>
          <div
            kpTimeField
            [required]="true"
            [locale]="'en-US'"
            class="date-field"
            data-testid="fc7-time"
          >
            <span
              *kpTimeFieldSegments="let segment"
              kpTimeFieldSegment
              [segment]="segment"
              [attr.data-testid]="'fc7-' + segment.type + '-' + segment.index"
            ></span>
            <input kpTimeFieldInput />
          </div>
          <div *kpFieldError data-testid="fc7-error"></div>
        </div>
        <!-- Controls that mark every part of theirs with the field's state: filled and invalid. -->
        <div kpField [kpId]="'fc8'" [name]="'score'" [invalid]="true" data-testid="fc8">
          <div
            kpRating
            [kpId]="'fc8r'"
            [defaultValue]="2"
            aria-label="Stars"
            class="rating"
            data-testid="fc8-rating"
          >
            <span
              *kpRatingItems="let star"
              kpRatingItem
              [place]="star"
              class="star"
              [attr.data-testid]="'fc8-' + star"
              >★</span
            >
          </div>
        </div>
        <div kpField [kpId]="'fc9'" [name]="'labels'" [invalid]="true" data-testid="fc9">
          <div
            kpTagsInput
            [kpId]="'fc9t'"
            [defaultValue]="['red']"
            class="tags"
            data-testid="fc9-tags"
          >
            <div kpTagsInputList class="item" aria-label="Tags" data-testid="fc9-list">
              <span
                *kpTagsInputItems="let entry"
                kpTagsInputItem
                [entry]="entry"
                class="tag"
                data-testid="fc9-item"
              >
                <span kpTagsInputItemText data-testid="fc9-text"></span>
              </span>
            </div>
            <input kpTagsInputInput aria-label="Add a tag" data-testid="fc9-input" />
          </div>
        </div>
        <div kpField [kpId]="'fc10'" [name]="'uploads'" [invalid]="true" data-testid="fc10">
          <div kpFileUpload [kpId]="'fc10u'" class="upload" data-testid="fc10-upload">
            <button kpFileUploadTrigger data-testid="fc10-trigger">Browse</button>
          </div>
        </div>
        <div kpField [kpId]="'fc11'" [name]="'shade'" [invalid]="true" data-testid="fc11">
          <div
            kpColorPicker
            [kpId]="'fc11p'"
            [defaultValue]="'#336699'"
            class="item"
            data-testid="fc11-picker"
          >
            <div kpColorPickerSwatch class="swatch" data-testid="fc11-swatch"></div>
            <span kpColorPickerValueText data-testid="fc11-text"></span>
          </div>
        </div>
      </section>
      <section data-fixture="checkbox-group">
        <form data-testid="cg1-form">
          <div
            kpCheckboxGroup
            [kpId]="'cg1'"
            [(value)]="toppings"
            [allValues]="toppingValues"
            class="bar"
            data-testid="cg1"
          >
            <span
              kpCheckbox
              [parent]="true"
              [kpId]="'cg1-all-input'"
              class="box"
              aria-label="All"
              data-testid="cg1-all"
            >
              <span *kpCheckboxIndicator class="mark">✓</span>
            </span>
            @for (each of toppingValues; track each) {
              <span
                kpCheckbox
                [kpId]="'cg1-' + each + '-input'"
                [name]="'topping'"
                [value]="each"
                class="box"
                [attr.aria-label]="each"
                [attr.data-testid]="'cg1-' + each"
              >
                <span *kpCheckboxIndicator class="mark">✓</span>
              </span>
            }
          </div>
          <button type="reset" data-testid="cg1-reset">Reset</button>
        </form>
        <output data-testid="cg1-output">{{ toppings()?.join(",") }}</output>
        <div kpField [kpId]="'cg2'" [name]="'extras'" data-testid="cg2">
          <label kpFieldLabel data-testid="cg2-label">Extras</label>
          <div kpCheckboxGroup [defaultValue]="['napkins']" class="bar" data-testid="cg2-group">
            @for (each of extras; track each) {
              <span
                kpCheckbox
                [kpId]="'cg2-' + each + '-input'"
                [value]="each"
                class="box"
                [attr.aria-label]="each"
                [attr.data-testid]="'cg2-' + each"
              >
                <span *kpCheckboxIndicator class="mark">✓</span>
              </span>
            }
          </div>
        </div>
      </section>
      <section data-fixture="read-only">
        <div kpSlider [kpId]="'ro1'" [defaultValue]="40" [readOnly]="true" data-testid="ro1">
          <div kpSliderControl class="slider" data-testid="ro1-control">
            <div kpSliderTrack class="slider-track">
              <div kpSliderIndicator class="fill"></div>
              <div kpSliderThumb class="thumb" aria-label="Level" data-testid="ro1-thumb"></div>
            </div>
          </div>
        </div>
        <ng-container kpSelect [kpId]="'ro2'" [defaultValue]="'Banana'" [readOnly]="true">
          <button kpSelectTrigger data-testid="ro2-trigger">
            <span kpSelectValue data-testid="ro2-value"></span>
          </button>
          <ng-template kpSelectPortal>
            <div kpSelectPositioner [sideOffset]="4">
              <div kpSelectPopup class="popup" data-testid="ro2-popup">
                @for (each of lockedFruits; track each) {
                  <div kpSelectItem [value]="each" class="item" [attr.data-testid]="'ro2-' + each">
                    <span kpSelectItemText>{{ each }}</span>
                  </div>
                }
              </div>
            </div>
          </ng-template>
        </ng-container>
      </section>
      <section data-fixture="direction">
        <button
          type="button"
          data-testid="dir-turn"
          (click)="reading.set(reading() === 'rtl' ? 'ltr' : 'rtl')"
        >
          Turn
        </button>
        <div [kpDirection]="reading()" [attr.dir]="reading()" data-testid="dir-box">
          <div kpTabs [kpId]="'dt1'" [defaultValue]="'one'" data-testid="dt1">
            <div kpTabsList class="tabs" data-testid="dt1-list">
              <button kpTabsTab [value]="'one'" data-testid="dt1-one">One</button>
              <button kpTabsTab [value]="'two'" data-testid="dt1-two">Two</button>
            </div>
            <div *kpTabsPanel="'one'">First</div>
            <div *kpTabsPanel="'two'">Second</div>
          </div>
          <div kpSlider [kpId]="'ds1'" [defaultValue]="40" data-testid="ds1">
            <div kpSliderControl class="slider" data-testid="ds1-control">
              <div kpSliderTrack class="slider-track">
                <div kpSliderIndicator class="fill"></div>
                <div kpSliderThumb class="thumb" aria-label="Volume" data-testid="ds1-thumb"></div>
              </div>
            </div>
          </div>
          <ng-container kpPopover [kpId]="'dp1'">
            <button kpPopoverTrigger data-testid="dp1-trigger">Open popover</button>
            <ng-template kpPopoverPortal>
              <div
                kpPopoverPositioner
                [sideOffset]="8"
                [align]="'start'"
                data-testid="dp1-positioner"
              >
                <div kpPopoverPopup class="popup" data-testid="dp1-popup">
                  <h2 kpPopoverTitle>Notifications</h2>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <button type="button" data-testid="dd1-open" (click)="dirDialog.set(true)">
            Open dialog
          </button>
          <ng-container kpDialog [kpId]="'dd1'" [(open)]="dirDialog">
            <ng-template kpDialogPortal>
              <div kpDialogPopup class="dialog" data-testid="dd1-popup">
                <h2 kpDialogTitle>Settings</h2>
                <button kpDialogClose data-testid="dd1-close">Close</button>
              </div>
            </ng-template>
          </ng-container>
        </div>
      </section>

      <section data-fixture="placing">
        <div dir="rtl" data-testid="pl1-box">
          <ng-container kpPopover [kpId]="'pl1'">
            <button kpPopoverTrigger data-testid="pl1-trigger">Beside</button>
            <ng-template kpPopoverPortal>
              <div
                kpPopoverPositioner
                [side]="'inline-end'"
                [sideOffset]="8"
                data-testid="pl1-positioner"
              >
                <div kpPopoverPopup class="popup" data-testid="pl1-popup">
                  <h2 kpPopoverTitle>Beside</h2>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div class="bar">
          <ng-container kpPopover [kpId]="'pl2'">
            <button kpPopoverTrigger data-testid="pl2-trigger">Anchored</button>
            <span #firstAnchor id="pl2-first" class="anchor" data-testid="pl2-first">First</span>
            <span #secondAnchor id="pl2-second" class="anchor" data-testid="pl2-second"
              >Second</span
            >
            <ng-template kpPopoverPortal>
              <div
                kpPopoverPositioner
                [anchor]="moved() ? secondAnchor : firstAnchor"
                [align]="'start'"
                [sideOffset]="4"
                data-testid="pl2-positioner"
              >
                <div kpPopoverPopup class="popup" data-testid="pl2-popup">
                  <h2 kpPopoverTitle>Anchored</h2>
                  <button type="button" data-testid="pl2-move" (click)="moved.set(!moved())">
                    Move
                  </button>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div class="bar">
          <ng-container kpCombobox [kpId]="'pl3'" [(value)]="sought">
            <button kpComboboxTrigger data-testid="pl3-trigger">Pick a fruit</button>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="pl3-positioner">
                <div
                  kpComboboxPopup
                  class="popup"
                  aria-label="Pick a fruit"
                  data-testid="pl3-popup"
                >
                  <input
                    kpComboboxInput
                    class="search"
                    aria-label="Search fruits"
                    data-testid="pl3-input"
                  />
                  <div kpComboboxList aria-label="Fruits" data-testid="pl3-list">
                    @for (each of fruits; track each) {
                      <div
                        kpComboboxItem
                        [value]="each"
                        [kpId]="'pl3-' + each"
                        class="item"
                        [attr.data-testid]="'pl3-' + each"
                      >
                        {{ each }}
                      </div>
                    }
                  </div>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <output data-testid="pl3-output">{{ sought() ?? "none" }}</output>
        </div>
      </section>
      <section data-fixture="popover-more">
        <div class="bar">
          <ng-container kpPopover [kpId]="'pm1'" [modal]="true">
            <button kpPopoverTrigger data-testid="pm1-trigger">Modal popover</button>
            <ng-template kpPopoverPortal>
              <div kpPopoverBackdrop class="backdrop" data-testid="pm1-backdrop"></div>
              <div
                kpPopoverPositioner
                [sideOffset]="8"
                [arrowPadding]="8"
                [sticky]="true"
                data-testid="pm1-positioner"
              >
                <div kpPopoverPopup class="popup pointed" data-testid="pm1-popup">
                  <div kpPopoverArrow class="arrow" data-testid="pm1-arrow"></div>
                  <h2 kpPopoverTitle>Modal</h2>
                  <button type="button" data-testid="pm1-first">First</button>
                  <button kpPopoverClose data-testid="pm1-close">Close</button>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpPopover [kpId]="'pm2'" [modal]="'trap-focus'">
            <button kpPopoverTrigger [openOnHover]="true" [delay]="50" data-testid="pm2-trigger">
              Hover popover
            </button>
            <ng-template kpPopoverPortal>
              <div kpPopoverPositioner [sideOffset]="8" data-testid="pm2-positioner">
                <div kpPopoverPopup class="popup" data-testid="pm2-popup">
                  <h2 kpPopoverTitle>Hovered</h2>
                  <button type="button" data-testid="pm2-first">First</button>
                  <button kpPopoverClose data-testid="pm2-close">Close</button>
                </div>
              </div>
            </ng-template>
          </ng-container>
          <ng-container kpPopover [kpId]="'pm3'">
            <button kpPopoverTrigger data-testid="pm3-trigger">Placed popover</button>
            <ng-template kpPopoverPortal>
              <div
                kpPopoverPositioner
                [side]="'top'"
                [align]="'start'"
                [positionMethod]="'fixed'"
                [sideOffset]="anchorHigh"
                [collisionPadding]="{ left: 12, right: 12 }"
                [collisionAvoidance]="{ side: 'none' }"
                data-testid="pm3-positioner"
              >
                <div kpPopoverPopup class="popup" aria-label="Placed" data-testid="pm3-popup">
                  Placed
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
      </section>
      <section data-fixture="combobox-data">
        <div class="bar">
          <ng-container
            kpCombobox
            [kpId]="'cd1'"
            [items]="pantry"
            [autoHighlight]="true"
            (inputValueChanged)="looked.set($event.value)"
          >
            <button kpComboboxTrigger data-testid="cd1-trigger">
              <span kpComboboxValue [placeholder]="'Pick one'" data-testid="cd1-value"></span>
            </button>
            <div kpComboboxStatus data-testid="cd1-status">{{ pantryLeft(looked()) }}</div>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="cd1-positioner">
                <div kpComboboxPopup class="popup" aria-label="Pantry" data-testid="cd1-popup">
                  <input
                    kpComboboxInput
                    class="search"
                    aria-label="Search the pantry"
                    data-testid="cd1-input"
                  />
                  <div kpComboboxList aria-label="Pantry" data-testid="cd1-list">
                    <ng-container *kpComboboxCollection="let group">
                      <div
                        kpComboboxGroup
                        [kpId]="'cd1-g-' + group.label"
                        [attr.data-testid]="'cd1-g-' + group.label"
                      >
                        <div kpComboboxGroupLabel>{{ group.label }}</div>
                        <ng-container *kpComboboxCollection="let item of group">
                          <div
                            kpComboboxItem
                            [value]="item.value"
                            [kpId]="'cd1-' + item.key"
                            [disabled]="item.disabled"
                            class="item"
                            [attr.data-testid]="'cd1-' + item.key"
                          >
                            {{ item.label }}
                          </div>
                        </ng-container>
                      </div>
                    </ng-container>
                  </div>
                  <div *kpComboboxEmpty data-testid="cd1-empty">Nothing in the pantry</div>
                </div>
              </div>
            </ng-template>
          </ng-container>
        </div>
        <div class="bar">
          <ng-container
            kpCombobox
            [kpId]="'cd2'"
            [name]="'berry'"
            [items]="berries"
            [defaultValue]="'cherry'"
            [readOnly]="sealed()"
            [autoHighlight]="true"
          >
            <input kpComboboxInput aria-label="Berry" data-testid="cd2-input" />
            <button *kpComboboxClear aria-label="Clear the berry" data-testid="cd2-clear">×</button>
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="cd2-positioner">
                <div kpComboboxPopup class="popup" aria-label="Berries" data-testid="cd2-popup">
                  <ng-container *kpComboboxCollection="let item">
                    <div
                      kpComboboxItem
                      [value]="item.value"
                      [kpId]="'cd2-' + item.key"
                      class="item"
                      [attr.data-testid]="'cd2-' + item.key"
                    >
                      {{ item.label }}
                    </div>
                  </ng-container>
                  <div *kpComboboxEmpty data-testid="cd2-empty">No berry</div>
                </div>
              </div>
            </ng-template>
            <input kpComboboxHiddenInput />
          </ng-container>
          <button type="button" data-testid="cd2-unlock" (click)="sealed.set(false)">Unlock</button>
        </div>
        <form class="bar" data-testid="cd3-form">
          <ng-container
            kpCombobox
            [kpId]="'cd3'"
            [name]="'city'"
            [defaultValue]="cities[2]"
            [itemToStringLabel]="cityName"
            [itemToStringValue]="cityCode"
            [autoHighlight]="true"
          >
            <input kpComboboxInput aria-label="City" data-testid="cd3-input" />
            <ng-template kpComboboxPortal>
              <div kpComboboxPositioner [sideOffset]="4" data-testid="cd3-positioner">
                <div kpComboboxPopup class="popup" aria-label="Cities" data-testid="cd3-popup">
                  @for (each of cities; track each.code) {
                    <div
                      kpComboboxItem
                      [value]="each"
                      [kpId]="'cd3-' + each.code"
                      class="item"
                      [attr.data-testid]="'cd3-' + each.code"
                    >
                      {{ each.name }}
                    </div>
                  }
                </div>
              </div>
            </ng-template>
            <input kpComboboxHiddenInput />
          </ng-container>
        </form>
      </section>
      <section data-fixture="editing">
        <form class="editing" data-testid="ef1-form">
          <div class="item">
            <div
              kpRating
              [kpId]="'rt1'"
              [name]="'stars'"
              [defaultValue]="2"
              [allowHalf]="true"
              aria-label="Stars"
              class="rating"
              data-testid="rt1"
              [labels]="starWords"
              (valueChanged)="stars.set('' + $event.value)"
            >
              <span
                *kpRatingItems="let star"
                kpRatingItem
                [place]="star"
                class="star"
                [attr.data-testid]="'rt1-' + star"
                >★</span
              >
            </div>
            <output form="" data-testid="rt1-output">{{ stars() }}</output>
          </div>
          <div
            kpSteps
            [kpId]="'st1'"
            [linear]="true"
            class="steps"
            data-testid="st1"
            (stepChanged)="stepped.set('' + $event.step)"
          >
            <div kpStepsList class="item" aria-label="Sign up" data-testid="st1-list">
              @for (each of steps; track each; let index = $index) {
                <div
                  kpStepsItem
                  [index]="index"
                  class="item"
                  [attr.data-testid]="'st1-item-' + index"
                >
                  <button kpStepsTrigger [attr.data-testid]="'st1-trigger-' + index">
                    <span
                      kpStepsIndicator
                      class="step-mark"
                      [attr.data-testid]="'st1-indicator-' + index"
                      >{{ index + 1 }}</span
                    >{{ each }}
                  </button>
                  <div
                    kpStepsSeparator
                    class="step-line"
                    [attr.data-testid]="'st1-separator-' + index"
                  ></div>
                </div>
              }
            </div>
            @for (each of steps; track each; let index = $index) {
              <div kpStepsContent [index]="index" [attr.data-testid]="'st1-content-' + index">
                {{ each }} details
              </div>
            }
            <div kpStepsCompleted data-testid="st1-completed">All done</div>
            <div class="item">
              <button kpStepsPrevious data-testid="st1-previous">Back</button>
              <button kpStepsNext data-testid="st1-next">Next</button>
              <output form="" data-testid="st1-output">{{ stepped() }}</output>
            </div>
          </div>
          <div
            kpEditable
            [kpId]="'ed1'"
            [name]="'title'"
            [defaultValue]="'Apollo'"
            [placeholder]="'Untitled'"
            class="item"
            data-testid="ed1"
            (valueChanged)="titled.set($event.value)"
          >
            <span kpEditablePreview class="editable-preview" data-testid="ed1-preview"></span>
            <input kpEditableInput id="ed1-entry" aria-label="Title" data-testid="ed1-input" />
            <button kpEditableEditTrigger data-testid="ed1-edit">Edit</button>
            <button kpEditableSubmitTrigger data-testid="ed1-submit">Save</button>
            <button kpEditableCancelTrigger data-testid="ed1-cancel">Cancel</button>
            <output form="" data-testid="ed1-output">{{ titled() }}</output>
          </div>
          <div
            kpPasswordInput
            class="item"
            data-testid="pw1"
            (visibleChanged)="revealed.set('' + $event.visible)"
          >
            <input
              kpPasswordInputInput
              id="pw1-input"
              name="secret"
              aria-label="Password"
              autocomplete="current-password"
              data-testid="pw1-input"
            />
            <button kpPasswordInputToggle data-testid="pw1-toggle">
              <span
                kpPasswordInputIndicator
                #eye="kpPasswordInputIndicator"
                class="eye"
                data-testid="pw1-indicator"
                >{{ eye.state().visible ? "shown" : "hidden" }}</span
              >
            </button>
            <output form="" data-testid="pw1-output">{{ revealed() }}</output>
          </div>
          <button type="reset" data-testid="ef1-reset">Reset</button>
        </form>
      </section>
      <section data-fixture="tagging">
        <form class="editing" data-testid="tf1-form">
          <div
            kpTagsInput
            [kpId]="'ti1'"
            [name]="'colors'"
            [defaultValue]="colors"
            [max]="4"
            class="tags"
            data-testid="ti1"
            [labels]="tagWords"
            (valueChanged)="tagged.set($event.value.join(','))"
            (valueInvalid)="refused.set($event.text + ':' + $event.reason)"
          >
            <div kpTagsInputList class="item" aria-label="Colors" data-testid="ti1-list">
              <span
                *kpTagsInputItems="let entry"
                kpTagsInputItem
                [entry]="entry"
                class="tag"
                [attr.data-testid]="'ti1-item-' + entry.value"
              >
                <span kpTagsInputItemText [attr.data-testid]="'ti1-text-' + entry.value"></span>
                <input kpTagsInputItemInput [attr.data-testid]="'ti1-edit-' + entry.value" />
                <button kpTagsInputItemRemove [attr.data-testid]="'ti1-remove-' + entry.value">
                  ×
                </button>
              </span>
            </div>
            <input
              kpTagsInputInput
              id="ti1-entry"
              aria-label="Add a color"
              data-testid="ti1-input"
            />
            <button kpTagsInputClear data-testid="ti1-clear">Clear</button>
            <output form="" data-testid="ti1-output">{{ tagged() }}</output>
            <output form="" data-testid="ti1-refused">{{ refused() }}</output>
          </div>
          <div
            kpFileUpload
            [kpId]="'fu1'"
            [name]="'docs'"
            [multiple]="true"
            [accept]="'.txt'"
            [maxFiles]="2"
            class="upload"
            data-testid="fu1"
            [labels]="fileWords"
            (filesChanged)="uploaded.set(fileNames($event.files))"
            (filesRejected)="turnedAway.set(rejections($event))"
          >
            <div
              kpFileUploadDropzone
              class="dropzone"
              aria-label="Documents"
              data-testid="fu1-dropzone"
            >
              <button kpFileUploadTrigger data-testid="fu1-trigger">Browse</button>
            </div>
            <ul kpFileUploadList class="files" data-testid="fu1-list">
              <li
                *kpFileUploadItems="let entry"
                kpFileUploadItem
                [entry]="entry"
                class="item"
                [attr.data-testid]="'fu1-item-' + entry.file.name"
              >
                <span
                  kpFileUploadItemName
                  [attr.data-testid]="'fu1-name-' + entry.file.name"
                ></span>
                <span
                  kpFileUploadItemSize
                  [locale]="'en'"
                  [attr.data-testid]="'fu1-size-' + entry.file.name"
                ></span>
                <button kpFileUploadItemRemove [attr.data-testid]="'fu1-remove-' + entry.file.name">
                  ×
                </button>
              </li>
            </ul>
            <button kpFileUploadClear data-testid="fu1-clear">Clear</button>
            <output form="" data-testid="fu1-output">{{ uploaded() }}</output>
            <output form="" data-testid="fu1-rejected">{{ turnedAway() }}</output>
          </div>
          <div class="item">
            <div
              kpTimeField
              [kpId]="'tm1'"
              [name]="'at'"
              [locale]="'en-US'"
              [defaultValue]="'09:30'"
              aria-label="Time"
              class="date-field"
              data-testid="tm1"
              (valueChanged)="timed.set('' + $event.value)"
            >
              <span
                *kpTimeFieldSegments="let segment"
                kpTimeFieldSegment
                [segment]="segment"
                [attr.data-testid]="'tm1-' + segment.type + '-' + segment.index"
              ></span>
              <input kpTimeFieldInput />
            </div>
            <output form="" data-testid="tm1-output">{{ timed() }}</output>
          </div>
          <button type="reset" data-testid="tf1-reset">Reset</button>
        </form>
      </section>
      <section data-fixture="exploring">
        <div class="item">
          <div
            kpTree
            [kpId]="'tr1'"
            aria-label="Files"
            [defaultExpandedValue]="treeOpen"
            [defaultSelectedValue]="treeChosen"
            class="tree"
            data-testid="tr1"
            (expandedChanged)="opened.set($event.value.join(','))"
            (selectedChanged)="picks.set($event.value.join(','))"
          >
            <div kpTreeItem [value]="'docs'" [branch]="true" data-testid="tr1-docs">
              <div kpTreeItemRow class="tree-row" data-testid="tr1-docs-row">
                <span kpTreeItemIndicator class="tree-mark" data-testid="tr1-docs-mark">›</span>
                <span kpTreeItemText data-testid="tr1-docs-text">Documents</span>
              </div>
              <div *kpTreeGroup class="tree-group" data-testid="tr1-docs-group">
                <div kpTreeItem [value]="'work'" [branch]="true" data-testid="tr1-work">
                  <div kpTreeItemRow class="tree-row">
                    <span kpTreeItemIndicator class="tree-mark" data-testid="tr1-work-mark">›</span>
                    <span kpTreeItemText>Work</span>
                  </div>
                  <div *kpTreeGroup class="tree-group" data-testid="tr1-work-group">
                    <div kpTreeItem [value]="'report'" data-testid="tr1-report">
                      <div kpTreeItemRow class="tree-row">
                        <span kpTreeItemText>Report</span>
                      </div>
                    </div>
                    <div kpTreeItem [value]="'budget'" data-testid="tr1-budget">
                      <div kpTreeItemRow class="tree-row">
                        <span kpTreeItemText>Budget</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div kpTreeItem [value]="'letter'" data-testid="tr1-letter">
                  <div kpTreeItemRow class="tree-row">
                    <span kpTreeItemText>Letter</span>
                  </div>
                </div>
                <div kpTreeItem [value]="'old'" [disabled]="true" data-testid="tr1-old">
                  <div kpTreeItemRow class="tree-row">
                    <span kpTreeItemText>Old letter</span>
                  </div>
                </div>
              </div>
            </div>
            <div kpTreeItem [value]="'music'" [branch]="true" data-testid="tr1-music">
              <div kpTreeItemRow class="tree-row">
                <span kpTreeItemIndicator class="tree-mark" data-testid="tr1-music-mark">›</span>
                <span kpTreeItemText>Music</span>
              </div>
              <div *kpTreeGroup class="tree-group" data-testid="tr1-music-group">
                <div kpTreeItem [value]="'song'" data-testid="tr1-song">
                  <div kpTreeItemRow class="tree-row">
                    <span kpTreeItemText>Song</span>
                  </div>
                </div>
              </div>
            </div>
            <div kpTreeItem [value]="'notes'" data-testid="tr1-notes">
              <div kpTreeItemRow class="tree-row">
                <span kpTreeItemText>Notes</span>
              </div>
            </div>
          </div>
          <output form="" data-testid="tr1-expanded">{{ opened() }}</output>
          <output form="" data-testid="tr1-selected">{{ picks() }}</output>
        </div>
        <form class="editing" data-testid="pk1-form">
          <div
            kpColorPicker
            [kpId]="'pk1'"
            [name]="'color'"
            [defaultValue]="'#ff0000'"
            [alpha]="true"
            class="color-picker"
            data-testid="pk1"
            [labels]="colorWords"
            (valueChanged)="hue.set($event.value)"
            (valueCommitted)="kept.set($event.value)"
            (formatChanged)="written.set($event.format)"
          >
            <div kpColorPickerArea class="color-area" data-testid="pk1-area">
              <div
                kpColorPickerAreaThumb
                class="color-thumb"
                aria-label="Colour"
                data-testid="pk1-area-thumb"
              ></div>
            </div>
            <div kpColorPickerChannelSlider [channel]="'hue'" class="slider" data-testid="pk1-hue">
              <div kpColorPickerChannelSliderTrack class="slider-track" data-testid="pk1-hue-track">
                <div
                  kpColorPickerChannelSliderThumb
                  class="thumb"
                  aria-label="Hue"
                  data-testid="pk1-hue-thumb"
                ></div>
              </div>
            </div>
            <div
              kpColorPickerChannelSlider
              [channel]="'alpha'"
              class="slider"
              data-testid="pk1-alpha"
            >
              <div
                kpColorPickerChannelSliderTrack
                class="slider-track"
                data-testid="pk1-alpha-track"
              >
                <div
                  kpColorPickerChannelSliderThumb
                  class="thumb"
                  aria-label="Alpha"
                  data-testid="pk1-alpha-thumb"
                ></div>
              </div>
            </div>
            <div class="item">
              <div kpColorPickerSwatch class="swatch" data-testid="pk1-swatch"></div>
              <input
                kpColorPickerChannelInput
                [channel]="'hex'"
                aria-label="Hex"
                data-testid="pk1-hex"
              />
              <button
                kpColorPickerSwatchTrigger
                [value]="'#0000ff'"
                aria-label="Blue"
                class="swatch"
                data-testid="pk1-blue"
              ></button>
              <button
                kpColorPickerSwatchTrigger
                [value]="'#00800080'"
                aria-label="Green"
                class="swatch"
                data-testid="pk1-green"
              ></button>
            </div>
            <div class="item">
              <span kpColorPickerValueText data-testid="pk1-text"></span>
              <button kpColorPickerFormatTrigger data-testid="pk1-format"></button>
            </div>
          </div>
          <div class="item">
            <output form="" data-testid="pk1-output">{{ hue() }}</output>
            <output form="" data-testid="pk1-committed">{{ kept() }}</output>
            <output form="" data-testid="pk1-written">{{ written() }}</output>
          </div>
          <button type="reset" data-testid="pk1-reset">Reset</button>
        </form>
        <div class="item">
          <button type="button" data-testid="tu1-open" (click)="touring.set(true)">Tour</button>
          <output form="" data-testid="tu1-output">{{ touring() }}</output>
          <output form="" data-testid="tu1-step">{{ toured() }}</output>
        </div>
        <ng-container
          kpTour
          [kpId]="'tu1'"
          [steps]="tour"
          [(open)]="touring"
          (stepChanged)="toured.set('' + $event.step)"
        >
          <ng-container *kpTourPortal>
            <div kpTourSpotlight class="spotlight" data-testid="tu1-spotlight"></div>
            <div kpTourPositioner [sideOffset]="8" data-testid="tu1-positioner">
              <div *kpTourPopup="let shown" class="tour-popup" data-testid="tu1-popup">
                <div kpTourArrow class="arrow" data-testid="tu1-arrow"></div>
                <h2 kpTourTitle class="tour-title" data-testid="tu1-title">{{ titleOf(shown) }}</h2>
                <p kpTourDescription data-testid="tu1-description">{{ bodyOf(shown) }}</p>
                <div class="item">
                  <span data-testid="tu1-count">{{ shown.current }} of {{ shown.total }}</span>
                  <button kpTourPrevious data-testid="tu1-previous">Back</button>
                  <button kpTourNext data-testid="tu1-next">{{ nextOf(shown) }}</button>
                  <button kpTourClose data-testid="tu1-close">Skip</button>
                </div>
              </div>
            </div>
          </ng-container>
        </ng-container>
      </section>
      <section data-fixture="segmented">
        <form class="editing" data-testid="sg1-form">
          <div class="item">
            <div
              kpSegmentedControl
              [kpId]="'sg1'"
              [name]="'view'"
              [defaultValue]="'list'"
              aria-label="View"
              class="segmented"
              data-testid="sg1"
              (valueChanged)="viewed.set('' + $event.value)"
            >
              <span kpSegmentedControlIndicator class="segment-mark" data-testid="sg1-mark"></span>
              <span kpSegmentedControlItem [value]="'list'" class="segment" data-testid="sg1-list"
                >List</span
              >
              <span kpSegmentedControlItem [value]="'grid'" class="segment" data-testid="sg1-grid"
                >Grid</span
              >
              <span
                kpSegmentedControlItem
                [value]="'board'"
                [disabled]="true"
                class="segment"
                data-testid="sg1-board"
                >Board</span
              >
              <span kpSegmentedControlItem [value]="'table'" class="segment" data-testid="sg1-table"
                >Table</span
              >
            </div>
            <output form="" data-testid="sg1-output">{{ viewed() }}</output>
          </div>
          <button type="reset" data-testid="sg1-reset">Reset</button>
        </form>
        <div class="item">
          <div
            kpSegmentedControl
            [kpId]="'sg2'"
            [(value)]="alignment"
            [orientation]="'vertical'"
            [loopFocus]="false"
            aria-label="Align"
            class="segmented"
            data-testid="sg2"
          >
            <span kpSegmentedControlIndicator class="segment-mark" data-testid="sg2-mark"></span>
            <span kpSegmentedControlItem [value]="'top'" class="segment" data-testid="sg2-top"
              >Top</span
            >
            <span kpSegmentedControlItem [value]="'middle'" class="segment" data-testid="sg2-middle"
              >Middle</span
            >
            <span kpSegmentedControlItem [value]="'bottom'" class="segment" data-testid="sg2-bottom"
              >Bottom</span
            >
          </div>
          <output form="" data-testid="sg2-output">{{ alignment() }}</output>
          <button type="button" data-testid="sg2-set" (click)="alignment.set('bottom')">
            To the bottom
          </button>
        </div>
        <form kpForm (formSubmit)="density.set(json($event.values))" data-testid="sg3-form">
          <div kpField [kpId]="'sg3-field'" [name]="'density'" data-testid="sg3-field">
            <label kpFieldLabel data-testid="sg3-label">Density</label>
            <div kpSegmentedControl [required]="true" class="segmented" data-testid="sg3">
              <span kpSegmentedControlIndicator class="segment-mark" data-testid="sg3-mark"></span>
              <span
                kpSegmentedControlItem
                [value]="'compact'"
                class="segment"
                data-testid="sg3-compact"
                >Compact</span
              >
              <span kpSegmentedControlItem [value]="'roomy'" class="segment" data-testid="sg3-roomy"
                >Roomy</span
              >
            </div>
            <div *kpFieldError data-testid="sg3-error"></div>
          </div>
          <button type="submit" data-testid="sg3-submit">Send</button>
          <output form="" data-testid="sg3-sent">{{ density() }}</output>
        </form>
        <div class="item">
          <div
            kpSegmentedControl
            [kpId]="'sg4'"
            [disabled]="true"
            [defaultValue]="'light'"
            aria-label="Theme"
            class="segmented"
            data-testid="sg4"
          >
            <span kpSegmentedControlIndicator class="segment-mark" data-testid="sg4-mark"></span>
            <span kpSegmentedControlItem [value]="'light'" class="segment" data-testid="sg4-light"
              >Light</span
            >
            <span kpSegmentedControlItem [value]="'dark'" class="segment" data-testid="sg4-dark"
              >Dark</span
            >
          </div>
        </div>
        <div class="item" dir="rtl">
          <div
            kpSegmentedControl
            [kpId]="'sg5'"
            [defaultValue]="'one'"
            aria-label="Pages"
            class="segmented"
            data-testid="sg5"
          >
            <span kpSegmentedControlIndicator class="segment-mark" data-testid="sg5-mark"></span>
            <span kpSegmentedControlItem [value]="'one'" class="segment" data-testid="sg5-one"
              >One</span
            >
            <span kpSegmentedControlItem [value]="'two'" class="segment" data-testid="sg5-two"
              >Two</span
            >
            <span kpSegmentedControlItem [value]="'three'" class="segment" data-testid="sg5-three"
              >Three</span
            >
          </div>
        </div>
      </section>

      <section data-fixture="sorting">
        <ng-container kpSortableList (moved)="moveFruit($event.move, $event.details)">
          <div kpSortableListList class="sortable" aria-label="Fruit" data-testid="so1">
            @for (each of orchardOrder(); track each) {
              <div
                kpSortableListItem
                [value]="each"
                [disabled]="each === 'cherry'"
                class="sortable-item"
                [attr.data-testid]="'so1-' + each"
              >
                {{ orchard[each] }}
              </div>
            }
          </div>
          <div kpSortableListStatus class="sortable-status" data-testid="so1-status"></div>
        </ng-container>
        <div class="item">
          <output form="" data-testid="so1-order">{{ orchardOrder().join(",") }}</output>
          <output form="" data-testid="so1-moved">{{ sorted() }}</output>
        </div>
        <div dir="rtl" class="item">
          <ng-container
            kpSortableList
            [orientation]="'horizontal'"
            [handle]="true"
            [instructions]="'Space moves it'"
            [message]="stageWords"
            [labels]="stageNames"
            (moved)="moveStage($event.move)"
          >
            <div kpSortableListList class="sortable" aria-label="Stages" data-testid="so2">
              @for (stage of stages(); track stage) {
                <div
                  kpSortableListItem
                  [value]="stage"
                  [label]="stage"
                  class="sortable-item"
                  [attr.data-testid]="'so2-' + stage"
                >
                  <button
                    kpSortableListHandle
                    class="sortable-handle"
                    [attr.data-testid]="'so2-' + stage + '-handle'"
                  >
                    ⠿
                  </button>
                  <span>{{ stage }}</span>
                </div>
              }
            </div>
            <div kpSortableListStatus class="sortable-status" data-testid="so2-status"></div>
          </ng-container>
          <output form="" data-testid="so2-order">{{ stages().join(",") }}</output>
        </div>
      </section>

      <section data-fixture="grid">
        <div class="item">
          <table
            kpDataGrid
            [kpId]="'dg1'"
            aria-label="Files"
            [selectionMode]="'multiple'"
            [defaultSelectedValue]="gridChosen"
            [(sort)]="gridSort"
            (selectedChanged)="gridPicks.set($event.value.join(','))"
            class="data-grid"
            data-testid="dg1"
            [labels]="gridWords"
          >
            <thead kpDataGridHeader data-testid="dg1-head">
              <tr kpDataGridRow data-testid="dg1-head-row">
                <th kpDataGridColumnHeader data-testid="dg1-h-pick">
                  <button kpDataGridSelectAll class="grid-box" data-testid="dg1-all"></button>
                </th>
                <th
                  kpDataGridColumnHeader
                  [column]="'name'"
                  [sortable]="true"
                  data-testid="dg1-h-name"
                >
                  Name
                </th>
                <th
                  kpDataGridColumnHeader
                  [column]="'size'"
                  [sortable]="true"
                  data-testid="dg1-h-size"
                >
                  Size
                </th>
                <th kpDataGridColumnHeader data-testid="dg1-h-open">Open</th>
              </tr>
            </thead>
            <tbody kpDataGridBody data-testid="dg1-body">
              @for (file of sortedFiles(); track file.id) {
                <tr
                  kpDataGridRow
                  [value]="file.id"
                  [disabled]="file.locked"
                  [attr.data-testid]="'dg1-' + file.id"
                >
                  <td kpDataGridCell [attr.data-testid]="'dg1-' + file.id + '-pick'">
                    <button
                      kpDataGridSelectRow
                      class="grid-box"
                      [attr.data-testid]="'dg1-' + file.id + '-box'"
                    ></button>
                  </td>
                  <td kpDataGridCell [attr.data-testid]="'dg1-' + file.id + '-name'">
                    {{ file.name }}
                  </td>
                  <td kpDataGridCell [attr.data-testid]="'dg1-' + file.id + '-size'">
                    {{ file.size }} KB
                  </td>
                  <td kpDataGridCell [attr.data-testid]="'dg1-' + file.id + '-open'">
                    <button
                      type="button"
                      [attr.data-testid]="'dg1-' + file.id + '-button'"
                      (click)="gridOpened.set(file.id)"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="item">
          <output form="" data-testid="dg1-selected">{{ gridPicks() }}</output>
          <output form="" data-testid="dg1-sort">{{ sortText() }}</output>
          <output form="" data-testid="dg1-opened">{{ gridOpened() }}</output>
          <button type="button" data-testid="dg1-after">After</button>
        </div>
      </section>
      <section data-fixture="mentions">
        <ng-container
          kpTriggerMenu
          [kpId]="'mt1'"
          [triggers]="mentions"
          (openChanged)="mentionOpen.set(openSaid($event))"
          (itemSelected)="mentioned.set($event.details.trigger + $event.value)"
        >
          <textarea
            kpTriggerMenuTextarea
            aria-label="Message"
            class="mention-field"
            data-testid="mt1"
            [value]="message()"
            (input)="message.set($any($event.target).value)"
          ></textarea>
          <ng-container *kpTriggerMenuPortal>
            <div kpTriggerMenuPositioner [sideOffset]="4" data-testid="mt1-positioner">
              <div
                kpTriggerMenuPopup
                aria-label="Suggestions"
                class="popup"
                data-testid="mt1-popup"
              >
                <div *kpTriggerMenuEmpty data-testid="mt1-empty">No one found</div>
                <div
                  kpTriggerMenuGroup
                  [kpId]="'mt1-people'"
                  [trigger]="'@'"
                  data-testid="mt1-people"
                >
                  <div kpTriggerMenuGroupLabel data-testid="mt1-people-label">People</div>
                  <div
                    kpTriggerMenuItem
                    [value]="'hollis'"
                    [kpId]="'mt1-hollis'"
                    class="item"
                    data-testid="mt1-hollis"
                  >
                    Hollis Grant
                  </div>
                  <div
                    kpTriggerMenuItem
                    [value]="'ines'"
                    [kpId]="'mt1-ines'"
                    class="item"
                    data-testid="mt1-ines"
                  >
                    Inès Moreau
                  </div>
                  <div
                    kpTriggerMenuItem
                    [value]="'kofi'"
                    [kpId]="'mt1-kofi'"
                    class="item"
                    data-testid="mt1-kofi"
                  >
                    Kofi Mensah
                  </div>
                  <div
                    kpTriggerMenuItem
                    [value]="'tomasz'"
                    [disabled]="true"
                    [kpId]="'mt1-tomasz'"
                    class="item"
                    data-testid="mt1-tomasz"
                  >
                    Tomasz Wójcik
                  </div>
                </div>
                <div
                  kpTriggerMenuGroup
                  [kpId]="'mt1-commands'"
                  [trigger]="'/'"
                  data-testid="mt1-commands"
                >
                  <div kpTriggerMenuGroupLabel data-testid="mt1-commands-label">Commands</div>
                  <div
                    kpTriggerMenuItem
                    [value]="'status'"
                    [kpId]="'mt1-status'"
                    class="item"
                    data-testid="mt1-status"
                  >
                    status
                  </div>
                  <div
                    kpTriggerMenuItem
                    [value]="'clear'"
                    [kpId]="'mt1-clear'"
                    class="item"
                    data-testid="mt1-clear"
                  >
                    clear
                  </div>
                </div>
              </div>
            </div>
          </ng-container>
        </ng-container>
        <div class="item">
          <output form="" data-testid="mt1-output">{{ mentioned() }}</output>
          <output form="" data-testid="mt1-open">{{ mentionOpen() }}</output>
          <output form="" data-testid="mt1-text">{{ message() }}</output>
        </div>
        <ng-container kpTriggerMenu [kpId]="'mt2'" (itemSelected)="assigned.set($event.value)">
          <input kpTriggerMenuInput aria-label="Assignee" class="mention-field" data-testid="mt2" />
          <ng-container *kpTriggerMenuPortal>
            <div kpTriggerMenuPositioner [sideOffset]="4" data-testid="mt2-positioner">
              <div kpTriggerMenuPopup aria-label="People" class="popup" data-testid="mt2-popup">
                <div
                  kpTriggerMenuItem
                  [value]="'hollis'"
                  [kpId]="'mt2-hollis'"
                  class="item"
                  data-testid="mt2-hollis"
                >
                  Hollis Grant
                </div>
                <div
                  kpTriggerMenuItem
                  [value]="'kofi'"
                  [kpId]="'mt2-kofi'"
                  class="item"
                  data-testid="mt2-kofi"
                >
                  Kofi Mensah
                </div>
              </div>
            </div>
          </ng-container>
        </ng-container>
        <output form="" data-testid="mt2-output">{{ assigned() }}</output>
      </section>
      <section data-fixture="months">
        <form class="item" data-testid="mp1-form">
          <div kpField [kpId]="'mp1f'" [name]="'start'" data-testid="mp1-field">
            <label kpFieldLabel data-testid="mp1-label">Start month</label>
            <div
              kpMonthPicker
              [kpId]="'mp1'"
              [locale]="'en-US'"
              [required]="true"
              [defaultValue]="'2026-03-01'"
              [min]="'2025-06-01'"
              [max]="'2027-05-01'"
              [isMonthUnavailable]="noAugust"
              class="month-picker"
              data-testid="mp1"
              (valueChanged)="startMonth.set('' + $event.value)"
            >
              <button kpMonthPickerPrevious aria-label="Previous year" data-testid="mp1-previous">
                Previous
              </button>
              <div kpMonthPickerHeading data-testid="mp1-heading"></div>
              <button kpMonthPickerNext aria-label="Next year" data-testid="mp1-next">Next</button>
              <table kpMonthPickerGrid data-testid="mp1-grid">
                <tbody>
                  <tr *kpMonthPickerRows="let row">
                    @for (month of row; track month.month) {
                      <td kpMonthPickerCell [month]="month.month">
                        <button kpMonthPickerMonth [attr.data-testid]="'mp1-' + month.month">
                          {{ month.short }}
                        </button>
                      </td>
                    }
                  </tr>
                </tbody>
              </table>
              <input kpMonthPickerInput data-testid="mp1-input" />
            </div>
          </div>
          <button type="reset" data-testid="mp1-reset">Reset</button>
        </form>
        <output data-testid="mp1-output">{{ startMonth() }}</output>
        <div
          kpMonthPicker
          [kpId]="'mp2'"
          [locale]="'en-US'"
          [mode]="'range'"
          [columns]="4"
          [defaultYear]="'2026-01-01'"
          class="month-picker"
          data-testid="mp2"
          [(value)]="period"
        >
          <button kpMonthPickerPrevious aria-label="Previous year" data-testid="mp2-previous">
            Previous
          </button>
          <div kpMonthPickerHeading data-testid="mp2-heading"></div>
          <button kpMonthPickerNext aria-label="Next year" data-testid="mp2-next">Next</button>
          <table kpMonthPickerGrid data-testid="mp2-grid">
            <tbody>
              <tr *kpMonthPickerRows="let row">
                @for (month of row; track month.month) {
                  <td kpMonthPickerCell [month]="month.month">
                    <button kpMonthPickerMonth [attr.data-testid]="'mp2-' + month.month">
                      {{ month.long }}
                    </button>
                  </td>
                }
              </tr>
            </tbody>
          </table>
        </div>
        <output data-testid="mp2-output">{{ json(period()) }}</output>
      </section>
      <section data-fixture="years">
        <form class="item" data-testid="yp1-form">
          <div kpField [kpId]="'yp1f'" [name]="'born'" data-testid="yp1-field">
            <label kpFieldLabel data-testid="yp1-label">Year</label>
            <div
              kpYearPicker
              [kpId]="'yp1'"
              [locale]="'en-US'"
              [required]="true"
              [defaultValue]="'2026-01-01'"
              [min]="'2018-06-01'"
              [max]="'2040-01-01'"
              [isYearUnavailable]="no2023"
              class="year-picker"
              data-testid="yp1"
              (valueChanged)="bornYear.set('' + $event.value)"
            >
              <button kpYearPickerPrevious aria-label="Previous years" data-testid="yp1-previous">
                Previous
              </button>
              <div kpYearPickerHeading data-testid="yp1-heading"></div>
              <button kpYearPickerNext aria-label="Next years" data-testid="yp1-next">Next</button>
              <table kpYearPickerGrid data-testid="yp1-grid">
                <tbody>
                  <tr *kpYearPickerRows="let row">
                    @for (year of row; track year.year) {
                      <td kpYearPickerCell [year]="year.year">
                        <button kpYearPickerYear [attr.data-testid]="'yp1-' + year.year">
                          {{ year.label }}
                        </button>
                      </td>
                    }
                  </tr>
                </tbody>
              </table>
              <input kpYearPickerInput data-testid="yp1-input" />
            </div>
          </div>
          <button type="reset" data-testid="yp1-reset">Reset</button>
        </form>
        <output data-testid="yp1-output">{{ bornYear() }}</output>
        <div
          kpYearPicker
          [kpId]="'yp2'"
          [locale]="'en-US'"
          [mode]="'range'"
          [yearsPerPage]="10"
          [columns]="4"
          [defaultPage]="'2020-01-01'"
          class="year-picker"
          data-testid="yp2"
          [(value)]="years"
        >
          <button kpYearPickerPrevious aria-label="Previous years" data-testid="yp2-previous">
            Previous
          </button>
          <div kpYearPickerHeading data-testid="yp2-heading"></div>
          <button kpYearPickerNext aria-label="Next years" data-testid="yp2-next">Next</button>
          <table kpYearPickerGrid data-testid="yp2-grid">
            <tbody>
              <tr *kpYearPickerRows="let row">
                @for (year of row; track year.year) {
                  <td kpYearPickerCell [year]="year.year">
                    <button kpYearPickerYear [attr.data-testid]="'yp2-' + year.year">
                      {{ year.label }}
                    </button>
                  </td>
                }
              </tr>
            </tbody>
          </table>
        </div>
        <output data-testid="yp2-output">{{ json(years()) }}</output>
      </section>
    </main>
  `,
})
export class App {
  protected readonly reached = inject(Reached)
  protected readonly showHandles = signal(false)
  // The sortable lists' items, by value, and what each is called.
  protected readonly orchard: Record<string, string> = {
    apple: "Apple",
    banana: "Banana",
    cherry: "Cherry",
    damson: "Damson",
  }
  protected readonly orchardOrder = signal(Object.keys(this.orchard))
  protected readonly sorted = signal("none")
  protected readonly stages = signal(["one", "two", "three"])
  /** The second list's words for a drop; the other steps keep the default. */
  protected readonly stageWords = (step: SortableListMessage) =>
    step.type === "drop" ? `${step.label}: ${step.to + 1} / ${step.total}` : undefined

  protected moveFruit(move: SortableListMove, details: ChangeDetails): void {
    this.orchardOrder.update((now) => reordered(now, move.from, move.to))
    this.sorted.set(`${String(move.value)}:${move.from}>${move.to}:${details.source}`)
  }

  protected moveStage(move: SortableListMove): void {
    this.stages.update((now) => reordered(now, move.from, move.to))
  }
  protected readonly fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape"]
  protected readonly controlled = signal<boolean | undefined>(false)
  protected readonly fruit = signal<string | null>("Banana")
  // Labels by value: what a select names its values with before its list has been opened.
  protected readonly sizes = { s: "Small", m: "Medium", l: "Large" }
  protected readonly sizeKeys = ["s", "m", "l"] as const
  // Values that are objects: named and sent by what their caller says of them.
  protected readonly cities: City[] = [
    { code: "osl", name: "Oslo" },
    { code: "osa", name: "Osaka" },
    { code: "par", name: "Paris" },
  ]
  protected readonly cityName = (city: City) => city.name
  protected readonly cityCode = (city: City) => city.code
  protected readonly basket = signal(["Banana"])
  protected readonly action = signal("none")
  protected readonly picked = signal("none")
  protected readonly code = signal("none")
  protected readonly shares = signal("25,75")
  protected readonly slide = signal("0")
  protected readonly turning = signal(false)
  protected readonly turnings: { current: CarouselActions | null } = { current: null }
  protected readonly turnedTo = signal("")
  // Components followed from outside their parts, through their handles.
  protected readonly dialogHandle: { current: DialogActions | null } = { current: null }
  protected readonly selectHandle: { current: SelectActions<string> | null } = { current: null }
  protected readonly dialogFollowed = signal("")
  protected readonly selectFollowed = signal("")
  protected follow(): void {
    const dialog = this.dialogHandle.current
    const select = this.selectHandle.current
    if (!dialog || !select) return
    const sayDialog = (state: { open: boolean }) =>
      this.dialogFollowed.set(state.open ? "open" : "closed")
    const saySelect = (state: { open: boolean; value: string | null }) =>
      this.selectFollowed.set(`${state.open ? "open" : "closed"}, ${state.value ?? "none"}`)
    sayDialog(dialog.state())
    saySelect(select.state())
    dialog.subscribe(sayDialog)
    select.subscribe(saySelect)
  }
  protected followTurning(): void {
    const carousel = this.turnings.current
    if (!carousel) return
    this.turnedTo.set(String(carousel.state().index + 1))
    carousel.subscribe((state) => this.turnedTo.set(String(state.index + 1)))
  }
  /** What the turning carousel says of itself: on a server too, from the count it is given. */
  protected turned(state: CarouselState): string {
    const last = state.atEnd ? ", the last" : ""
    return `${state.index + 1} of ${state.count}${last}${state.playing ? ", playing" : ""}`
  }
  /** Which ways its Previous and Next go. */
  protected ways(state: CarouselState): string {
    const both = state.canPrevious && state.canNext ? " and " : ""
    return `${state.canPrevious ? "back" : ""}${both}${state.canNext ? "on" : ""}`
  }
  // A popover moved and followed from outside its parts, through its handle.
  protected readonly popoverHandle: { current: PopoverActions | null } = { current: null }
  protected readonly popoverTold = signal("")
  protected movePopover(): void {
    const handle = this.popoverHandle.current
    if (!handle) return
    handle.subscribe((state) => this.popoverTold.set(state.open ? "open" : "closed"))
    handle.open()
  }
  protected readonly toastAction = signal("")
  protected readonly drawn = signal("closed")
  // A menu and a context menu moved and followed from outside their parts, through their handles.
  protected readonly menuHandle: { current: MenuActions | null } = { current: null }
  protected readonly menuTold = signal("")
  protected moveMenu(): void {
    const handle = this.menuHandle.current
    if (!handle) return
    handle.subscribe((state) => this.menuTold.set(state.open ? "open" : "closed"))
    handle.open()
  }
  protected readonly contextMenuHandle: { current: MenuActions | null } = { current: null }
  protected readonly contextMenuTold = signal("")
  protected moveContextMenu(): void {
    const handle = this.contextMenuHandle.current
    if (!handle) return
    handle.subscribe((state) => this.contextMenuTold.set(state.open ? "open" : "closed"))
    handle.open()
  }
  protected readonly born = signal("none")
  // A combobox and an autocomplete moved and followed from outside their parts, through their handles.
  protected readonly comboboxHandle: { current: ComboboxActions<string> | null } = { current: null }
  protected readonly comboboxTold = signal("")
  protected moveCombobox(): void {
    const handle = this.comboboxHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      this.comboboxTold.set(
        `${state.open ? "open" : "closed"}, ${state.value ?? "none"}, ${state.inputValue || "empty"}`
      )
    )
    handle.open()
  }
  protected readonly autocompleteHandle: { current: AutocompleteActions | null } = { current: null }
  protected readonly autocompleteTold = signal("")
  protected moveAutocomplete(): void {
    const handle = this.autocompleteHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      this.autocompleteTold.set(`${state.open ? "open" : "closed"}, ${state.value || "empty"}`)
    )
    handle.open()
  }
  protected readonly due = signal("2026-03-14")
  protected readonly trip = signal("none")
  protected readonly reign = signal("none")
  // A range a preset gives, and a date field typed in a calendar of eras.
  protected readonly presetWeek = { start: "2026-03-09", end: "2026-03-15" }
  protected readonly japanese = new JapaneseCalendar()
  // A tooltip and a hover card moved and followed from outside their parts, through their handles.
  protected readonly tooltipHandle: { current: HoverPopupActions | null } = { current: null }
  protected readonly tooltipTold = signal("")
  protected moveTooltip(): void {
    const handle = this.tooltipHandle.current
    if (!handle) return
    handle.subscribe((state) => this.tooltipTold.set(state.open ? "open" : "closed"))
    handle.open()
  }
  protected readonly hoverCardHandle: { current: HoverPopupActions | null } = { current: null }
  protected readonly hoverCardTold = signal("")
  protected moveHoverCard(): void {
    const handle = this.hoverCardHandle.current
    if (!handle) return
    handle.subscribe((state) => this.hoverCardTold.set(state.open ? "open" : "closed"))
    handle.open()
  }
  protected readonly paged = signal("1")
  protected readonly pageWords = {
    previous: "Page précédente",
    next: "Page suivante",
    page: (page: number) => `Aller à la page ${page}`,
  }
  protected readonly stars = signal("2")
  // A navigation menu moved and followed from outside its parts, through its handle.
  protected readonly navigationHandle: { current: NavigationMenuActions<string> | null } = {
    current: null,
  }
  protected readonly navigationTold = signal("")
  protected moveNavigation(): void {
    const handle = this.navigationHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      this.navigationTold.set(`${state.open ? "open" : "closed"}, ${state.value ?? "none"}`)
    )
    handle.open("docs")
  }
  protected readonly stepped = signal("0")
  protected readonly titled = signal("Apollo")
  // A form and one of its fields checked and followed from outside, through their handles.
  protected readonly fieldHandle: { current: FieldActions | null } = { current: null }
  protected readonly fieldTold = signal("")
  protected moveField(): void {
    const handle = this.fieldHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      this.fieldTold.set(`${state.valid}, ${state.errors.length}, ${state.dirty}`)
    )
    void handle.validate()
  }
  protected readonly formHandle: { current: FormActions | null } = { current: null }
  protected readonly formTold = signal("")
  protected moveForm(): void {
    const handle = this.formHandle.current
    if (!handle) return
    handle.subscribe((state) =>
      this.formTold.set(
        `${state.valid}, ${Object.keys(state.errors).join(" ") || "none"}, ${state.dirty}`
      )
    )
    void handle.validate()
  }
  protected readonly revealed = signal("false")
  protected readonly steps = ["Account", "Profile", "Review"]
  protected readonly colors = ["red", "green"]
  protected readonly tagged = signal("red,green")
  protected readonly fileWords = { remove: (name: string) => `Retirer ${name}` }
  protected readonly pictureWords = {
    roleDescription: "carrousel",
    itemRoleDescription: "diapositive",
  }
  protected readonly starWords = {
    item: (value: number, among: number) => `${value} sur ${among}`,
  }
  protected readonly colorWords = { areaRoleDescription: "curseur 2D" }
  protected readonly stageNames = { handle: (item: string) => `Déplacer ${item}` }
  protected readonly gridWords = {
    selectAll: "Tout choisir",
    selectRow: (file: string) => `Choisir ${file}`,
  }
  protected readonly tagWords = {
    remove: (tag: string) => `Retirer ${tag}`,
    edit: (tag: string) => `Modifier ${tag}`,
  }
  protected readonly refused = signal("")
  protected readonly uploaded = signal("")
  protected readonly turnedAway = signal("")
  protected readonly timed = signal("09:30")
  protected readonly treeOpen = ["docs"]
  protected readonly treeChosen = ["letter"]
  protected readonly opened = signal("docs")
  protected readonly picks = signal("letter")
  protected readonly gridChosen = ["notes"]
  protected readonly gridSort = signal<DataGridSort | null | undefined>({
    column: "name",
    direction: "ascending",
  })
  protected readonly gridPicks = signal("notes")
  protected readonly gridOpened = signal("")
  protected readonly sortedFiles = computed(() => {
    const sort = this.gridSort()
    if (!sort) return FILES
    const way = sort.direction === "ascending" ? 1 : -1
    return [...FILES].sort((a, b) =>
      sort.column === "size" ? (a.size - b.size) * way : (a.name < b.name ? -1 : 1) * way
    )
  })
  protected readonly sortText = () => {
    const sort = this.gridSort()
    return sort ? `${sort.column} ${sort.direction}` : ""
  }
  protected readonly hue = signal("#ff0000ff")
  protected readonly kept = signal("")
  protected readonly written = signal("hex")
  protected readonly touring = signal<boolean | undefined>(false)
  protected readonly toured = signal("0")
  protected readonly viewed = signal("list")
  protected readonly alignment = signal<string | null>("top")
  protected readonly density = signal("")
  // The triggers of the trigger menu over a text area: people after `@`, commands after `/`.
  protected readonly mentions = ["@", "/"]
  // What the trigger menus' callers hold: the text area's text, and what each told.
  protected readonly message = signal("")
  protected readonly mentioned = signal("none")
  protected readonly mentionOpen = signal("closed")
  protected readonly assigned = signal("none")
  protected readonly openSaid = ({
    open,
    details,
  }: {
    open: boolean
    details: TriggerMenuChangeDetails
  }) => `${open ? "open" : "closed"} ${details.reason}`
  protected readonly tour = TOUR
  // The tour tells the step it shows as a step; what this page draws of it is its own.
  protected readonly titleOf = ({ step }: Shown) => (step as PageStep | undefined)?.title
  protected readonly bodyOf = ({ step }: Shown) => (step as PageStep | undefined)?.body
  protected readonly nextOf = ({ current, total }: Shown) => (current === total ? "Done" : "Next")
  protected readonly fileNames = (files: File[]) => files.map((each) => each.name).join(",")
  protected readonly rejections = (rejected: FileRejection[]) =>
    rejected.map((each) => `${each.file.name}:${each.reasons.join("+")}`).join(",")
  protected readonly qty = signal("5")
  protected readonly steppers = { increment: "Augmenter", decrement: "Diminuer" }
  protected readonly place = signal("")
  protected readonly ac1Lit = signal<string | null>(null)
  protected readonly named = signal("")
  protected readonly did = signal("none")
  protected readonly cm2Lit = signal<string | null>("beta")
  protected readonly cm2Ran = signal("none")
  protected readonly dated = signal("none")
  protected readonly stay = signal("none")
  // The two calendars' values, held by their caller: what it gives back must keep the days.
  protected readonly pickedDay = signal<string | null>(null)
  protected readonly pickedRange = signal<DateRange | null>(null)
  protected readonly chosenDays = signal("none")
  protected readonly shownMonth = signal<string | undefined>("2026-03-01")
  protected readonly rests = signal("0.5")
  // A conversation's rows: a message, a question that begins a turn (an anchor), its answer,
  // and the history loaded above. `grow` is what each button of the fixture adds.
  // The way the first button goes, switched by the page: the button follows it.
  protected readonly firstWay = signal<"top" | "bottom">("top")
  protected readonly chatLines = signal<Line[]>(
    Array.from({ length: 8 }, (_each, at) => ({ id: `m${at + 1}`, text: `Message ${at + 1}` }))
  )
  protected readonly chatWords = { viewport: "Discussion" }
  // The conversation's actions, written once it is in the page.
  protected readonly chatActions: { current: MessageScrollerActions | null } = { current: null }
  // A saved conversation that opens at its last question.
  protected readonly saved: Line[] = Array.from({ length: 10 }, (_each, at) => ({
    id: `s${at + 1}`,
    text: at === 1 || at === 4 ? `Question ${at + 1}` : `Message ${at + 1}`,
    anchor: at === 1 || at === 4,
  }))

  protected grow(kind: "add" | "ask" | "older", lines: Line[]): Line[] {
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

  /** Where the conversation is, as a control beside it reads it. */
  protected where(state: { atTop?: boolean | undefined; atBottom?: boolean | undefined }): string {
    if (state.atTop && state.atBottom) return "both"
    return state.atTop ? "top" : state.atBottom ? "bottom" : "middle"
  }
  // A page's toasts are made once: a long time, so a test reads them.
  protected readonly toaster = createToaster({ timeout: 600_000 })

  protected readonly upOrRight = ["up", "right"] as const
  protected addToastWithAction(): void {
    this.toaster.add({
      title: "Deleted",
      action: { label: "Undo", onAction: () => this.toastAction.set("undone") },
    })
  }
  protected readonly rounded = (sizes: number[]) => sizes.map(Math.round).join(",")
  protected readonly laidOut = signal("rs2-main:75,rs2-side:25")
  protected readonly sideSize = signal("25")
  protected readonly roundedOne = (size: number) => String(Math.round(size))
  /** The group's actions, written once it is in the page: read when a button is pressed. */
  protected readonly splitActions: { current: ResizableActions | null } = { current: null }
  protected readonly showLayout = (layout: ResizableLayout) =>
    Object.entries(layout)
      .map(([key, share]) => `${key}:${Math.round(share)}`)
      .join(",")
  protected readonly align = signal(["left"])
  protected readonly tall = signal(false)
  protected readonly rowLoaded = signal(false)
  // A picture 160 wide: a row of three is wider than its scroll area once they have loaded.
  protected readonly wide =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='40'%3E%3C/svg%3E"
  protected readonly chosen = signal(["Banana"])
  protected readonly pick = signal<string | null>(null)
  /** The item the reader is on, previewed as it moves. */
  protected readonly cb1Lit = signal<string | null>(null)
  protected readonly sought = signal<string | null>(null)
  // A combobox's items as data, in groups: the combobox filters them, and a collection draws them.
  protected readonly pantry = [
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
  protected readonly berries = [
    { value: "blackberry", label: "Blackberry" },
    { value: "blueberry", label: "Blueberry" },
    { value: "cherry", label: "Cherry" },
  ]
  protected readonly looked = signal("")
  protected readonly sealed = signal(true)
  /** The months a month picker reaches but cannot choose: every August. */
  protected readonly noAugust = (month: string) => month.endsWith("-08-01")
  protected readonly startMonth = signal("2026-03-01")
  /** The range of months, held by its caller: what it gives back must keep the months. */
  protected readonly period = signal<DateRange | null>(null)
  /** The year a year picker reaches but cannot choose. */
  protected readonly no2023 = (year: string) => year === "2023-01-01"
  protected readonly bornYear = signal("2026-01-01")
  /** The range of years, held by its caller: what it gives back must keep the years. */
  protected readonly years = signal<DateRange | null>(null)
  /** What a status says of the pantry for what was typed: how many of its items hold the text. */
  protected pantryLeft(text: string): string {
    if (text === "") return ""
    const all = this.pantry.flatMap((each) => each.items)
    return `${all.filter((each) => each.label.toLowerCase().includes(text.toLowerCase())).length} left`
  }
  protected readonly moved = signal(false)
  // A gap as tall as the anchor: what a positioner asks a function for.
  protected readonly anchorHigh: OffsetFunction = ({ anchor }) => anchor.height
  protected readonly outside = signal(0)
  protected readonly view = signal("list")
  protected readonly presses = signal(0)
  protected readonly locked = signal(false)
  protected readonly handed = signal(0)
  protected readonly asked = signal(0)
  protected readonly marks = signal(0)
  protected readonly tipOff = signal(false)
  // The other adapters give the caller the part's state; here the caller holds it.
  protected readonly layered = signal<boolean | undefined>(false)
  protected readonly count = signal(0)
  protected readonly submits = signal(0)
  protected readonly done = signal<number | null>(40)
  protected readonly tipKept = signal(true)
  protected readonly pictures = signal(false)
  protected readonly heard = signal<string>("none")
  protected readonly sent = signal("")
  protected readonly sent2 = signal("")
  protected readonly reading = signal<"ltr" | "rtl">("rtl")
  protected readonly dirDialog = signal(false)
  protected readonly rejected = signal<Record<string, string> | undefined>(undefined)
  protected readonly json = (values: unknown) => JSON.stringify(values)
  protected readonly word = (valid: boolean | null) =>
    valid === null ? "unchecked" : valid ? "valid" : "invalid"
  protected readonly taken = (value: string) => (value === "admin" ? "Taken" : null)
  protected readonly span = signal<number | readonly number[] | undefined>([20, 80])
  protected readonly low = signal(true)
  protected readonly list = (value: number | readonly number[] | undefined) =>
    typeof value === "number" ? [value] : (value ?? [])
  // A picture of one pixel, and an address that is not a picture.
  protected readonly pixel =
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
  protected readonly broken = "data:image/png;base64,AAAA"
  protected readonly alerts = signal<boolean | undefined>(false)
  protected readonly plans = ["free", "pro", "team", "max"]
  protected readonly toppingValues = ["cheese", "ham", "olives"]
  protected readonly toppings = signal<readonly string[] | undefined>(["ham"])
  protected readonly extras = ["napkins", "straw"]
  protected readonly lockedFruits = ["Apple", "Banana"]
  protected readonly commands = ["New", "Open", "Print"]
  protected readonly places = ["Oslo", "Osaka", "Paris"]
  protected readonly numbered = Array.from({ length: 20 }, (_each, at) => `Row ${at + 1}`)
  protected readonly load = ["load"]
  protected readonly first = signal(0)
  protected readonly ran = signal<unknown>("none")
  protected readonly tags = signal(["New"])
  // A list of ten thousand rows of which a window is drawn: the fixture's own few lines of
  // virtualizing, so no library's are part of what is compared.
  protected readonly firstRow = (top: number) => Math.max(0, Math.floor(top / 24) - 1)
  protected readonly rowsFrom = (first: number) =>
    Array.from({ length: 13 }, (_, at) => first + at).filter((each) => each < 10_000)
  // Brings a row into the window the element `id` scrolls, as a virtualizer's own scroll does.
  private readonly scrollToRow = (id: string, index: number) => {
    const list = document.getElementById(id)!
    const top = index * 24
    if (top < list.scrollTop) list.scrollTop = top
    else if (top + 24 > list.scrollTop + list.clientHeight)
      list.scrollTop = top + 24 - list.clientHeight
  }
  protected readonly rows = {
    count: 10_000,
    label: (index: number) => `Row ${index}`,
    indexOf: (value: unknown) => value as number,
    scrollToIndex: (index: number) => this.scrollToRow("vl1", index),
  }
  // The same ten thousand as commands, in the command list's own window.
  protected readonly runs = {
    count: 10_000,
    label: (index: number) => `Row ${index}`,
    scrollToIndex: (index: number) => this.scrollToRow("vc1-list", index),
  }
  protected readonly runFirst = signal(0)
  protected readonly runRan = signal("none")
  protected readonly sections = ["one", "two", "three", "four"]

  protected press(event: Event): void {
    this.presses.update((count) => count + 1)
    if (this.locked()) (event as Event & { preventKiranaHandler(): void }).preventKiranaHandler()
  }

  protected pressLayered(event: Event): void {
    this.handed.update((count) => count + 1)
    this.asked.update((count) => count + 1)
    if (this.locked()) (event as Event & { preventKiranaHandler(): void }).preventKiranaHandler()
  }
}
