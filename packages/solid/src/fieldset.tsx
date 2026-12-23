import type { StateOf } from "@kirana-ui/core"
import { createFieldset } from "@kirana-ui/core/fieldset"
import type { Fieldset as Controller } from "@kirana-ui/core/fieldset"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, booleanAttribute, controller, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

/** The fieldset a field is in, if it is in one. */
export const FieldsetContext = createContext<Controller | null>(null)

type Parts = Vocabulary["fieldset"]

function useFieldset(): Controller {
  const made = useContext(FieldsetContext)
  if (!made) throw new Error("A Fieldset part must be inside <Fieldset.Root>")
  return made
}

export type RootProps = PartComponentProps<
  "fieldset",
  StateOf<Parts["root"]>,
  {
    disabled?: boolean | "" | undefined
    /**
     * What its legend's id is made from, not the fieldset's own: the legend is `<id>-legend`, which
     * the fieldset's `aria-labelledby` names.
     */
    id?: string | undefined
  }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, ["disabled", "id"])
  const generated = createUniqueId()
  const made = controller(createFieldset, () => ({
    id: local.id ?? generated,
    disabled: booleanAttribute(local.disabled),
  }))
  return (
    <FieldsetContext value={made}>
      <Part of={made.root} tag="fieldset" {...rest} />
    </FieldsetContext>
  )
}

export type LegendProps = PartComponentProps<"div", StateOf<Parts["legend"]>>

const Legend = (props: LegendProps) => <Part of={useFieldset().legend} tag="div" {...props} />

export const Fieldset = { Root, Legend }
