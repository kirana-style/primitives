<script lang="ts">
  // What `svelte-check` holds the adapter's types to (`bun run types`): no page draws this
  // file. Every optional prop of every part takes `undefined` given outright, as a component
  // passing its own on gives it, under `exactOptionalPropertyTypes` (this fixture's
  // `tsconfig.json`). Where one does not, `none` fails, naming it.
  import type * as all from "@kirana-ui/svelte"
  import type { Component, ComponentProps } from "svelte"
  import type { SvelteHTMLElements } from "svelte/elements"

  import type { Drawn, Named, OptionIsOn, Refusals } from "../../../tests/types/optional.ts"

  // What Svelte types itself: an element's attributes (a `children` snippet without
  // `undefined`). Svelte's to say.
  type Own = SvelteHTMLElements[Drawn]

  // A part whose element is the caller's choice is read for each choice, below: with the
  // choice open, its attributes are more than the checker holds.
  type Chosen = "Input" | "Field.Control"

  type PropsOf<Part> = Part extends Component<infer Props> ? Props : never
  type Inside<Name extends string, Names = Chosen> = Names extends `${Name}.${infer Part}`
    ? Part
    : never
  type Read<Module, Name extends string = never> = Exclude<
    keyof Module & string,
    [Name] extends [never] ? Chosen : Inside<Name>
  >
  type Refused<Module> = {
    [Name in Read<Module>]: Module[Name] extends Component<never>
      ? `${Name}.${Refusals<PropsOf<Module[Name]>, Own> & string}`
      : Module[Name] extends object
        ? {
            [Part in Read<Module[Name], Name>]: `${Name}.${Part}.${Refusals<
              PropsOf<Module[Name][Part]>,
              Own
            > &
              string}`
          }[Read<Module[Name], Name>]
        : never
  }[Read<Module>]

  type Inputs = typeof all.Input<"input"> | typeof all.Input<"textarea">
  type Controls =
    | typeof all.Field.Control<"input">
    | typeof all.Field.Control<"textarea">
    | typeof all.Field.Control<"select">

  // Read a few letters at a time: the whole at once is more than one expression may hold.
  type From<Letters extends string> = Pick<
    typeof all,
    Extract<keyof typeof all, `${Letters}${string}`>
  >

  const on: OptionIsOn = true
  const none: [
    Named<Refused<From<"A" | "B" | "C">>>,
    Named<Refused<From<"D" | "E" | "F" | "G" | "H">>>,
    Named<Refused<From<"I" | "J" | "K" | "L" | "M" | "N" | "O">>>,
    Named<Refused<From<"P" | "Q" | "R" | "S">>>,
    Named<Refused<From<"T" | "U" | "V" | "W" | "X" | "Y" | "Z">>>,
    Named<
      | `Input.${Refusals<ComponentProps<Inputs>, Own> & string}`
      | `Field.Control.${Refusals<ComponentProps<Controls>, Own> & string}`
    >,
  ] = [{}, {}, {}, {}, {}, {}]
  void [on, none]
</script>
