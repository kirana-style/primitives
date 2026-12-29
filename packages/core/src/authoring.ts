/**
 * What the components are built from, for building one's own: the same services, with the
 * same guarantees, and nothing a component of this library uses that is not here.
 * `docs/authoring.md` builds a component from them end to end.
 *
 * The signals, `bindable`, `details`, `flag`, `mergeProps` and `bind` are in the package's
 * root entry (`@kirana-ui/core`).
 */

// A part's states and variables as data: what a design system and a test read; its callbacks'
// reasons too, which the callbacks are typed from (`ReasonOf`).
export { defineComponent } from "./part.ts"
export type {
  CallbackDefinition,
  ComponentDefinition,
  PartDefinition,
  ReasonOf,
  StateDefinition,
} from "./part.ts"
// A component's handle for `actionsRef`: its state now and a way to follow it, held while the
// component is in the page.
export { handleOf, holdHandle } from "./part.ts"
export type { Handle } from "./part.ts"
export {
  ANCHORED,
  CHECKED,
  DISABLED,
  EITHER_CHECKED,
  EITHER_FRAME,
  EITHER_OPEN,
  OPEN,
  PLACEMENT,
  TRANSITION,
  state,
  valued,
} from "./states.ts"

// In the page while open and through its exit: starting and ending styles, and the wait for
// the element's own motion to end.
export { createPresence, whenSettled, whenWritten } from "./services/presence.ts"
export type { Presence, PresenceHooks, TransitionStatus } from "./services/presence.ts"
// A panel that opens by growing: its size as variables.
export { createPanelPresence } from "./services/panel.ts"

// A popup: presence, its place in the stack of open popups (Escape, a press outside), focus in
// and back, a modal one's hold on the page, and its place against its trigger.
export { createPopup } from "./services/popup.ts"
export type { Popup, PopupContext, PopupFocus, PopupOptions } from "./services/popup.ts"
export type { PopupSize } from "./services/popup-size.ts"
export { lockPage, popupFocus } from "./services/popup-focus.ts"
export { layerBelow, layersAbove, layersChanged, layersFrom, pushLayer } from "./services/layers.ts"
export type { Layer } from "./services/layers.ts"
export { focusScope, tabbables } from "./services/focus.ts"
export { isolate } from "./services/isolate.ts"
export type { FocusScopeOptions } from "./services/focus.ts"
export { lockScroll } from "./services/scroll-lock.ts"

// Where a popup lies: Floating UI, with Base UI's variables written on the positioner.
export {
  POSITION_DEFAULTS,
  createPlacement,
  createPosition,
  pointAnchor,
} from "./services/position.ts"
export type {
  Align,
  Anchor,
  AnchorOption,
  CollisionAvoidance,
  CollisionBoundary,
  CollisionPadding,
  OffsetData,
  OffsetFunction,
  PhysicalSide,
  PlacementOptions,
  PopupPlacement,
  Position,
  PositionOptions,
  Side,
} from "./services/position.ts"
// A measure written on an element's style, and kept there when a framework rewrites the style.
export { clearGeometry, setGeometry } from "./services/geometry.ts"

// A popup the pointer opens: delays, the strip a pointer may cross, one open at a time.
export { createHover } from "./services/hover.ts"
export type { Hover, HoverOptions, Instant } from "./services/hover.ts"
export { createSafeArea } from "./services/safe-area.ts"
export type { SafeArea } from "./services/safe-area.ts"

// Moving through rows with the pointer and the keys: a menu's items, a select's options.
export { createList, pointerMoved } from "./services/list.ts"
export type { List, ListCollection, ListRow, ListRowOptions } from "./services/list.ts"
// For a list of which only some rows are in the page.
export { byPlace } from "./services/list-places.ts"
export type { ListHost, ListPlaces } from "./services/list-places.ts"
export { createPlaces } from "./services/places.ts"
export type { Places } from "./services/places.ts"
export { createTypeahead, printable, textOf } from "./services/typeahead.ts"
export type { Typeahead } from "./services/typeahead.ts"

// A text field's caret: where it is drawn, for a popup placed at what was typed, and text
// written at it the way typing writes it, so a framework that holds the value hears it.
export { caretRect, replaceText } from "./services/caret.ts"
export type { TextField } from "./services/caret.ts"

// Arrow keys over a set of elements that is one stop for Tab: tabs, radios, a toolbar.
export { createRoving, createTabStop, stepTo } from "./services/roving.ts"
export type { Orientation, Roving, Step, TabStop, TabStopItem } from "./services/roving.ts"
// Arrow keys over the cells of a grid, by row and by column.
export { createGridFocus } from "./services/grid-focus.ts"
export type { GridFocus, GridFocusOptions } from "./services/grid-focus.ts"

// What a control that is not a native one owes the form around it.
export {
  createFormControl,
  formOf,
  inDisabledFieldset,
  onFormReset,
} from "./services/form-control.ts"
export type { FormControl, Reset } from "./services/form-control.ts"
// A control of several values: a hidden input for each value after the first.
export { restInputs } from "./services/hidden-inputs.ts"
// The labels a caller gives for a control's values: a list, or labels by value.
export { itemsOf, labelIn } from "./services/items.ts"
export type { ItemLabels, Listed } from "./services/items.ts"

// The reading direction: a provider's where there is one, the element's own otherwise.
export { carryDirection, directionOf } from "./direction.ts"
export type { Direction, DirectionAround } from "./direction.ts"

// Colours as text and as numbers: read in any CSS form, written in hex, rgb or hsl, and moved
// between hue, saturation and brightness and the other models without losing the hue on grey.
export {
  COLOR_FORMATS,
  cssColor,
  formatColor,
  hslToHsv,
  hslToRgb,
  hsvToHsl,
  hsvToRgb,
  hueColor,
  namesHue,
  parseColor,
  rgbToHsl,
  rgbToHsv,
  sameColor,
} from "./services/color.ts"
export type { ColorFormat, Hsla, Hsva, Rgba } from "./services/color.ts"
