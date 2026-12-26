import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_VALID, FIELD, state } from "./states.ts"

const SHARED = {
  disabled: DISABLED,
  readonly: state("data-readonly", "Present when the tags are shown and cannot be changed."),
  required: state("data-required", "Present when a tag is needed."),
  ...FIELD,
}

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const tagsInputVocabulary = defineComponent({
  root: {
    description:
      "Several short texts held as tags, and the input a new one is typed in. It holds the hidden inputs a form reads.",
    states: {
      ...SHARED,
      focused: state("data-focused", "Present while focus is on a tag or in the input."),
      empty: state("data-empty", "Present while it holds no tag."),
    },
    exclusive: EITHER_VALID,
    callbacks: {
      onValueChange: {
        reasons: [
          "enter-key",
          "delimiter",
          "paste",
          "blur",
          "item-remove-press",
          "item-remove-key",
          "clear-press",
          "form-reset",
        ],
      },
    },
  },
  list: {
    inside: "root",
    description: "What holds the tags: a list.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  items: {
    inside: "list",
    description: "The tags, in order: each entry is given to draw. It draws no element.",
  },
  item: {
    inside: "items",
    repeated: true,
    description: "A tag: reached with the arrows, taken away with Backspace or Delete.",
    states: { ...SHARED, editing: state("data-editing", "Present while the tag is edited.") },
    exclusive: EITHER_VALID,
  },
  itemText: {
    inside: "item",
    description: "A tag's text: hidden while the tag is edited.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  itemInput: {
    inside: "item",
    optional: true,
    description:
      "Where a tag is edited in place: hidden unless it is being edited. It is named \"Edit\" and the tag: the root's `labels` words it in the page's language, and an `aria-label` given to it wins.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  itemRemove: {
    inside: "item",
    optional: true,
    description:
      'A tag\'s button that takes it away. It is named "Remove" and the tag: the root\'s `labels` words it in the page\'s language, and an `aria-label` given to it wins. It is named so whatever it shows: one that shows words of its own ("Delete") is given a name that holds them, by `labels.remove` (a function that says "Delete" and the tag) or by its own `aria-label`, since a person who speaks to the page asks for what they read.',
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  input: {
    inside: "root",
    description:
      "Where a new tag is typed. In a `Field` it is what the field's label names; an `id` given to it is kept, so a `<label for>` names it outside one.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
  clear: {
    inside: "root",
    optional: true,
    description:
      "Takes every tag away: hidden while there is none. Named by its content: give one that shows only an icon an `aria-label`.",
    states: SHARED,
    exclusive: EITHER_VALID,
  },
})
