// Every reason a change callback is told, with what it means: the one list each callback's own
// reasons are taken from (`callbacks` on a part's definition), the vocabulary publishes and the
// docs print. Data apart from the controllers: a page that uses a component carries none of it.
export const reasonsVocabulary = {
  // Opening and closing.
  "trigger-press":
    "Its trigger was pressed: a click, a tap, Enter or Space, an arrow key that opens a menu, a secondary or long press that opens a context menu; or a step's trigger, a pointer pressing a hover card's or a tooltip's trigger.",
  "trigger-hover": "The pointer rested on a trigger, or left it and what it opened.",
  "trigger-focus": "Keyboard focus reached a trigger that opens on focus, or left it.",
  "close-press": "A Close part was pressed.",
  "outside-press": "A press outside it.",
  "escape-key": "Escape: a popup closes, an edit is given up.",
  "focus-out":
    "Focus left it (Tab out of a menu, a list or a navigation menu), or the highlight left a submenu's trigger.",
  "sibling-open":
    "Another popup took its place: the pointer reached another tooltip's trigger, or another menu of the bar opened.",
  swipe:
    "A finger, a pen or a mouse dragged it away (a drawer, a toast, a list shown as a sheet), or to another of a drawer's snap points.",
  "window-resize": "The window changed size while a select's list lay over its trigger.",
  "ancestor-scroll": "A box around a select's trigger scrolled while its list lay over it.",
  "link-press": "A link in a navigation menu was pressed.",
  finish: "The last step's Next was pressed.",
  // Choosing.
  press: "A control of one element was pressed: a checkbox, a switch, a radio, a toggle, a tab.",
  "item-press":
    "An item was chosen: a menu's, a list's, a command's, a tree's, a trigger menu's, a page of a pagination.",
  "item-hover": "The pointer moved onto an item, which took the highlight.",
  "list-navigation":
    "Arrow keys moved through a list or across menus, or opened a list or a submenu from its trigger.",
  typeahead: "Letters typed on a closed select chose the item they begin.",
  "indicator-press": "A tree item's indicator was pressed.",
  "row-press":
    "A data grid's row was pressed: alone it is the one chosen, with Ctrl or ⌘ it is added or taken away, with Shift the rows from the last one pressed are chosen.",
  "checkbox-press": "A data grid row's checkbox was pressed.",
  "select-all-press": "A data grid's checkbox for every row was pressed.",
  "column-press": "A sortable column's header was pressed in a data grid.",
  indicator: "A carousel's indicator was pressed.",
  focus:
    "Focus reached it: a tab that is chosen as focus reaches it, an editable's preview that starts the edit.",
  initial:
    "Nothing was chosen, so the first enabled tab was; or a conversation was first measured.",
  none: "The list moved its highlight by itself: it opened, it was filtered, or the item left the page.",
  "imperative-action": "An action given through `actionsRef`, or a controller's own method.",
  // Forms.
  "form-reset": "The form it is in was reset.",
  reset: "The form a date field is in was reset.",
  "form-submit": "The form it is in was submitted: a password shown is hidden again.",
  submit: "The form was submitted.",
  // Text.
  "input-change": "Something was typed, pasted or deleted in its input.",
  "caret-move": "The caret left the text a trigger menu was following.",
  "input-clear": "Its input was emptied.",
  "input-blur": "Focus left its input, which keeps what was typed.",
  "input-submit": "Enter in an autocomplete with no suggestion taken: the text is kept as typed.",
  "input-commit": "Enter in a colour picker's input.",
  "input-reset": "Its input was written again with what is chosen.",
  "input-focus": "Its input took focus, and the first item the highlight.",
  input: "A slider thumb's own input was given a value (assistive technology, an agent).",
  "clear-press": "A Clear part was pressed.",
  "chip-remove-press":
    "A chip's remove button, or Backspace or Delete on a chip or in an empty input.",
  "item-remove-press": "An item's remove button was pressed: a tag's, a file's.",
  "item-remove-key": "Backspace or Delete took a tag away.",
  "enter-key": "Enter: an edit is kept, a tag is added.",
  blur: "Focus left an edit: an editable's input, a tag being edited, a tags input that adds on blur.",
  delimiter: "A delimiter was typed in a tags input.",
  paste: "Text or files were pasted.",
  drop: "Files were dropped.",
  pick: "Files were chosen in the browser's picker.",
  "toggle-press": "A password input's toggle was pressed.",
  "preview-press": "An editable's preview was pressed.",
  "submit-press": "An editable's Submit was pressed.",
  "cancel-press": "An editable's Cancel was pressed.",
  // Values that move.
  keyboard:
    "A key moved it: an arrow, Home, End, Page Up or Page Down; or chose with it: Space or Enter in a data grid, a sortable list's item let go.",
  drag: "It was dragged: a thumb, a handle, a colour's area, the slides, a sortable list's item.",
  "track-press": "A press on a track moved its thumb there.",
  "area-press": "A press on a colour picker's area moved its thumb there.",
  "swatch-press": "A colour picker's swatch was pressed.",
  "eye-dropper": "A colour was picked from the screen.",
  "format-change":
    "A colour picker's format button was pressed: the colour is written another way.",
  commit: "A drag or a press let go of the value.",
  "increment-press": "A number field's increment button was pressed, or held.",
  "decrement-press": "A number field's decrement button was pressed, or held.",
  wheel: "The wheel stepped a focused number field.",
  scrub: "A drag on a number field's scrub area.",
  "group-resize": "A resizable group changed size, and panels given lengths kept them.",
  // Dates and times.
  "day-press": "A day was pressed.",
  "day-deselect": "The chosen day was pressed again, and is chosen no more.",
  "month-press": "A month of a month picker was pressed.",
  "month-deselect": "The chosen month was pressed again, and is chosen no more.",
  "year-press": "A year of a year picker was pressed.",
  "year-deselect": "The chosen year was pressed again, and is chosen no more.",
  "preset-press": "A date picker's preset was pressed.",
  "go-to":
    "A calendar, a month picker or a year picker was asked to show a date (`goTo`): a date picker's value, typed.",
  step: "An arrow, Home or End stepped a part of a date or time field.",
  typed: "Digits or a letter typed into a part of a date or time field.",
  cleared: "Backspace or Delete emptied a part of a date or time field.",
  clear: "A date or time field's `clear()`.",
  // Moving on.
  next: "A Next button was pressed: a calendar's, a month or year picker's, a carousel's.",
  previous: "A Previous button was pressed: a calendar's, a month or year picker's, a carousel's.",
  "next-press": "A Next part was pressed: a pagination's, a steps', a tour's.",
  "previous-press": "A Previous part was pressed: a pagination's, a steps', a tour's.",
  "next-key": "The arrow key that goes on, in a tour.",
  "previous-key": "The arrow key that goes back, in a tour.",
  autoplay: "A carousel that plays went on by itself.",
  end: "A carousel that plays came to its last slide, and stopped.",
  scroll:
    "The person scrolled it some way of their own: a wheel, a trackpad, a scrollbar, a finger.",
  // A conversation.
  "content-change": "What a conversation holds changed, or its view changed size.",
  "button-press": "A message scroller's button was pressed.",
  "scroll-to-bottom": "A message scroller's `scrollToBottom()`, given no details.",
  "scroll-to-top": "A message scroller's `scrollToTop()`, given no details.",
  "scroll-to-item": "A message scroller's `scrollToItem()`, given no details.",
  // Toasts.
  dismiss: "`toaster.dismiss()`, given no details.",
  timeout: "A toast's time ran out.",
  "action-press": "A toast's action was pressed.",
} as const satisfies Record<string, string>

/** A reason any change callback of the library is told: a key of the vocabulary's list. */
export type ChangeReason = keyof typeof reasonsVocabulary
