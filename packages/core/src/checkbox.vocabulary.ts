import { defineComponent } from "./part.ts"
import { CONTROL, EITHER_CHECKED, EITHER_VALID, FIELD, TRANSITION, state } from "./states.ts"

const INDETERMINATE = state(
  "data-indeterminate",
  "Present when it is neither checked nor unchecked."
)
// While the box is indeterminate neither is written, whatever `checked` holds.
const CHECKED = {
  checked: state(
    "data-checked",
    "Present when it is checked and not indeterminate: absent while it is indeterminate, even when `checked` is true."
  ),
  unchecked: state("data-unchecked", "Present when it is not checked and not indeterminate."),
}
const PARENT = state(
  "data-parent",
  "Present on the checkbox that stands for every box of its group."
)

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const checkboxVocabulary = defineComponent({
  root: {
    description: "The box. It holds a hidden native checkbox, which a form and a label reach.",
    states: {
      ...CHECKED,
      indeterminate: INDETERMINATE,
      ...CONTROL,
      parent: PARENT,
      ...FIELD,
    },
    exclusive: [...EITHER_CHECKED, ...EITHER_VALID],
    callbacks: {
      onCheckedChange: { reasons: ["press", "form-reset"] },
    },
  },
  indicator: {
    inside: "root",
    description:
      "The mark. In the page while the box is checked or indeterminate. `data-indeterminate` and `data-checked` say which mark to draw, a dash or a tick: in CSS (`[data-indeterminate]`), or from the part's state. Through its exit the box is already unchecked, and both are absent.",
    states: {
      ...CHECKED,
      indeterminate: INDETERMINATE,
      ...CONTROL,
      parent: PARENT,
      ...FIELD,
      startingStyle: TRANSITION.startingStyle,
      endingStyle: TRANSITION.endingStyle,
    },
    exclusive: [...EITHER_CHECKED, ...EITHER_VALID, ["startingStyle", "endingStyle"]],
  },
})
