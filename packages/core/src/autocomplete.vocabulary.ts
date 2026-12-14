import { comboboxVocabulary } from "./combobox.vocabulary.ts"
import { defineComponent } from "./part.ts"

const {
  root,
  input,
  trigger,
  portal,
  positioner,
  popup,
  list,
  collection,
  item,
  empty,
  status,
  clear,
  group,
  groupLabel,
  separator,
} = comboboxVocabulary

// An autocomplete's parts are a combobox's, without what a chosen value needs.
export const autocompleteVocabulary = defineComponent({
  root: {
    ...root,
    description:
      "Holds the autocomplete: the text, and whether the suggestions are open. It draws no element.",
    callbacks: {
      onValueChange: {
        reasons: [
          "input-change",
          "item-press",
          "input-submit",
          "input-blur",
          "clear-press",
          "form-reset",
        ],
      },
      onOpenChange: {
        reasons: [
          "trigger-press",
          "input-change",
          "list-navigation",
          "item-press",
          "input-submit",
          "focus-out",
          "escape-key",
          "outside-press",
          "imperative-action",
        ],
      },
      onHighlightedValueChange: root.callbacks.onHighlightedValueChange,
    },
  },
  input: {
    ...input,
    inside: "root",
    description: "The text input: its text is the value, and what is typed asks for suggestions.",
  },
  trigger,
  portal,
  positioner,
  popup,
  list,
  collection: {
    ...collection,
    description:
      "Draws the suggestions from the root's `items`: its content once for each one left for what was typed, or for each group that has some left; given a group, for each of that group's. The root then filters. It draws no element.",
  },
  item: {
    ...item,
    description: "One suggestion: chosen, its text is written into the input.",
    // Nothing stays chosen: the text is the value, so no item is ever selected.
    states: { highlighted: item.states.highlighted, disabled: item.states.disabled },
  },
  group,
  groupLabel,
  separator,
  empty,
  status,
  clear,
})
