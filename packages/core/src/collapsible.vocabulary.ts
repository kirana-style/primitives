import { defineComponent } from "./part.ts"
import { DISABLED, EITHER_FRAME, OPEN, TRANSITION, state } from "./states.ts"

// The component's parts as data, apart from its controller: a page that uses the component does
// not carry these descriptions.
export const collapsibleVocabulary = defineComponent({
  root: {
    description: "Groups the trigger and the panel.",
    states: {
      ...OPEN,
      disabled: DISABLED,
      startingStyle: state(
        "data-starting-style",
        "Present for the first style of the panel's entrance, as on the panel."
      ),
      endingStyle: state("data-ending-style", "Present through the panel's exit, as on the panel."),
    },
    exclusive: EITHER_FRAME,
    callbacks: {
      onOpenChange: { reasons: ["trigger-press"] },
    },
  },
  trigger: {
    inside: "root",
    repeated: true,
    description: "The button that opens and closes the panel.",
    states: {
      panelOpen: state("data-panel-open", "Present when the panel is open."),
      disabled: DISABLED,
    },
  },
  panel: {
    inside: "root",
    description: "The content. In the page while open, and through its exit's motion.",
    states: TRANSITION,
    exclusive: EITHER_FRAME,
    variables: {
      "--collapsible-panel-height":
        "The panel's content height while it opens or closes, `auto` once it is open.",
      "--collapsible-panel-width":
        "The panel's content width while it opens or closes, `auto` once it is open.",
    },
  },
})
