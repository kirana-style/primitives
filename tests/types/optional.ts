// Under `exactOptionalPropertyTypes`, `prop?: X` refuses `undefined` given outright: a design
// system that passes its own optional prop on (`render={props.render}`) fails to compile in a
// project with the option on. Every optional prop and option the packages take says
// `| undefined`, and these types find one that does not, for every part of every adapter.
// They mean something only where the option is on, as it is for the repository's own checks
// and the project `scripts/consume.ts` installs: `OptionIsOn` says so.

/** What is not walked into for options of its own. */
type Leaf =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | ((...given: never) => unknown)
  | readonly unknown[]
  | EventTarget
  | Event
  | Date
  | RegExp
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>
  | PromiseLike<unknown>
  // Another library's object, made by it and handed on whole: a calendar system.
  | { fromJulianDay(julianDay: number): unknown }

/** Whether two types are one: `any` is the same as nothing but itself. */
type Same<A, B> =
  (<Probe>() => Probe extends A ? 1 : 2) extends <Probe>() => Probe extends B ? 1 : 2 ? true : false

/** The optional keys of `T` that refuse `undefined` given outright; an index signature aside. */
export type Refusing<T> = 0 extends 1 & T
  ? never
  : // Whole first: a union of many texts (an input's `autocomplete`) is not walked one by one.
    [T] extends [Leaf]
    ? never
    : T extends Leaf
      ? never
      : // Nothing of its own but a function's names, kept out: Solid's rendered element.
        [keyof T] extends ["call" | "apply" | "bind"]
        ? never
        : {
            [Key in keyof T]-?: {} extends Record<Key, 1>
              ? never
              : {} extends Pick<T, Key>
                ? { [Only in Key]: undefined } extends Pick<T, Key>
                  ? never
                  : Key
                : never
          }[keyof T]

/** The names of the attributes of `Elements`. */
type Attribute<Elements> = Elements extends unknown ? keyof Elements : never

/** Whether `T`'s `Key` is an element's own attribute, typed as its framework types it. */
type Native<T, Key extends keyof T, Elements> = true extends (
  Elements extends unknown
    ? Key extends keyof Elements
      ? Same<Pick<T, Key>, Pick<Elements, Key>>
      : false
    : never
)
  ? true
  : false

/**
 * The props of `T` that refuse `undefined` given outright, by name, and one level into an
 * option object (`collisionPadding.top`). An attribute of one of `Elements`, typed as the
 * framework types it, is the framework's to say (Vue's own `exportparts`, Solid's `prop:*`).
 */
export type Refusals<T, Elements = never> = 0 extends 1 & T
  ? never
  : T extends Leaf
    ? never
    : | {
          [Key in Refusing<T> & keyof T]: Native<T, Key, Elements> extends true ? never : Key
        }[Refusing<T> & keyof T]
      | {
          // An element's attribute has no options of the library's: it is not read, which
          // for some is more than the checker can (Svelte's `autocomplete`, every way of
          // writing it).
          [Key in Exclude<keyof T, Attribute<Elements>>]: [T[Key]] extends [Leaf]
            ? never
            : [Refusing<Exclude<T[Key], undefined>>] extends [never]
              ? never
              : `${Key & string}.${Refusing<Exclude<T[Key], undefined>> & string}`
        }[Exclude<keyof T, Attribute<Elements>>]

/**
 * The elements the parts are drawn as, whose attributes are the framework's to type: a part
 * drawn as another is refused here until its tag is added.
 */
export type Drawn =
  | "a"
  | "button"
  | "div"
  | "fieldset"
  | "form"
  | "h2"
  | "h3"
  | "img"
  | "input"
  | "label"
  | "li"
  | "nav"
  | "output"
  | "p"
  | "path"
  | "span"
  | "svg"
  | "table"
  | "tbody"
  | "td"
  | "textarea"
  | "th"
  | "thead"
  | "tr"
  | "ul"

/** `true` where `exactOptionalPropertyTypes` is on: without it nothing here is refused. */
export type OptionIsOn = [Refusing<{ prop?: string }>] extends ["prop"] ? true : false

/** A part's props: what it is called with, or made with (a Vue component). */
type PropsOf<Part> = Part extends abstract new (props: infer Props, ...rest: never[]) => unknown
  ? Props
  : Part extends (props: infer Props, ...rest: never[]) => unknown
    ? Props
    : never

type Callable = (abstract new (...given: never[]) => unknown) | ((...given: never[]) => unknown)

/**
 * Each part of a module's components with its props that refuse `undefined` given outright,
 * as `"Dialog.Trigger.render"`: a component is a part, or an object of parts. A function's
 * first argument is its props (`createToaster(options)`).
 */
export type PartRefusals<Module, Elements = never> = {
  [Name in keyof Module & string]: Module[Name] extends Callable
    ? `${Name}.${Refusals<PropsOf<Module[Name]>, Elements> & string}`
    : Module[Name] extends object
      ? {
          [Part in keyof Module[Name] & string]: Module[Name][Part] extends Callable
            ? `${Name}.${Part}.${Refusals<PropsOf<Module[Name][Part]>, Elements> & string}`
            : never
        }[keyof Module[Name] & string]
      : never
}[keyof Module & string]

/**
 * Each name as a key: `const none: Named<PartRefusals<typeof all>> = {}` compiles only when
 * nothing refuses, and otherwise names what does.
 */
export type Named<Names extends string> = { [Name in Names]: Name }
