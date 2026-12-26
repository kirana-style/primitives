import { defineComponent } from "./part.ts"
import { CONTROL, EITHER_VALID, FIELD, state, valued } from "./states.ts"

const STATES = {
  ...CONTROL,
  required: state("data-required", "Present when the form needs a colour."),
  dragging: state("data-dragging", "Present while a pointer holds a thumb of the picker."),
  ...FIELD,
}
const FORMAT = valued("data-format", ["hex", "rgb", "hsl"], "How the value is written.")
const OWN_DRAG = state("data-dragging", "Present while a pointer holds this part's thumb.")
const SLIDER = {
  ...STATES,
  dragging: OWN_DRAG,
  channel: valued("data-channel", ["hue", "alpha"], "The channel the slider moves."),
  orientation: valued("data-orientation", ["horizontal", "vertical"], "The way the track runs."),
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const colorPickerVocabulary = defineComponent({
  root: {
    description:
      "Groups the picker's parts. It holds the hidden input a form reads, and the colour for anything inside to paint with.",
    states: { ...STATES, format: FORMAT },
    exclusive: EITHER_VALID,
    variables: { "--color": "The colour, with its alpha." },
    callbacks: {
      onValueChange: {
        reasons: [
          "area-press",
          "track-press",
          "drag",
          "keyboard",
          "input-change",
          "input-blur",
          "input-commit",
          "swatch-press",
          "eye-dropper",
          "format-change",
          "form-reset",
        ],
      },
      onValueCommitted: {
        reasons: [
          "commit",
          "keyboard",
          "input-blur",
          "input-commit",
          "swatch-press",
          "eye-dropper",
        ],
        cancelable: false,
      },
      onFormatChange: { reasons: ["format-change"] },
    },
  },
  area: {
    inside: "root",
    description:
      "The two-dimensional field a pointer presses and drags on: saturation across, the way the text runs, and brightness up. A design paints it from its hue: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, var(--hue-color))` (`to left` for the second where the text runs right to left). It writes `touch-action: none` inline, so a finger drags the thumb, not the page.",
    states: { ...STATES, dragging: OWN_DRAG },
    exclusive: EITHER_VALID,
    variables: { "--hue-color": "The colour's hue at full saturation and brightness." },
  },
  areaThumb: {
    inside: "area",
    description:
      'What is dragged in the area, and what the arrows move: a slider in two dimensions to assistive technology, its text saying both, called a "2D slider" or what the root\'s `labels` says (an `aria-roledescription` given to it wins). Its place is written on it inline, and a design does not set these: `position: absolute`, `inset-inline-start` and `bottom` at its saturation and brightness, and a `translate` that centres it on that point (with `thumbAlignment: "edge"`, one that keeps it inside the area). The area is what it is placed in, so the area needs `position: relative`.',
    states: { ...STATES, dragging: OWN_DRAG },
    exclusive: EITHER_VALID,
    variables: {
      "--saturation": "Its place across, as a share of the area: the saturation.",
      "--brightness": "Its place up, as a share of the area: the brightness.",
      "--color": "The colour under it, without its alpha.",
    },
  },
  channelSlider: {
    inside: "root",
    repeated: true,
    description:
      "What a pointer presses and drags on to move the hue or the alpha. It holds the track and the thumb. It takes `channel` and `orientation`. It writes `touch-action: none` inline, so a finger drags the thumb, not the page.",
    states: SLIDER,
    exclusive: EITHER_VALID,
  },
  channelSliderTrack: {
    inside: "channelSlider",
    description:
      "The channel's whole range: what a design paints the hues or the alpha on. Both run from the inline start (the bottom of a vertical track): the hue from 0 to 360, `linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)`, and the alpha from none to whole, `linear-gradient(to right, transparent, var(--color))` over a checkerboard of the design's own (`to left` where the text runs right to left, `to top` on a vertical track).",
    states: SLIDER,
    exclusive: EITHER_VALID,
    variables: {
      "--color": "The colour without its alpha: the end of an alpha track.",
      "--hue-color": "The colour's hue at full saturation and brightness.",
    },
  },
  channelSliderThumb: {
    inside: ["channelSliderTrack", "channelSlider"],
    description:
      'What is dragged, and what the keyboard moves: a slider to assistive technology, its range 0 to 360 for the hue and 0 to 100 for the alpha. Its place on the track is written on it inline, and a design does not set these: `position: absolute`, `inset-inline-start` at its share of the range and `top: 50%` (on a vertical track, `bottom` and `left: 50%`), and a `translate` that centres it there (with `thumbAlignment: "edge"`, one that keeps it inside the track). The element it is in (the track, or the slider) needs `position: relative`.',
    states: SLIDER,
    exclusive: EITHER_VALID,
    variables: {
      "--color": "The colour under it: the pure hue, or the colour at its alpha.",
    },
  },
  channelInput: {
    inside: "root",
    repeated: true,
    description:
      "A text input for one channel (`hex`, `red`, `green`, `blue`, `hue`, `saturation`, `lightness`, `alpha`). What is typed is taken when it is a colour or a number in range, and put back when focus leaves while it is not.",
    states: {
      ...STATES,
      channel: valued(
        "data-channel",
        ["hex", "red", "green", "blue", "hue", "saturation", "lightness", "alpha"],
        "The channel the input is typed in."
      ),
    },
    exclusive: EITHER_VALID,
  },
  swatch: {
    inside: "root",
    repeated: true,
    description: "Shows the current colour.",
    states: STATES,
    exclusive: EITHER_VALID,
    variables: { "--color": "The colour, with its alpha." },
  },
  swatchTrigger: {
    inside: "root",
    repeated: true,
    description: "A preset colour, given as `value`: pressed, the colour is this one.",
    states: {
      ...STATES,
      selected: state("data-selected", "Present while the colour is this one."),
    },
    exclusive: EITHER_VALID,
    variables: { "--color": "The preset's colour, with its alpha." },
  },
  eyeDropperTrigger: {
    inside: "root",
    description:
      "Picks a colour from the screen with the browser's eye dropper. Hidden where the browser has none, and on a server.",
    states: STATES,
    exclusive: EITHER_VALID,
  },
  valueText: {
    inside: "root",
    description: "The colour, written in its format.",
    states: { ...STATES, format: FORMAT },
    exclusive: EITHER_VALID,
  },
  formatTrigger: {
    inside: "root",
    description: "Goes to the next format: hex, then rgb, then hsl.",
    states: { ...STATES, format: FORMAT },
    exclusive: EITHER_VALID,
  },
})
