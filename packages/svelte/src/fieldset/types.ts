import type { FieldsetProps } from "@kirana-ui/core/fieldset"

import type { Controlled, PartAttributes, StateFor } from "../types.ts"

export type RootProps = PartAttributes<
  "fieldset",
  StateFor<"fieldset", "root">,
  Controlled<Omit<FieldsetProps, "disabled">> & {
    /** Disables every field inside. */
    disabled?: boolean | null | undefined
  }
>

export type LegendProps = PartAttributes<"div", StateFor<"fieldset", "legend">>
