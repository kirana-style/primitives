import { defineComponent } from "./part.ts"
import { EITHER_VALID, FIELD, state } from "./states.ts"

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const labelVocabulary = defineComponent({
  label: {
    description:
      "A control's name. Inside a field it is the field's label, with its states; outside one it writes no state.",
    states: {
      disabled: state("data-disabled", "Inside a Field: present when the field is disabled."),
      ...FIELD,
    },
    exclusive: EITHER_VALID,
  },
})
