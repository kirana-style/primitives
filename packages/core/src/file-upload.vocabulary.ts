import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_VALID, FIELD, state } from "./states.ts"

const SHARED = {
  disabled: DISABLED,
  dragging: state("data-dragging", "Present while files are dragged over the dropzone."),
  required: state("data-required", "Present when a file is needed."),
  ...FIELD,
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const fileUploadVocabulary = defineComponent({
  root: {
    description:
      "Files chosen to be sent. It holds the hidden file input, as its last child, and takes files pasted while focus is in it.",
    states: { ...SHARED, empty: state("data-empty", "Present while it holds no file.") },
    exclusive: EITHER_VALID,
    callbacks: {
      onFilesChange: {
        reasons: ["pick", "drop", "paste", "item-remove-press", "clear-press", "form-reset"],
      },
    },
  },
  dropzone: {
    inside: "root",
    optional: true,
    description:
      "Where files are dropped; a pointer's press on it opens the file picker. A group (`role=\"group\"`), not a control: the trigger is the keyboard's way in, in it or beside it.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  trigger: {
    // Beside the dropzone, or in it: a press on it is then its own, not the dropzone's.
    inside: ["root", "dropzone"],
    description:
      "The button that opens the file picker: the control, which works with no dropzone in the page.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  list: {
    inside: "root",
    description: "What holds the files: a list.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  items: {
    inside: "list",
    description: "The files, in order: each entry is given to draw. It draws no element.",
  },
  item: {
    inside: "items",
    repeated: true,
    description: "A file.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  itemName: {
    inside: "item",
    description: "A file's name.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  itemSize: {
    inside: "item",
    optional: true,
    description: "A file's size, as people read one.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  itemRemove: {
    inside: "item",
    optional: true,
    description:
      'A file\'s button that takes it away. It is named "Remove" and the file\'s name: the root\'s `labels` words it in the page\'s language, and an `aria-label` given to it wins. It is named so whatever it shows: one that shows words of its own ("Delete") is given a name that holds them, by `labels.remove` (a function that says "Delete" and the file\'s name) or by its own `aria-label`, since a person who speaks to the page asks for what they read.',
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  clear: {
    inside: "root",
    optional: true,
    description:
      "Takes every file away: hidden while there is none. Named by its content: give one that shows only an icon an `aria-label`.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
})
