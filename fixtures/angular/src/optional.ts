// What the type checker holds the adapter's directives to (`vp check`, and Angular's compiler
// in the fixture's build); nothing imports it. Every option object an input takes, and every
// input a host gives (`hostInputs`), takes `undefined` given outright, as a design system
// passing its own on gives it, under `exactOptionalPropertyTypes` (this fixture's
// `tsconfig.json`). Where one does not, `none` fails, naming it.
import type { InputSignalWithTransform } from "@angular/core"
import type * as all from "@kirana-ui/angular"
import type { HostInputs } from "@kirana-ui/angular"

import type { Named, OptionIsOn, Refusals, Refusing } from "../../../tests/types/optional.ts"

type Written<Input> =
  Input extends InputSignalWithTransform<infer _Read, infer Write> ? Write : never

type Refused<Module> = {
  [Name in keyof Module & string]: Module[Name] extends abstract new (
    ...given: never[]
  ) => infer Directive
    ? | {
          [Input in keyof Directive & string]: `${Name}.${Input}.${Refusals<
            Exclude<Written<Directive[Input]>, undefined>
          > &
            string}`
        }[keyof Directive & string]
      | `${Name}: hostInputs.${Refusing<HostInputs<Directive>> & string}`
    : never
}[keyof Module & string]

export const on: OptionIsOn = true
export const none: Named<Refused<typeof all>> = {}
