import { avatarVocabulary } from "./avatar.vocabulary.ts"
import { buttonVocabulary } from "./button.vocabulary.ts"
import { meterVocabulary } from "./meter.vocabulary.ts"
import { progressVocabulary } from "./progress.vocabulary.ts"
import { scrollAreaVocabulary } from "./scroll-area.vocabulary.ts"
import { toggleGroupVocabulary } from "./toggle-group.vocabulary.ts"
import { toolbarVocabulary } from "./toolbar.vocabulary.ts"
import { separatorVocabulary } from "./separator.vocabulary.ts"
import { toggleVocabulary } from "./toggle.vocabulary.ts"
import { accordionVocabulary } from "./accordion.vocabulary.ts"
import { checkboxVocabulary } from "./checkbox.vocabulary.ts"
import { checkboxGroupVocabulary } from "./checkbox-group.vocabulary.ts"
import { comboboxVocabulary } from "./combobox.vocabulary.ts"
import { listboxVocabulary } from "./listbox.vocabulary.ts"
import { collapsibleVocabulary } from "./collapsible.vocabulary.ts"
import { alertDialogVocabulary, dialogVocabulary } from "./dialog.vocabulary.ts"
import { fieldVocabulary } from "./field.vocabulary.ts"
import { fieldsetVocabulary } from "./fieldset.vocabulary.ts"
import { formVocabulary } from "./form.vocabulary.ts"
import { hoverCardVocabulary } from "./hover-card.vocabulary.ts"
import { menuVocabulary } from "./menu.vocabulary.ts"
import { menubarVocabulary } from "./menubar.vocabulary.ts"
import { PRESSED, state } from "./states.ts"
import { navigationMenuVocabulary } from "./navigation-menu.vocabulary.ts"
import { otpVocabulary } from "./otp.vocabulary.ts"
import { dateFieldVocabulary } from "./date-field.vocabulary.ts"
import { inputVocabulary } from "./input.vocabulary.ts"
import { labelVocabulary } from "./label.vocabulary.ts"
import { commandVocabulary } from "./command.vocabulary.ts"
import { numberFieldVocabulary } from "./number-field.vocabulary.ts"
import { autocompleteVocabulary } from "./autocomplete.vocabulary.ts"
import { paginationVocabulary } from "./pagination.vocabulary.ts"
import { ratingVocabulary } from "./rating.vocabulary.ts"
import { stepsVocabulary } from "./steps.vocabulary.ts"
import { editableVocabulary } from "./editable.vocabulary.ts"
import { passwordInputVocabulary } from "./password-input.vocabulary.ts"
import { tagsInputVocabulary } from "./tags-input.vocabulary.ts"
import { fileUploadVocabulary } from "./file-upload.vocabulary.ts"
import { timeFieldVocabulary } from "./time-field.vocabulary.ts"
import { treeVocabulary } from "./tree.vocabulary.ts"
import { dataGridVocabulary } from "./data-grid.vocabulary.ts"
import { colorPickerVocabulary } from "./color-picker.vocabulary.ts"
import { tourVocabulary } from "./tour.vocabulary.ts"
import { triggerMenuVocabulary } from "./trigger-menu.vocabulary.ts"
import { datePickerVocabulary } from "./date-picker.vocabulary.ts"
import { yearPickerVocabulary } from "./year-picker.vocabulary.ts"
import { calendarVocabulary } from "./calendar.vocabulary.ts"
import { monthPickerVocabulary } from "./month-picker.vocabulary.ts"
import { drawerVocabulary } from "./drawer.vocabulary.ts"
import { messageScrollerVocabulary } from "./message-scroller.vocabulary.ts"
import { qrCodeVocabulary } from "./qr-code.vocabulary.ts"
import { autosizeVocabulary } from "./autosize.vocabulary.ts"
import { carouselVocabulary } from "./carousel.vocabulary.ts"
import { toastVocabulary } from "./toast.vocabulary.ts"
import { resizableVocabulary } from "./resizable.vocabulary.ts"
import { popoverVocabulary } from "./popover.vocabulary.ts"
import { radioGroupVocabulary } from "./radio-group.vocabulary.ts"
import { segmentedControlVocabulary } from "./segmented-control.vocabulary.ts"
import { selectVocabulary } from "./select.vocabulary.ts"
import { sliderVocabulary } from "./slider.vocabulary.ts"
import { sortableListVocabulary } from "./sortable-list.vocabulary.ts"
import { switchVocabulary } from "./switch.vocabulary.ts"
import { tabsVocabulary } from "./tabs.vocabulary.ts"
import { tooltipVocabulary } from "./tooltip.vocabulary.ts"

/**
 * Every component's parts with their states and CSS variables, as data. This is what
 * `@kirana-ui/vocabulary` publishes: a styling system reads it (Kirana's typed state keys,
 * Tailwind variants, a plain-CSS reference) and the conformance tests hold the parts to it.
 */
export const vocabulary = {
  accordion: accordionVocabulary,
  // An alert dialog's parts are a dialog's.
  alertDialog: alertDialogVocabulary,
  avatar: avatarVocabulary,
  button: buttonVocabulary,
  checkbox: checkboxVocabulary,
  checkboxGroup: checkboxGroupVocabulary,
  collapsible: collapsibleVocabulary,
  combobox: comboboxVocabulary,
  // A context menu's parts are a menu's, but for its trigger: an area, not a button.
  contextMenu: {
    ...menuVocabulary,
    trigger: {
      description:
        "The area a secondary press, or a long press on a touch screen, opens the menu in.",
      inside: "root",
      states: {
        popupOpen: state("data-popup-open", "Present when the menu is open."),
        pressed: PRESSED,
      },
    },
  },
  dialog: dialogVocabulary,
  field: fieldVocabulary,
  fieldset: fieldsetVocabulary,
  form: formVocabulary,
  hoverCard: hoverCardVocabulary,
  listbox: listboxVocabulary,
  menu: menuVocabulary,
  menubar: menubarVocabulary,
  meter: meterVocabulary,
  navigationMenu: navigationMenuVocabulary,
  otp: otpVocabulary,
  dateField: dateFieldVocabulary,
  input: inputVocabulary,
  label: labelVocabulary,
  command: commandVocabulary,
  numberField: numberFieldVocabulary,
  autocomplete: autocompleteVocabulary,
  pagination: paginationVocabulary,
  rating: ratingVocabulary,
  steps: stepsVocabulary,
  editable: editableVocabulary,
  passwordInput: passwordInputVocabulary,
  tagsInput: tagsInputVocabulary,
  fileUpload: fileUploadVocabulary,
  timeField: timeFieldVocabulary,
  tree: treeVocabulary,
  dataGrid: dataGridVocabulary,
  colorPicker: colorPickerVocabulary,
  tour: tourVocabulary,
  triggerMenu: triggerMenuVocabulary,
  datePicker: datePickerVocabulary,
  yearPicker: yearPickerVocabulary,
  calendar: calendarVocabulary,
  monthPicker: monthPickerVocabulary,
  drawer: drawerVocabulary,
  messageScroller: messageScrollerVocabulary,
  qrCode: qrCodeVocabulary,
  autosize: autosizeVocabulary,
  carousel: carouselVocabulary,
  toast: toastVocabulary,
  popover: popoverVocabulary,
  progress: progressVocabulary,
  radioGroup: radioGroupVocabulary,
  segmentedControl: segmentedControlVocabulary,
  resizable: resizableVocabulary,
  scrollArea: scrollAreaVocabulary,
  select: selectVocabulary,
  separator: separatorVocabulary,
  slider: sliderVocabulary,
  sortableList: sortableListVocabulary,
  switch: switchVocabulary,
  tabs: tabsVocabulary,
  toggle: toggleVocabulary,
  toggleGroup: toggleGroupVocabulary,
  toolbar: toolbarVocabulary,
  tooltip: tooltipVocabulary,
} as const

export type Vocabulary = typeof vocabulary
