/**
 * Writes an `llms.txt` into the core and each adapter's package: what a model (or a person in a
 * hurry) needs to use the components without reading their source. Generated, so it cannot drift:
 *
 *   the components, their parts and each part's own props   from the adapter's own source
 *   what the props mean                                     from the comments on them
 *   each part's attributes and variables, and where it goes from the vocabulary
 *   the types a prop names, the agent bridge, the test kit  from the core's source
 *   every import line                                       from the package's `exports`
 *
 * The core has one too, for whoever builds on it with no adapter: how a controller is driven by
 * hand (its example is a file `tests/core/` runs), the services, and each component's maker with
 * the types it names, as the source declares them.
 *
 *   bun scripts/llms.ts            writes them
 *   bun scripts/llms.ts --check    fails when one is out of date, or breaks a rule below
 *
 * The rules `--check` holds (each is a line of `RULES`):
 *
 *   props      every part has a props type, and every prop of its own a comment
 *   imports    every import the files write names an entry of its package's `exports` and a
 *              name that entry exports
 *   types      every named type a props line mentions is explained under "Types", and is
 *              exported by the adapter's own package
 *   exports    everything a public entry exports is in the file, and what it prints as a
 *              line of its own (a function, a constant, a component) has a comment
 *   elements   a custom element's typed events are the events its `changes` tell
 *   anatomy    every part of every component has a place in its anatomy: the vocabulary says
 *              what it is written inside (`scripts/anatomy.ts` holds that against the fixtures)
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { DEFAULTS, isDismissal } from "../packages/core/src/part.ts"
import type { PartDefinition } from "../packages/core/src/part.ts"
import { reasonsVocabulary } from "../packages/core/src/reasons.vocabulary.ts"
import { POSITION_DEFAULTS } from "../packages/core/src/services/position.ts"
import { vocabulary } from "../packages/core/src/vocabulary.ts"
import { tree, unplaced as unplacedIn, webSpelling } from "./anatomy.ts"
import type { Branch } from "./anatomy.ts"
import {
  ROOT,
  callOf,
  camel,
  declaredIn,
  describe,
  directives,
  entries,
  exportedAs,
  exportsOf,
  kebab,
  oneLine,
  programOf,
  reference,
  ts,
  webElements,
} from "./reference.ts"
import type {
  AdapterReference,
  ComponentReference,
  Described,
  Directive,
  Named,
  PartReference,
  Prop,
  WebElement,
} from "./reference.ts"

const read = (path: string) => readFileSync(join(ROOT, path), "utf8")

/** What a carousel's state says beside its attributes: the fields of `CarouselState`, as a list. */
const CAROUSEL_FIELDS = [
  ...(
    /interface CarouselState \{([\s\S]*?)\n\}/.exec(read("packages/core/src/carousel.ts"))?.[1] ??
    ""
  ).matchAll(/^ {2}(\w+):/gm),
]
  .map((each) => `\`${each[1]}\``)
  .join(", ")

export const RULES = {
  props: "every part has a props type, and every prop of its own a comment",
  imports: "every import names an entry of its package and a name that entry exports",
  types:
    "every named type a props line mentions is explained under Types, and exported by the package",
  exports:
    "everything a public entry exports is in the file, and what it prints as a line of its own has a comment",
  elements: "a custom element's typed events are the events it tells",
  anatomy: "every part of every component has a place in its anatomy",
} as const

export interface Problem {
  rule: keyof typeof RULES
  adapter: string
  said: string
}

const ADAPTERS = ["react", "vue", "svelte", "solid", "angular"] as const
type Adapter = (typeof ADAPTERS)[number]

const TITLES: Record<Adapter | "web", string> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  solid: "Solid",
  angular: "Angular",
  web: "custom elements",
}

/** The attributes a part may give as a default, as prose: `id`, `aria-label` … from the core's own list. */
const DEFAULT_ATTRIBUTES = `${DEFAULTS.slice(0, -1)
  .map((each) => `\`${each}\``)
  .join(", ")} or \`${DEFAULTS.at(-1)}\``

/** Whose attribute wins where a part gives one as a default: the same on every framework that draws the part. */
const DEFAULTS_GIVE_WAY = `Some of what a part writes is a default, which the part works the same without, and its entry says so: an \`id\` its field names it by, a name, a role description, a message scroller's roles. Such a default is one of ${DEFAULT_ATTRIBUTES}, and the same attribute given to the part wins over it (\`aria-label="Afficher"\` on a password input's toggle, \`role="list"\` on a message scroller's content). The words among them are the root's too, for every part at once: its \`labels\`, or a password input's \`toggleLabels\`.`

/** How each framework writes things: said by hand, once, and checked by its conformance run. */
const IDIOM: Record<Adapter, string[]> = {
  react: [
    "Each component is a namespace of parts: `<Dialog.Root>`, `<Dialog.Trigger>`. A component with one part is the component: `<Button>`.",
    'A part renders its own element and takes that element\'s props, and a `ref` given to it gets that element (or the one `render` draws). `render` draws another element or component in its place: `<Dialog.Trigger render={<a href="/x" />} />`, or a function `(props, state) => …`.',
    "With a `render` element there are three layers of props, lowest first: the props handed to the part, the `render` element's own props, the part's own (its role, ARIA, state attributes and handlers). A higher layer wins an attribute it gives, and one it leaves `undefined` stays; `className`s are joined; `style`s are merged property by property, the higher layer winning a property; every handler of an event runs, lowest first (the part's caller's, the element's, the part's), and `event.preventKiranaHandler()` called in either of the first two stops only the part's own. The `render` element's own children are drawn when it has any, the part's otherwise. The part's `ref` and the `render` element's own ref both get the element. So `<Button nativeButton={false} data-slot=\"button\" render={<span data-slot=\"step\">Next</span>} />` is `<span data-slot=\"step\">Next</span>` with the button's role and handlers.",
    'An attribute no layer gives a value is left out of the props, never handed on as `undefined`. A component the `render` element names is given the merged props, and what it writes on its own root is its own: an attribute it writes after `{...props}` wins over all three layers, the part\'s state included, and one written before them stays wherever the props hold no value for it. `render={<Day />}` with `function Day(props) { return <td data-disabled="true" {...props} /> }` keeps `data-disabled="true"` on a day the part does not disable, and shows the part\'s `data-selected` on a chosen one.',
    DEFAULTS_GIVE_WAY,
    'A function `render` is given the props handed to the part merged under the part\'s own, to spread on its element, and the part\'s state, read from the part\'s `data-*` attributes listed below, camel-cased: `data-open` is `state.open === true`, `data-side="bottom"` is `state.side === "bottom"`, `data-starting-style` is `state.startingStyle`, and a state that does not hold is absent. Two roots give more beside them: `Carousel.Root` what it is at (`index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`, `CarouselState`), and `MessageScroller.Root` where the reader is (`currentItem`, `itemsInView`, `MessageScrollerState`). `<Popover.Popup render={(props, state) => <div {...props}>{state.side}</div>} />`.',
    'A part that draws a `<button>` writes `type="button"`, so that it never submits a form by accident; a `type` handed to the part wins (`<Button type="submit">`), and a part rendered as an element that is not a button (`render={<a href="/x" />}`) is given none. A function `render` or a component is given `type: "button"`, since the element is not known until it is drawn: the browser takes it off an element that is not a button once it is in the page, and a server draws it unless the function writes `type={undefined}` after the spread. With `nativeButton={false}`, a link that navigates stays a link: `render={<a href="/x" />}` is given no `role`, no `tabIndex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabIndex={-1}` and `aria-disabled`. A function `render` is given `role: "button"` and `tabIndex: 0` until its element is in the page, where a link loses them, and a server draws them unless the function writes `role={undefined}` (and, on a link that is not disabled, `tabIndex={undefined}`) after the spread.',
    "What a part keeps in its element stays in the element it is rendered as: a form control's hidden native input is its last child whatever `render` draws, and the text a part writes (`Meter.Value`, `Select.Value`, `Calendar.Heading`, a toast's `Title`) is the children handed to the element, drawn unless the `render` element has children of its own. A handler given to a part is typed with the event's `preventKiranaHandler()`: `PartEvent<MouseEvent<HTMLButtonElement>>`, exported by the package.",
    "Controlled: `value` with `onValueChange`. Uncontrolled: `defaultValue`.",
    "A `Positioner`'s `anchor` is an element, a ref object (`useRef`), an object with `getBoundingClientRect`, or a function that gives one of those.",
    "Works in React 18 and 19, on a server, and in StrictMode.",
    "A part that says a value draws what a function child makes of it instead: `<Select.Value>{(value, label) => …}</Select.Value>` (with `multiple`, `(values, labels)`, in the items' order), `<Slider.Value>{(text, values) => …}</Slider.Value>`.",
    "Each part's props are a type of the same entry, named for the part alone, without the component's name: `Tabs.Root`'s are `RootProps`, `Tabs.Tab`'s `TabProps`, `Tabs.Panel`'s `PanelProps` (`import type { RootProps, TabProps } from \"@kirana-ui/react/tabs\"`); a component of one part names them for itself (`ButtonProps`). They are the part's own props listed below, `render`, `ref`, and the props of the element it draws.",
  ],
  vue: [
    "Each component is a namespace of parts: `<Dialog.Root>`, `<Dialog.Trigger>`. A component with one part is the component: `<Button>`.",
    'A part renders its own element and takes that element\'s attributes. `as="a"` draws another element; `as-child` puts the part on the element in its slot: `<Dialog.Trigger as-child><a href="/x">…</a></Dialog.Trigger>`.',
    'With `as-child` there are three layers of props, lowest first: the attributes on the part, the slotted element\'s own, the part\'s own (its role, ARIA, state attributes and listeners). A higher layer wins an attribute it gives, and one it leaves `undefined` stays; classes are joined; styles are merged, the higher layer winning a property; every listener of an event runs, lowest first (the part\'s caller\'s, the element\'s, the part\'s), and `event.preventKiranaHandler()` called in either of the first two stops only the part\'s own. So `<Button as-child data-slot="button"><a data-slot="link" href="/x">Next</a></Button>` is `<a data-slot="link" href="/x">Next</a>` with the button\'s listeners. Without `as-child` there are two layers: the attributes on the part, then the part\'s own.',
    "An attribute no layer gives a value is left out, never handed on as `undefined`. With `as-child` onto a component, the component is given the merged props as its attributes, and Vue lays a component's attributes over its root's own: the part's state wins there, and an attribute the props hold no value for stays the root's. A component that wants its root's own to win over the part's declares `inheritAttrs: false` and writes `v-bind=\"$attrs\"` before them (`<td v-bind=\"$attrs\" data-selected=\"true\">`), as a React component spreads its props first.",
    DEFAULTS_GIVE_WAY,
    'A part that draws a `<button>` writes `type="button"`, so that it never submits a form by accident; a `type` given to the part wins (`<Button type="submit">`), and a part drawn as an element that is not a button (`as="a"`, or `as-child` on an `<a>`) is given none. On a component (`as` or `as-child` over one), whose element is not known until it is drawn, the browser takes it off an element that is not a button once it is in the page. With `:native-button="false"`, a link that navigates stays a link: `as="a" href="/x"`, or `as-child` on an `<a href>`, is given no `role`, no `tabindex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabindex="-1"` and `aria-disabled`. On a component they are taken off once the element is in the page.',
    'A part\'s default slot is given the part\'s state, with `as-child` and without: `v-slot="{ state }"`, read from the part\'s `data-*` attributes listed below, camel-cased: `data-open` is `state.open === true`, `data-side="bottom"` is `state.side === "bottom"`, `data-starting-style` is `state.startingStyle`, and a state that does not hold is absent. Two roots give more beside them: `Carousel.Root` what it is at (`index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`, `CarouselState`), and `MessageScroller.Root` where the reader is (`currentItem`, `itemsInView`, `MessageScrollerState`).',
    "With `as-child`, what a part keeps in its element is in the slotted element: a form control's hidden native input as its last child, and the text a part writes (`Meter.Value`, `Select.Value`, `Calendar.Heading`, a toast's `Title`) while the slotted element has no content of its own: `<Meter.Value as-child><b /></Meter.Value>` is `<b>40%</b>`. A listener given to a part is typed with the event's `preventKiranaHandler()`: `PartEvent<MouseEvent>`, exported by the package.",
    'Props are written in kebab case (`default-value`). A value binds with `v-model:value` (`v-model:open`, `v-model:page` …); the matching event carries the details: `@value-change="(value, details) => …"`. Below, a prop marked `v-model` binds so, and an event is written as its listener: `@value-change`.',
    'A part drawn on an element that has a `disabled` attribute of its own (a `<button>`, an `<input>`, a `<fieldset>`) takes for its `disabled` what that element takes, as Vue reads a boolean attribute: written bare it is `true`, and any text is present, so `disabled="false"` (or `:disabled="\'false\'"`) disables the part, as it does a `<button>`. `:disabled="false"` leaves it enabled.',
    'A part that draws a list gives each entry to its slot: `v-slot="{ segment }"`.',
    'A part that says a value gives it to its slot, to draw something else: `<Select.Value v-slot="{ value, label }">` (with `multiple`, `{ values, labels }`, in the items\' order), `<Slider.Value v-slot="{ text, values }">`.',
    'A `Positioner`\'s `anchor` is a template ref to an element or a component (`:anchor="box"`), an element, an object with `getBoundingClientRect`, or a function that gives one of those.',
    "Each part's props are a type of the same entry, named for the part alone, without the component's name, and its events another: `Tabs.Root`'s are `RootProps` and `RootEmits`, `Tabs.Tab`'s `TabProps` (`import type { RootProps, RootEmits, TabProps } from \"@kirana-ui/vue/tabs\"`); a component of one part names them for itself (`ButtonProps`). A part also takes `as`, `as-child` and the attributes of the element it draws.",
  ],
  svelte: [
    "Each component is a namespace of parts: `<Dialog.Root>`, `<Dialog.Trigger>`. A component with one part is the component: `<Button>`.",
    "A part renders its own element and takes that element's attributes. A `child` snippet draws the caller's own element, spreading the part's props: `{#snippet child({ props, state })}<a {...props}>…</a>{/snippet}`.",
    "`props` is the attributes given to the part merged under the part's own (its role, ARIA, state attributes and handlers): the part's win, and one it leaves `undefined` stays; classes are joined; styles are merged; for an event the caller's handler runs first, then the part's unless the caller called `event.preventKiranaHandler()`. The element is the caller's to write: an attribute it writes after `{...props}` wins over all of that, the part's own included, and one written before it loses to the same attribute in `props`, which holds no attribute that neither the part nor its caller gives a value: `<td data-disabled=\"true\" {...props}>` keeps its `data-disabled` on a day the part does not disable. The element a snippet draws needs nothing from the library: it spreads the props it is given.",
    DEFAULTS_GIVE_WAY,
    'A part that draws a `<button>` writes `type="button"`, so that it never submits a form by accident, and a `type` given to the part wins (`<Button type="submit">`). A `child` snippet\'s `props` hold `type: "button"`, since the part cannot know what the snippet draws: the browser takes it off an element that is not a button once it is in the page, and a server draws it unless the element writes `type={undefined}` after `{...props}`. With `nativeButton={false}`, a link that navigates stays a link, with no `role`, no `tabindex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabindex="-1"` and `aria-disabled`. A snippet\'s `props` hold `role: "button"` and `tabindex: "0"` until the part sees its element, and a server draws them unless the link writes `role={undefined}` (and, when it is not disabled, `tabindex={undefined}`) after `{...props}`.',
    '`state` is the part\'s state, read from the part\'s `data-*` attributes listed below, camel-cased: `data-open` is `state.open === true`, `data-side="bottom"` is `state.side === "bottom"`, `data-starting-style` is `state.startingStyle`, and a state that does not hold is absent. Two roots give more beside them: `Carousel.Root` what it is at (`index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`, `CarouselState`), and `MessageScroller.Root` where the reader is (`currentItem`, `itemsInView`, `MessageScrollerState`).',
    "A `child` snippet is also given what the part keeps in its element, to render inside the caller's own. A form control (HELD:input) gives its hidden native input as `input`: `{#snippet child({ props, input })}<label {...props}>…{@render input()}</label>{/snippet}`, last in the element; a control drawn without it is one no form reads. A part that writes its own text (HELD:text) gives it as `text`: `{#snippet child({ props, text })}<b {...props}>{@render text()}</b>{/snippet}`. `Otp.Slot` gives its character as `char`. A handler given to a part is typed with the event's `preventKiranaHandler()`: `PartEvent<MouseEvent>`, exported by the package.",
    "A value binds with `bind:value` (`bind:open`, `bind:page` …); `onValueChange={(value, details) => …}` carries the details. Below, a prop marked `bind:` binds so.",
    "A prop marked `bind:` and given plainly (`value={current}`, `open={shown}`) is a starting value the component may overwrite: it writes what was pressed into the prop itself, so the press shows even when `onValueChange` left the caller's value as it was, until that value next changes. A value the caller owns is passed through a function binding, `bind:value={() => current, change}`, where `change(next)` decides what `current` becomes (`bind:open={() => shown, change}`, and so for each), or the change is refused in its callback with `details.cancel()`. That is what a controlled value is here. A field that is typed in (`<Input>`, `<Autosize.Textarea>`, `<TriggerMenu.Input>`, `<TriggerMenu.Textarea>`) shows what is typed either way.",
    "A part drawn on an element that has a `disabled` attribute of its own (a `<button>`, an `<input>`, a `<fieldset>`) takes for its `disabled` what that element takes: `null` is absent, so `disabled={null}` leaves it enabled.",
    "A part that draws a list gives each entry to its `children` snippet: `{#snippet children(segment)}…{/snippet}`.",
    "A part that says a value gives it to its `children` snippet, to draw something else: in `<Select.Value>`, `{#snippet children({ value, label })}…{/snippet}` (with `multiple`, `{ values, labels }`, in the items' order); in `<Slider.Value>`, `{#snippet children(text, values)}…{/snippet}`.",
    "These parts alone give their `children` snippet something: GIVEN:children. Every other part's `children` is its content, given nothing: what the part is (its state, and a carousel's `index` and `count` beside it) goes to its `child` snippet only, which draws the part's element as well, as a function `render` does on React and Solid: `<Carousel.Root>{#snippet child({ props, state })}<div {...props}>…<p>{state.index + 1} of {state.count}</p></div>{/snippet}</Carousel.Root>`. A value the caller binds (`bind:index`) is read from its own variable.",
    "A `Positioner`'s `anchor` is an element (what `bind:this` filled), an object with `getBoundingClientRect`, or a function that gives one of those.",
    "Svelte 5.",
    "Each part's props are a type of the same entry, named for the part alone, without the component's name: `Tabs.Root`'s are `RootProps`, `Tabs.Tab`'s `TabProps`, `Tabs.Panel`'s `PanelProps` (`import type { RootProps, TabProps } from \"@kirana-ui/svelte/tabs\"`); a component of one part names them for itself (`ButtonProps`). They are the part's own props listed below, `child`, and the attributes of the element it draws.",
  ],
  solid: [
    "Each component is a namespace of parts: `<Dialog.Root>`, `<Dialog.Trigger>`. A component with one part is the component: `<Button>`.",
    'A part renders its own element and takes that element\'s attributes (`class`, not `className`), and a `ref` given to it gets that element (or the one `render` draws). `as="a"` draws another element; `render` draws the caller\'s own, spreading the part\'s props: `render={(props, state) => <a {...props()} href="/x" />}`.',
    "What `render` is given are two accessors. `props()` is the attributes given to the part merged under the part's own (its role, ARIA, state attributes and handlers): the part's win, and one it leaves `undefined` stays; classes are joined; styles are merged; for an event the caller's handler runs first, then the part's unless the caller called `event.preventKiranaHandler()`. The element is the caller's to write: an attribute it writes after `{...props()}` wins over all of that, the part's own included, and one written before it loses to the same attribute in `props()`, which holds no attribute that neither the part nor its caller gives a value. Solid writes a literal attribute written before a spread into the element's template, once: after the part has given that attribute and stops, the literal is not written again. Give such an attribute to the part instead (`<Collapsible.Trigger aria-controls=\"note\" render={…} />`), under the part's own, where it comes back when the part has nothing to say. The element `render` draws needs nothing from the library: it spreads the props it is given.",
    DEFAULTS_GIVE_WAY,
    "`render` is read reactively, and another function draws the element afresh: the element it replaces is gone, with its focus and any state kept on it. So the function is made once, outside anything that runs again. One written in place is made once, whatever signals it reads: `render={(props) => <a {...props()} href={href()} />}`. One that a call makes (`render={linkTo(href())}`) is another each time what the call reads changes: read the signal inside the function instead. A `Primitive`'s `render` is the same.",
    'A part that draws a `<button>` writes `type="button"`, so that it never submits a form by accident; a `type` given to the part wins (`<Button type="submit">`), and with `as` on another element (`as="a"`) it writes none. `props()` holds `type: "button"`, since the part cannot know what `render` draws: the browser takes it off an element that is not a button once it is in the page, and a server draws it unless the element leaves it out of what it spreads (a later `type={undefined}` does not take it out, as Solid merges props): `<a {...(({ type, ...rest }) => rest)(props())} href="/x" />`. With `nativeButton={false}`, a link that navigates stays a link, with no `role`, no `tabindex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabindex="-1"` and `aria-disabled`. `props()` holds `role: "button"` and `tabindex: "0"` until `render`\'s element is in the page, where a link loses them, and a server draws them unless the link leaves them out of what it spreads, as `type` (and keeps `tabindex` when it is disabled): `<a {...(({ type, role, tabindex, ...rest }) => rest)(props())} href="/x" />`.',
    '`state()` is the part\'s state, read from the part\'s `data-*` attributes listed below, camel-cased: `data-open` is `state().open === true`, `data-side="bottom"` is `state().side === "bottom"`, `data-starting-style` is `state().startingStyle`, and a state that does not hold is absent. Two roots give more beside them: `Carousel.Root` what it is at (`index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext`, `playing`, `CarouselState`), and `MessageScroller.Root` where the reader is (`currentItem`, `itemsInView`, `MessageScrollerState`).',
    "`props().children` is what the part holds: the children it was given, or the text it writes (`Meter.Value`, `Select.Value`, `Calendar.Heading`, a toast's `Title`), then a form control's hidden native input. An element that spreads `props()` and writes no children holds them; one that writes its own places `props().children` among them, or a control is drawn that no form reads. `props().ref` is the part's, and a `ref` given to the part gets the same element. A handler given to a part is typed with the event's `preventKiranaHandler()` (`PartEvent`, exported by the package).",
    "Controlled: `value={value()}` with `onValueChange`. Uncontrolled: `defaultValue`.",
    'A part drawn on an element that has a `disabled` attribute of its own (a `<button>`, an `<input>`, a `<fieldset>`) takes for its `disabled` what that element takes: `""` is present, so `true`. Solid\'s JSX types such an attribute `boolean | ""`, so a wrapper that spreads its element\'s props onto the part hands it over as it is.',
    "A part that draws a list gives each entry to its function child: `{(segment) => …}`. The child is called once for each entry, as `<For>` calls its own.",
    "A part that is one item (for example `Carousel.Item` and `Carousel.Indicator` by `index`, `Otp.Slot` by `index`, a segment by `segment`, `Toast.Root` by `toast`, `Calendar.HeadCell` by `weekday`, `Calendar.Cell` and `Calendar.Day` by `date`, `Pagination.Item` by `page`, `DatePicker.Preset` by `value`, `DatePicker.Field` by `range`) reads that prop once: it is that item for as long as it is in the page, so a part for another item is drawn again, keyed, as the list parts draw theirs.",
    "A part that says a value gives it to a function child, as accessors, to draw something else: `<Select.Value>{(value, label) => <>{label()}</>}</Select.Value>` (with `multiple`, `(values, labels)`, in the items' order), `<Slider.Value>{(text, values) => …}</Slider.Value>`.",
    "A `Positioner`'s `anchor` is an element, an object with `getBoundingClientRect`, or a function that gives one of those: a signal's accessor, or `() => element` for a variable a `ref` fills.",
    "Each part's props are a type of the same entry, named for the part alone, without the component's name: `Tabs.Root`'s are `RootProps`, `Tabs.Tab`'s `TabProps`, `Tabs.Panel`'s `PanelProps` (`import type { RootProps, TabProps } from \"@kirana-ui/solid/tabs\"`); a component of one part names them for itself (`ButtonProps`). They are the part's own props listed below, `as`, `render`, and the attributes of the element it draws.",
  ],
  angular: [
    "Each part is a standalone directive on the caller's own element: `<button kpDialogTrigger>`. A template uses only the directives its component imports: put every directive the template writes in the component's `imports`, each by its class (the import line of each component below names them all).",
    "The package has one entry for the components: every directive is imported from `@kirana-ui/angular`.",
    "Props are inputs. Bind them (`[defaultValue]=\"'a'\"`): a static attribute stays on the element. An `id` is given as `[kpId]`.",
    "A part writes its role, ARIA and state attributes on its element over the element's own, as a part's own win on the other frameworks: `<button kpCollapsibleTrigger aria-expanded=\"true\">` says the part's `aria-expanded`. An attribute the part has no value for is the element's (`aria-controls=\"note\"` while the panel is not in the page), and the element's own comes back when the part stops giving one. Do not bind an attribute a part writes (`[attr.data-selected]`): Angular writes a binding again only when its value changes, and the part then no longer wins. A design system that wants other values writes attributes of its own names (`data-day-selected=\"true\"`), or styles the library's (`[data-selected]`).",
    `Not so what a part writes as a default, which it works the same without, and its entry says so: an \`id\` its field names it by, a name, a role description, a message scroller's roles. Such a default is one of ${DEFAULT_ATTRIBUTES}, and one the element has when the part is bound wins over it: written in the template (\`aria-label="Afficher"\`), or bound there (\`[attr.aria-label]="name()"\`), which Angular writes before the part is bound and goes on writing. Such a binding always holds a value: once it holds \`null\` or \`undefined\` the attribute is gone, and the part does not put its own back. The words among them are the root's too, for every part at once: its \`labels\`, or a password input's \`toggleLabels\`.`,
    "A part that writes its own text (`kpCalendarHeading`, `kpMeterValue`, `kpProgressValue`, `kpSliderValue`, `kpSelectValue`, `kpComboboxValue`, `kpFieldError`, a toast's title, description and action) writes it only while its element has no content of its own: `<h2 kpCalendarHeading>{{ caption() }}</h2>` says the caption, and the heading is still the live region read out as the month changes.",
    'A part on a `<button>` writes `type="button"`, so that it never submits a form by accident, unless the element has a `type` of its own (`<button kpButton type="submit">`); a part on an element that is not a button (`<a kpTooltipTrigger href="/x">`) writes none. A button on a link that navigates stays a link: `<a kpButton [nativeButton]="false" href="/x">` is given no `role`, no `tabindex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabindex="-1"` and `aria-disabled`.',
    'A value binds two ways with `[(value)]` (`[(open)]`, `[(page)]` …); the output with the details is `(valueChanged)="…($event.value, $event.details)"` (`(openChanged)`, `(pageChanged)` …). Below, `[(name)]` is such a model and `(name)` an output.',
    'A part that draws a list is structural and gives each entry: `*kpDateFieldSegments="let segment"`.',
    "A structural directive's own value is written after its name, and its other inputs after a semicolon: `*kpTabsPanel=\"'account'; keepMounted: true\"`.",
    "A select's value written structurally draws its own content with what is chosen: `<span *kpSelectValue=\"let shown\">{{ shown.label }}</span>` (`shown.value`, `shown.label`; with `multiple`, `shown.values` and `shown.labels`, in the items' order).",
    "A positioner's `[anchor]` is an element (a template variable, `#box`), an `ElementRef`, an object with `getBoundingClientRect`, or a function that gives one of those (a `viewChild` signal).",
    "A directive with a type parameter (`Generic:` on its line below) is typed by what its template binds, under strict templates. One input decides the type, and every other that holds a value is checked against it: `[items]` for a combobox and a select (`[(value)]` where there are none), `[(value)]` or `[value]` for any other root, `[defaultValue]` too where the value is a list, and `[mode]` for a calendar and the pickers. Angular's compiler gives every input a template leaves out `any`, so where nothing decides it `Value` is `any` (a combobox or a select with neither items nor a value, tabs or a radio group with only `[defaultValue]`) or `unknown` (a list with neither), and `$event.value` goes unchecked: bind what decides it, or give the handler's parameter its type (`(valueChanged)=\"choose($event.value)\"` with `choose(plan: Plan | null)`).",
    "Angular 20 and later, with signals; it renders on a server and hydrates.",
    "What the other frameworks call `PortalProvider` and `DirectionProvider` are the directives `kpPortalProvider` (`[container]`) and `kpDirection` here, and `useDirection` is `injectDirection()`.",
  ],
}

/** What a tooltip's wait is, and how a design system changes it: no provider, on any framework. */
const TOOLTIP_WAIT =
  "Tooltips need no provider: one is open at a time across the page, and while one shows the next opens without its wait, by themselves. A tooltip waits 600 ms before it opens (a hover card 600 ms, and 300 ms before it closes)."

/**
 * A component composed with another, said by hand where its own parts do not show it: the
 * code each framework writes (React's and Vue's are rendered on a server by hand to check
 * what the trigger draws), then what holds on every framework.
 */
const COMPOSED: Record<string, { code: Record<Adapter, string[]>; said: string }> = {
  ColorPicker: {
    code: {
      react: [
        '<ColorPicker.Root defaultValue="#3b82f6">',
        "  <Popover.Root>",
        '    <ColorPicker.Swatch render={<Popover.Trigger aria-label="Colour" />} />',
        "    <Popover.Portal><Popover.Positioner><Popover.Popup>",
        "      <ColorPicker.Area><ColorPicker.AreaThumb /></ColorPicker.Area>",
        '      <ColorPicker.ChannelSlider channel="hue">',
        "        <ColorPicker.ChannelSliderTrack><ColorPicker.ChannelSliderThumb /></ColorPicker.ChannelSliderTrack>",
        "      </ColorPicker.ChannelSlider>",
        "    </Popover.Popup></Popover.Positioner></Popover.Portal>",
        "  </Popover.Root>",
        "</ColorPicker.Root>",
      ],
      vue: [
        '<ColorPicker.Root default-value="#3b82f6">',
        "  <Popover.Root>",
        '    <ColorPicker.Swatch as-child><Popover.Trigger aria-label="Colour" /></ColorPicker.Swatch>',
        "    <Popover.Portal><Popover.Positioner><Popover.Popup>",
        "      <ColorPicker.Area><ColorPicker.AreaThumb /></ColorPicker.Area>",
        '      <ColorPicker.ChannelSlider channel="hue">',
        "        <ColorPicker.ChannelSliderTrack><ColorPicker.ChannelSliderThumb /></ColorPicker.ChannelSliderTrack>",
        "      </ColorPicker.ChannelSlider>",
        "    </Popover.Popup></Popover.Positioner></Popover.Portal>",
        "  </Popover.Root>",
        "</ColorPicker.Root>",
      ],
      svelte: [
        '<ColorPicker.Root defaultValue="#3b82f6">',
        "  <Popover.Root>",
        "    <ColorPicker.Swatch>",
        '      {#snippet child({ props })}<Popover.Trigger {...props} aria-label="Colour" />{/snippet}',
        "    </ColorPicker.Swatch>",
        "    <Popover.Portal><Popover.Positioner><Popover.Popup>",
        "      <ColorPicker.Area><ColorPicker.AreaThumb /></ColorPicker.Area>",
        '      <ColorPicker.ChannelSlider channel="hue">',
        "        <ColorPicker.ChannelSliderTrack><ColorPicker.ChannelSliderThumb /></ColorPicker.ChannelSliderTrack>",
        "      </ColorPicker.ChannelSlider>",
        "    </Popover.Popup></Popover.Positioner></Popover.Portal>",
        "  </Popover.Root>",
        "</ColorPicker.Root>",
      ],
      solid: [
        '<ColorPicker.Root defaultValue="#3b82f6">',
        "  <Popover.Root>",
        '    <ColorPicker.Swatch render={(props) => <Popover.Trigger {...props()} aria-label="Colour" />} />',
        "    <Popover.Portal><Popover.Positioner><Popover.Popup>",
        "      <ColorPicker.Area><ColorPicker.AreaThumb /></ColorPicker.Area>",
        '      <ColorPicker.ChannelSlider channel="hue">',
        "        <ColorPicker.ChannelSliderTrack><ColorPicker.ChannelSliderThumb /></ColorPicker.ChannelSliderTrack>",
        "      </ColorPicker.ChannelSlider>",
        "    </Popover.Popup></Popover.Positioner></Popover.Portal>",
        "  </Popover.Root>",
        "</ColorPicker.Root>",
      ],
      angular: [
        "<div kpColorPicker [defaultValue]=\"'#3b82f6'\">",
        "  <ng-container kpPopover>",
        '    <button kpPopoverTrigger kpColorPickerSwatch aria-label="Colour"></button>',
        "    <ng-template kpPopoverPortal><div kpPopoverPositioner><div kpPopoverPopup>",
        "      <div kpColorPickerArea><div kpColorPickerAreaThumb></div></div>",
        "      <div kpColorPickerChannelSlider [channel]=\"'hue'\">",
        "        <div kpColorPickerChannelSliderTrack><div kpColorPickerChannelSliderThumb></div></div>",
        "      </div>",
        "    </div></div></ng-template>",
        "  </ng-container>",
        "</div>",
      ],
    },
    said: "A picker that opens from a swatch is a `Popover` inside the picker's root, the swatch drawn as its trigger (a `<button>`, given the swatch's `--color`); the parts in the popup find the picker through the portal. The root's `--color` does not reach them, since the portal is drawn at the end of `<body>`: a part in the popup paints from its own variables, listed below.",
  },
}

/** "For a design system": what a component library built on the parts writes, per framework. */
const DESIGN: Record<Adapter, string[]> = {
  react: [
    "For an element of your own that takes `render` (a badge, a breadcrumb's link): `import { useRender, mergeProps } from \"@kirana-ui/react/use-render\"`. `useRender({ render, defaultTagName, props, state, ref })` returns the element, by the same rule: `props` lie under the `render` element's own props, classes joined, styles merged, both handlers of an event run, every ref gets the element. `state` is given to a function `render` and written on the element as `data-*` attributes, under `props`: `true` is present and empty, `false`, `null` and `undefined` are absent, anything else is its text, and `isActive` is `data-is-active`. `mergeProps(...props)` is for a component's own props and its caller's: a later set wins an attribute, classes are joined, styles merged, the handlers of an event run in order, and `event.preventKiranaHandler()` stops those after it.",
    `${TOOLTIP_WAIT} A design system whose tooltips open at once passes \`delay\` on its own root: \`function MyTooltip(props: ComponentProps<typeof Tooltip.Root>) { return <Tooltip.Root delay={0} {...props} /> }\` (its caller's \`delay\` still wins).`,
  ],
  vue: [
    'For an element of your own that takes `as` and `as-child` (a badge, a breadcrumb\'s link): `import { Primitive } from "@kirana-ui/vue/primitive"`. `<Primitive as="span">` draws that element (a `div` by default) with the attributes it is given; `<Primitive as-child>` draws the element in its slot, by the same rule: the slotted element\'s own props lie over the attributes on the `Primitive`, classes joined, styles merged, both listeners of an event run.',
    'A template ref on a part (`<MessageScroller.Root ref="root">`, `useTemplateRef("root")`) is the part\'s component instance, as on any component, not its element. `elementOf(root.value)`, from `@kirana-ui/vue/runtime`, is the element the part draws, or with `as-child` the slotted element: read it once the component is mounted (`onMounted`, or a `watch` on the ref), as the ref is `null` before. `root.value.$el` is the same element only while the part has one root element: with `as-child` over a component of several roots it is a text node, the fragment\'s start, which `elementOf` steps past. A ref written on the slotted element itself (`<Dialog.Trigger as-child><a ref="link" href="/x">`) is that element, kept beside the part\'s own; `elementOf` takes an instance, and gives `null` for an element. A part that draws no element (a root that only provides, a portal) has none to give: `elementOf` on it finds an element that is not its own. A `Primitive` is reached the same way.',
    `${TOOLTIP_WAIT} A design system whose tooltips open at once passes \`delay\` on its own root: \`<Tooltip.Root :delay="0" v-bind="$attrs">\` in its own component (its caller's \`delay\` still wins).`,
  ],
  svelte: [
    "For an element of your own that takes `as` and `child` as a part does (a badge, a breadcrumb's link): `import { Primitive, mergeProps } from \"@kirana-ui/svelte/primitive\"`. `<Primitive as=\"span\" {...mergeProps({ class: \"badge\" }, rest)} state={{ active }} />` draws that element (a `div` by default) with the attributes it is given; given a `child` snippet it draws none and hands the snippet `{ props, state }`, to spread on the caller's own element, as a part's `child` is. `state` is written on the element as `data-*` attributes, under the attributes given: `true` is present and empty, `false`, `null` and `undefined` are absent, anything else is its text, and `isActive` is `data-is-active`. `mergeProps(...props)` is for a component's own props and its caller's, by a part's rule: a later set wins an attribute (one it leaves `undefined` stays), classes are joined (lists and objects of conditions too), styles merged, the handlers of an event run in order and `event.preventKiranaHandler()` stops those after it, and every attachment is kept. Its element is reached as a part's is, with an attachment: `<Primitive as=\"aside\" {@attach (element) => observe(element)} />` gives the element it draws, or through `child` the caller's own, whose `{...props}` carries the attachment; a wrapper that spreads its props on a `Primitive` or a part passes its caller's attachments on with them. There is no `bind:ref`, on the parts as on `Primitive`: `bind:this` on a component gives the component. Its props type is `PrimitiveProps<Tag, State>`.",
    `${TOOLTIP_WAIT} A design system whose tooltips open at once passes \`delay\` on its own root: \`<Tooltip.Root delay={0} {...rest}>\` in its own component (its caller's \`delay\` in \`rest\` still wins).`,
  ],
  solid: [
    "For an element of your own that takes `as` and `render` as a part does (a badge, a breadcrumb's link): `import { Primitive, mergeProps } from \"@kirana-ui/solid/primitive\"`. `<Primitive as=\"span\" {...mergeProps({ class: \"badge\" }, props)} state={{ active: active() }} />` draws that element (a `div` by default) with the attributes it is given; with `render={(props, state) => <a {...props()} />}` it draws the caller's own instead, given the props and the state as accessors, as a part's `render` is (`props().children` is what it holds). `state` is written on the element as `data-*` attributes, under the attributes given: `true` is present and empty, `false`, `null` and `undefined` are absent, anything else is its text, and `isActive` is `data-is-active`. `mergeProps(...props)` is for a component's own props and its caller's, by a part's rule: a later set wins an attribute (one it leaves `undefined` stays), classes are joined, styles merged, the handlers of an event run in order and `event.preventKiranaHandler()` stops those after it, and every `ref` gets the element. It reads its sets when a prop is read, so the props stay reactive. It is not solid-js's `merge`, where a later class replaces an earlier one. Its props type is `PrimitiveProps<Tag, State>`.",
    `${TOOLTIP_WAIT} A design system whose tooltips open at once passes \`delay\` on its own root: \`<Tooltip.Root delay={0} {...props} />\` in its own component (its caller's \`delay\` still wins).`,
  ],
  angular: [
    'A design system\'s part is a directive of its own that hosts the primitive\'s: `@Directive({ selector: "[uiDialog]", hostDirectives: [{ directive: KpDialog, inputs: ["kpId", "open", "defaultOpen"], outputs: ["openChange", "openChanged"] }] })`. Angular binds a host directive\'s inputs and outputs only where the host exposes them (`inputs`, `outputs`, each `"name"` or `"name: alias"`): expose what its callers set, and give the rest yourself (below). Its own host bindings (`host: { class: "…", "[attr.data-size]": "size()" }`) join the element\'s: classes are joined, and both handlers of an event run. An element of the design system\'s own (a badge) is such a directive with no primitive: nothing of the library\'s is needed for it.',
    "The primitives' selectors, classes and tokens are `kp…` (`[kpDialog]`, `KpDialog`, `KP_FIELD`), the prefix of a base layer, so that a design system's own names never meet them: name yours as you like, `[ui…]`, `[my…]` or `kui…` (`[kuiDialog]` hosting `KpDialog`). What the prefix keeps out: two directives with one selector in one template's `imports` both match the element, silently (Angular says nothing), so a part would be made twice, and a design system's component whose selector is the primitive's matches again on the element its own template writes the primitive on, and recurses.",
    "A model's output, `openChange` beside `[(open)]` (`valueChange`, `pageChange` …), carries the model's type, `boolean | undefined` for `open`: its first value can be the `undefined` the model starts with. Expose it with the model's input for a two-way `[(open)]` on the design system's directive, or expose `openChanged` for the change with its details.",
    "A part that comes and goes is structural (`*kpDialogPortal`), and an attribute cannot put a structural directive around its own element: draw it in a component's template around `<ng-content />`. `@Component({ selector: \"[uiDialogContent]\", imports: [KpDialogPortal, KpDialogBackdrop, KpDialogPopup], template: `<ng-template kpDialogPortal><div kpDialogBackdrop></div><div kpDialogPopup><ng-content /></div></ng-template>` })`. A part given to it (`<h2 uiDialogTitle>`) is made where it is written, so it finds its root there, inside the design system's `[uiDialog]`, not where it is drawn: the title labels the popup.",
    "What a design system's content component is given through `<ng-content />` is made once, with the page, and only moved into the popup each time it opens: it keeps what it holds while the popup is closed, as the other frameworks' content does not. What must be new on each opening goes inside `*kpPopupContent` there: `<div uiDialogContent><form *kpPopupContent>…</form></div>`. Its template is drawn as the popup's content comes into the page, in the popup, and destroyed with everything in it once the popup has closed and its exit has ended: a long list's virtualizer, a form that opens empty, a component that loads what it shows. It follows the nearest popup's root around it (`kpSelect`, `kpCombobox` or `kpAutocomplete`, `kpMenu`, `kpContextMenu` or `kpMenuSubmenuRoot`, `kpPopover`, `kpDialog`, `kpAlertDialog` or `kpDrawer`, `kpTooltip`, `kpHoverCard`, `kpNavigationMenuItem`, `kpTour`, `kpTriggerMenu`, `kpDatePicker`), and a server draws none. What is written inside a portal's own template (`<ng-template kpDialogPortal>`) is drawn on each opening already.",
    "`hostInputs(directive, given)` gives a primitive the design system hosts its inputs, where its callers do not: call it in the hosting directive's constructor or a field initialiser, with each value a function read like a signal, so one worked out from the design system's own inputs follows them: `hostInputs(KpTooltip, { delay: () => 0, disabled: computed(() => !this.collapsed()) })`, `hostInputs(KpCommand, { filter: computed(() => (this.shouldFilter() ? undefined : null)) })`, `hostInputs(KpTooltipPositioner, { sideOffset: () => 4 })`. An input the element binds, one the host exposes and its caller writes, wins over what is given. It is typed against the primitive's inputs (`HostInputs<KpTooltip>`, `InputsOf<KpTooltip>`), and an input that does not reach the component (a structural directive's own value, a trigger's own waits) throws when the primitive starts. No subclass of a primitive is needed for any of this.",
    "A model is given as any input is: `hostInputs(KpOtp, { value: this.code })` holds the primitive's value for it, and what is typed is told through the primitive's `valueChange`, which the host exposes to hear it. A value of `undefined` gives nothing: the primitive's own input stands, so a model given `undefined` is the primitive's to hold, as if no host had named it.",
    'A root whose kind is an attribute takes it as an input of the same name too, since a host directive has no attribute of its own to write: `kpDrawer` on `KpDialog`, `kpContextMenu` on `KpMenu`, `kpAutocomplete` on `KpCombobox`. A design system\'s drawer gives it: `@Directive({ selector: "[uiDrawer]", hostDirectives: [{ directive: KpDialog, inputs: ["open", "swipeDirection"] }] }) class UiDrawer { constructor() { hostInputs(KpDialog, { kpDrawer: () => true }) } }`; a context menu `hostInputs(KpMenu, { kpContextMenu: () => true })`, an autocomplete `hostInputs(KpCombobox, { kpAutocomplete: () => true })`. Without it the root is a plain dialog, menu or combobox, whatever else it is given: a drawer\'s `swipeDirection` and `snapPoints` do nothing (the console says so in development), and a context menu does not open at the pointer. It is read once, as the root is made.',
    "A required input (`input.required`) is one Angular makes every host expose (`inputs: [\"value\"]`) and every caller then bind, so `hostInputs` cannot give it: what is bound on the element wins. The required ones name the part itself, where nothing honest could stand in: an item's `value` in a select, a listbox, a combobox, a radio group, a segmented control, a menu's radio group and tabs (`kpTabsPanel` too), a combobox chip's `value` (what its remove button takes away), the `value` of a progress bar and a meter, a toast's `toast` and its viewport's `toaster`, a pagination's `count`, and the `index`, `date`, `weekday`, `segment` and `page` of a part drawn for each place (a slot, a slide, a day, an entry). Expose each and let the design system's caller bind it, as `kuiComboboxItem` exposes `value`; a command item's `value` is not required, since its `label` or its text stands for it, so a host may give it.",
    "Hosts inside hosts (`kuiPin` hosting `kuiCode` hosting `KpOtp`) may each give the same input: the outermost wins, since Angular makes a host directive before the directive that hosts it, and an outer host that gives `undefined` leaves the input to the one inside it. An outer host cannot expose again what the inner one exposes (Angular exposes a host directive's own inputs only): it takes such an input itself and gives it, `hostInputs(KpOtp, { kpId: this.kpId, length: this.length })`. Two directives side by side on one element that give the same input to a primitive one of them hosts follow the order of the template's `imports`, which nothing on the element shows: give each input from one of them. One primitive hosted twice on one element is refused by Angular in development.",
    'A hosting directive names a part through the root it hosts: `hostInputs(KpFileUpload, { labels: () => this.words() })` words every part of the root, and follows a change. A fixed word is a static attribute of its host (`host: { "aria-label": "Afficher" }`), which the element has before the part is bound, so it wins as the element\'s own does. A host binding is neither (`host: { "[attr.aria-label]": "name()" }`): Angular writes it after the part is bound, so it lies over the part\'s name only until the part says another, and one that holds `undefined` takes the name away altogether. A name the design system\'s caller writes on the element still wins, with nothing bound by the directive. One thing takes that from the caller: an input of the hosting directive\'s own named as the attribute (`input(undefined, { alias: "aria-label" })`). Angular gives a caller\'s `[aria-label]` to that input and writes nothing on the element, so the part\'s name stands. Declare no input named `aria-label` or `aria-roledescription` on a directive that hosts a part: the caller\'s `[aria-label]` is then the element\'s own, and wins. A written `aria-label="…"` and an `[attr.aria-label]` reach the element either way.',
    `${TOOLTIP_WAIT} A design system whose tooltips open at once gives \`delay\` to the tooltip it hosts: \`hostInputs(KpTooltip, { delay: () => 0 })\`, exposing \`delay\` so a caller can still set it.`,
  ],
}

/** Where a long list's virtualizer goes on Angular, said after what every framework shares. */
const ANGULAR_LONG_LIST =
  "Its virtualizer is made with the list each time the popup opens, so it starts at the top of each new list and is asked for the chosen row there: given to a design system's content component, the rows and the element they are drawn in go inside `*kpPopupContent`, since content given through `<ng-content />` is made once."

/** What holds on every framework: said by hand, once, and held by the conformance run. */
const SHARED = [
  "No CSS is shipped and no styles are injected. A part is styled by its element, its `class`, and the attributes and CSS variables listed for it below.",
  'A boolean state is an attribute that is present or absent (`[data-open]`), never `="false"`.',
  "An entrance starts from `[data-starting-style]` and an exit ends at `[data-ending-style]`: write the hidden style under both and transition between. A part leaves the page when its own motion has ended.",
  'A part said below to be hidden at times ("hidden while editing", "hidden unless its step is the one shown", a filtered item) stays in the page with the `hidden` attribute then. A `display` the design sets on it wins over the browser\'s `[hidden] { display: none }` and shows it all the time: set it under `:not([hidden])`, or not at all.',
  "A value is controlled when it is given (`value`) and the component's own when it is not (`defaultValue`). `open`/`defaultOpen` and the others pair the same way.",
  "A control with a `name` is submitted with the form around it and follows the form's reset. Inside a `Field` it is the field's control.",
  "A long list draws only the rows in view, with a virtualizer of the page's own: Listbox, Select, Combobox, Autocomplete and Command take `virtualized` on the root, a `ListCollection` of every row (`count`, `label(index)` for typing, `disabled(index)`, `indexOf(value)` for where a list opens, and `scrollToIndex(index)`, the virtualizer's own scroll), and each item drawn takes its `index`. The items go where the anatomy puts them, in an element of the page's own as tall as every row. The keys then move by place: a row that is not drawn is asked for and takes the highlight as it arrives, and each row says `aria-setsize` and `aria-posinset`. A combobox, an autocomplete and a command filter nothing then: the collection is what is left, so a long command menu is a Command whose collection the page filters by the text `onInputValueChange` tells it.",
  "`PortalProvider` (`container`) says where the popups inside it are drawn, in place of the end of `<body>`: a shadow root's host, a full-screen element.",
  'A modal popup makes the page around it inert, but for what speaks over it, wherever the page keeps that: a live region (`aria-live` but `"off"`, `role="status"`, `role="alert"`, `<output>`), so a toaster in the app\'s root is read and pressed over an open dialog. A press there is not a press outside, and closes nothing under it. An element of the page\'s own that is to stay usable over a modal (a chat widget, a toaster that is no live region) is given `data-over-modal`; what is seen over the backdrop is the design\'s, by `z-index`. A `role="log"` is not kept: a conversation is the page\'s content.',
]

/**
 * Who holds a value, where a value given plainly is not one the caller holds: Svelte's bindable
 * props and Angular's models are written by the component itself, and a custom element keeps
 * what it was given. The line of `SHARED` is what React, Vue and Solid do.
 */
const HELD_VALUE: Partial<Record<Adapter | "web", string>> = {
  svelte:
    "A value is shared with the caller when it is bound (`bind:value`), the caller's to decide through a function binding or a callback that refuses the change, as said above, and the component's own when it is not given (`defaultValue`). Given plainly (`value={current}`) it is what the component goes to each time the caller's value changes, not a value the caller holds. `open`/`defaultOpen` and the others pair the same way.",
  angular:
    "A value is shared with the caller when it is bound two ways (`[(value)]`), and the component's own when it is not given (`[defaultValue]`). Bound one way (`[value]=\"current\"`) it is what the component goes to each time the caller's value changes, not a value the caller holds: the directive writes what was chosen into its own model, so the press shows even when `current` stays as it was. A caller who decides refuses the change, with `$event.details.cancel()` in its output (`(valueChanged)`). `[(open)]`/`[defaultOpen]` and the others pair the same way.",
  web: "A value the page gives (`value`) is the element's to hold from then on: a change is written to the same property, unless the page's listener keeps it with `event.preventDefault()`, and the page changes it by writing the property. `default-value` says only where it begins. `open`/`default-open` and the others pair the same way.",
}

/** What holds on every framework, in this one's terms where they differ. */
const shared = (adapter: Adapter | "web"): string[] =>
  SHARED.map((each) =>
    each.startsWith("A value is controlled") ? (HELD_VALUE[adapter] ?? each) : each
  )

/** How an anatomy is read: said once, in every file. */
const ANATOMY =
  "Each component's \"Anatomy\" is where its parts go: a part is written inside the part it is indented under, with elements of your own between them where the design needs any. `(optional)` marks a wrapper that may be left out, what it holds then written where the wrapper would be; `(repeated)` a part written once for each entry (an item, a tab, a toast), or any number of times; `(as above)` a part drawn in full where it first appears. It is the library's own data (`inside`, `optional` and `repeated` on each part of `@kirana-ui/vocabulary`), held against the pages the library is tested with: write a part nowhere else."

const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
const code = (text: string) => `\`${text}\``

/** A part as its framework writes it: `<Tabs.Tab>`, `<Button>`, `[kpTabsTab]`. */
function written(adapter: Adapter, component: ComponentReference, part: PartReference): string {
  if (adapter !== "angular") {
    return component.parts.length === 1 && part.part === "Root" && component.lone
      ? `<${component.name}>`
      : `<${component.name}.${part.part}>`
  }
  const selectors = part.directive!.selector.split(/,\s*/)
  // A directive that is several components' root is written as this one's.
  return selectors.find((each) => each.includes(`kp${component.name}]`)) ?? selectors[0]!
}

/** The attribute a directive is written as: `[kpTabsPanel]` is `kpTabsPanel`. */
const attribute = (selector: string) => /\[(\w+)\]/.exec(selector)?.[1] ?? selector

/**
 * The name React gives a prop another framework names its own way, to find the one comment
 * the five share: Vue's `valueChange` and Angular's `valueChanged` are `onValueChange`.
 */
export function canonical(adapter: string, prop: Prop, directive?: string): string {
  if (adapter === "vue" && prop.kind === "emit") {
    if (prop.name.startsWith("update:")) return prop.name
    return `on${prop.name[0]!.toUpperCase()}${prop.name.slice(1)}`
  }
  if (adapter === "angular") {
    if (prop.name === "kpId") return "id"
    if (prop.kind === "output") {
      const name = prop.name.replace(/Changed$/, "Change")
      return `on${name[0]!.toUpperCase()}${name.slice(1)}`
    }
    // An input written under the directive's name, or with it before its own, is the member.
    if (prop.member) return prop.member
    if (directive && prop.name.startsWith(directive) && prop.name !== directive)
      return camel(prop.name.slice(directive.length))
  }
  return prop.name
}

/** The comment for a prop: its own, or the one React's same part carries for the same prop. */
function comment(
  adapter: Adapter,
  component: string,
  part: PartReference,
  prop: Prop,
  react: AdapterReference
): string {
  if (prop.doc) return prop.doc
  const theirs = react.components.get(component)?.parts.find((each) => each.part === part.part)
  const name = canonical(adapter, prop, part.directive && attribute(part.directive.selector))
  return theirs?.props.find((each) => each.name === name)?.doc ?? ""
}

const DEFAULT = /\bDefault:? `/

/** A default the core writes that is said as it is: a number, a text, `true`. */
const LITERAL = /^(-?\d+(?:\.\d+)?|"[^"]*"|true)$/

/**
 * The defaults the core states in code for a component's controller, by prop: the value after
 * `??` where it reads the prop (`props.peek().loop ?? true`), a constant it names there
 * (`?? NAVIGATION_DELAY`, `const NAVIGATION_DELAY = 50`), or a value the component's own file
 * hands the maker it shares with another (`?? kind.delay`, the tooltip's `createHoverPopup(props,
 * { delay: 600 })`). Read from the component's file, then the files it imports; the first wins.
 * A default worked out from something else (a field's name, another prop) is none of these, and
 * stays in the prop's comment.
 */
export function coreDefaults(component: string): Map<string, string> {
  const found = new Map<string, string>()
  const seen = new Set<string>()
  const own = `${kebab(component)}.ts`
  const exists = (file: string) => existsSync(join(ROOT, "packages/core/src", file))
  const ownText = exists(own) ? read(`packages/core/src/${own}`) : ""
  const look = (file: string) => {
    if (seen.has(file) || !exists(file)) return
    seen.add(file)
    const text = read(`packages/core/src/${file}`)
    for (const [, name, given] of text.matchAll(
      /props\.(?:peek|get)\(\)\.(\w+) \?\? ([\w."-]+)/g
    )) {
      if (found.has(name!)) continue
      let value = given!
      if (/^[A-Z][A-Z_]+$/.test(value))
        value = new RegExp(`const ${value} = ([^\\n;]+)`).exec(text)?.[1]?.trim() ?? value
      const handed = /^\w+\.(\w+)$/.exec(value)
      if (handed) value = new RegExp(`\\b${handed[1]}:\\s*([^,}\\s]+)`).exec(ownText)?.[1] ?? value
      if (LITERAL.test(value)) found.set(name!, value)
    }
    // Another component's maker this one hands its own props to: its defaults are this one's.
    for (const [, names, next] of text.matchAll(/import \{([^}]*)\} from "\.\/([\w-]+\.ts)"/g)) {
      const makers = names!.split(",").map((each) => each.trim())
      if (makers.some((each) => each && text.includes(`${each}(props`))) look(next!)
    }
  }
  look(own)
  return found
}

/**
 * What a comment says a prop's default is, where it says it as a value (`Default \`true\``,
 * `Default: 24`, `Default 1`); a comment that says it in words ("the default", "Default: they
 * do") is taken as saying it, and is not compared.
 */
function saidDefault(doc: string): string | undefined {
  const value = /\bDefault:?\s+(`[^`]+`|-?\d+(?:\.\d+)?\b|true\b|false\b)/.exec(doc)?.[1]
  return value?.replace(/^`(.*)`$/, "$1")
}
const SAYS_DEFAULT = /\bdefault\b/i
const unquoted = (value: string) => value.replace(/^"(.*)"$/, "$1")

function propLine(
  adapter: Adapter,
  component: string,
  part: PartReference,
  prop: Prop,
  react: AdapterReference,
  models: Set<string>,
  problems: Problem[],
  indent: string,
  defaults: Map<string, string>
): string | undefined {
  const own = part.directive && attribute(part.directive.selector)
  let signature = `${prop.name}${prop.optional ? "?" : ""}: ${prop.type}`
  const said: string[] = []
  if (adapter === "vue" && prop.kind === "emit") {
    // `update:value` is what `v-model:value` hears: said on the prop it binds.
    if (prop.name.startsWith("update:") && models.has(prop.name.slice(7))) return undefined
    signature = `@${kebab(prop.name)}: ${prop.type}`
  }
  if (adapter === "angular") {
    if (prop.kind === "output") signature = `(${prop.name}): ${prop.type}`
    else if (prop.kind === "model") signature = `[(${prop.name})]: ${prop.type}`
    else if (part.directive?.structural && own && prop.name === own) {
      signature = `*${own}: ${prop.type}`
      said.push(`The directive's own value: \`*${own}="…"\`.`)
    } else if (part.directive?.structural && own && prop.name.startsWith(own)) {
      const key = camel(prop.name.slice(own.length))
      signature = `${key}${prop.optional ? "?" : ""}: ${prop.type}`
      said.push(`Written after the directive's value: \`*${own}="…; ${key}: …"\`.`)
    } else if (own && prop.name === own) {
      said.push(`The directive's own value: \`[${own}]="…"\`.`)
    }
  }
  if (!prop.optional && prop.kind !== "output") said.push("Required.")
  if (adapter === "vue" && models.has(prop.name)) said.push(`\`v-model:${prop.name}\`.`)
  if (adapter === "svelte" && prop.kind === "bindable") said.push(`\`bind:${prop.name}\`.`)
  const doc = comment(adapter, component, part, prop, react)
  if (doc) said.push(doc)
  else
    problems.push({
      rule: "props",
      adapter,
      said: `${component}.${part.part} ${prop.name} has no comment (${prop.at})`,
    })
  const stated =
    prop.kind === "emit" || prop.kind === "output" ? undefined : defaults.get(prop.name)
  const inComment = saidDefault(doc)
  if (stated && inComment !== undefined && unquoted(inComment) !== unquoted(stated))
    problems.push({
      rule: "props",
      adapter,
      said: `${component}.${part.part} ${prop.name}: its comment says the default is \`${inComment}\`, the core's is \`${stated}\``,
    })
  if (
    prop.initial &&
    !["false", "null", '""', "undefined"].includes(prop.initial) &&
    !DEFAULT.test(doc)
  )
    said.push(`Default \`${prop.initial}\`.`)
  // An input whose initial value is `undefined` leaves it to the core: the core's is its default.
  else if (stated && (!prop.initial || prop.initial === "undefined") && !SAYS_DEFAULT.test(doc))
    said.push(`Default \`${stated}\`.`)
  return `${indent}- \`${signature}\`${said.length ? `: ${said.join(" ")}` : ""}`
}

/** The props of a part as lines, the events `v-model` hears folded into the prop they bind. */
function propLines(
  adapter: Adapter,
  component: string,
  part: PartReference,
  react: AdapterReference,
  problems: Problem[],
  indent: string,
  defaults: Map<string, string> = new Map()
): string[] {
  // An older name (`@deprecated`) is left out: the reference shows Base UI's names only, and
  // the editor strikes the older one through. Vue's `update:x` goes with its `x`.
  const older = new Set(part.props.filter((each) => each.deprecated).map((each) => each.name))
  const shown = part.props.filter(
    (each) =>
      !each.deprecated && !(each.kind === "emit" && older.has(each.name.replace(/^update:/, "")))
  )
  const models = new Set(
    adapter === "vue"
      ? shown
          .filter((each) => each.kind === "emit" && each.name.startsWith("update:"))
          .map((each) => each.name.slice(7))
          .filter((name) => shown.some((each) => each.name === name && !each.kind))
      : []
  )
  return shown.flatMap(
    (prop) =>
      propLine(adapter, component, part, prop, react, models, problems, indent, defaults) ?? []
  )
}

function stateLines(part: PartDefinition): string[] {
  const lines: string[] = []
  for (const each of Object.values(part.states ?? {})) {
    const values = each.values ? `="${each.values.join(" | ")}"` : ""
    lines.push(`    - \`${each.attribute}${values}\`: ${each.description}`)
  }
  for (const [name, description] of Object.entries(part.variables ?? {})) {
    lines.push(`    - \`${name}\`: ${description}`)
  }
  return lines
}

/**
 * The parts that draw an element and write no state attribute or CSS variable of their own (a
 * title, a close button), named so that a part missing from the list above is not a gap.
 */
function unmarked(
  definition: Record<string, PartDefinition> | undefined,
  spell: (part: string) => string = (part) => part
): string[] {
  const names = Object.entries(definition ?? {})
    .filter(
      ([, part]) => stateLines(part).length === 0 && !/It draws no element/.test(part.description)
    )
    .map(([name]) => code(spell(name)))
  if (names.length === 0) return []
  return [
    `${names.length > 1 ? "These parts write" : "This part writes"} no state attribute or CSS variable of ${names.length > 1 ? "their" : "its"} own: ${list(names)}.`,
    "",
  ]
}

/** Every import the text writes, for the check: the names and the module. */
export function imports(text: string): { names: string[]; module: string }[] {
  const found: { names: string[]; module: string }[] = []
  for (const [, names = "", module = ""] of text.matchAll(
    /import (?:type )?(?:\{([^}]*)\}\s*from\s*)?\\?"(@kirana-ui\/[^"\\]+)\\?"/g
  )) {
    found.push({
      names: names
        .split(",")
        .map(
          (each) =>
            each
              .trim()
              .replace(/^type /, "")
              .split(/\s+as\s+/)[0]!
        )
        .filter(Boolean),
      module,
    })
  }
  // And every entry the text names outside an import: `@kirana-ui/react/direction`.
  for (const [module] of text.matchAll(/@kirana-ui\/[a-z-]+(?:\/[a-z-]+)*(?![\w./<-])/g))
    found.push({ names: [], module })
  return found
}

const packageExports = new Map<string, Map<string, Map<string, "value" | "type">>>()

/** What every entry of a package exports, by entry. */
function exportsIn(name: string): Map<string, Map<string, "value" | "type">> {
  let found = packageExports.get(name)
  if (!found) {
    found = new Map()
    const program = programOf(name)
    for (const [entry, file] of entries(name)) found.set(entry, exportsOf(program, file))
    packageExports.set(name, found)
  }
  return found
}

/** The rule for imports: the entry is in the package's `exports`, and exports the name. */
function resolves(adapter: string, text: string, problems: Problem[]): void {
  for (const { names, module } of imports(text)) {
    const [, name = "", rest] = /^@kirana-ui\/([\w-]+)(\/.*)?$/.exec(module) ?? []
    if (!existsSync(join(ROOT, "packages", name, "package.json"))) {
      problems.push({ rule: "imports", adapter, said: `${module} is not a package` })
      continue
    }
    const entry = rest ? `.${rest}` : "."
    // The vocabulary's data is a JSON file, with nothing to name.
    if (entry.endsWith(".json")) continue
    const exported = exportsIn(name).get(entry)
    if (!exported) {
      problems.push({
        rule: "imports",
        adapter,
        said: `${module} is not an entry of @kirana-ui/${name}`,
      })
      continue
    }
    for (const each of names) {
      if (!exported.has(each))
        problems.push({ rule: "imports", adapter, said: `${module} does not export ${each}` })
    }
  }
}

/**
 * Where a name can be imported from: the adapter's own entries first, then the core's. With
 * `files`, only an entry whose export of that name is the type declared there (a component's
 * entry may export a part's props under the same name).
 */
function importable(adapter: string, name: string, files?: string[]): string | undefined {
  for (const each of [adapter, "core"]) {
    const found = [...exportsIn(each)]
      .filter(([, names]) => names.has(name))
      .map(([entry]) => entry)
      .filter((entry) => {
        if (!files) return true
        const at = declaredIn(programOf(each), entries(each).get(entry)!, name)
        return at.some((one) => files.includes(one))
      })
    if (found.length === 0) continue
    const entry = found.includes(".") ? "." : found.sort((a, b) => a.length - b.length)[0]!
    return `@kirana-ui/${each}${entry.slice(1)}`
  }
  return undefined
}

/**
 * The "Types" section: every named type the props mention, and those they mention in turn. With
 * `services`, the types the services take and give, from their own entry, but for those the
 * section has.
 */
function typesSection(
  adapter: string,
  mentioned: Named[],
  problems: Problem[],
  services?: { known: Set<string> }
): { lines: string[]; names: Set<string> } {
  const described = new Map<string, Described>()
  const queue = [...mentioned]
  while (queue.length > 0) {
    const each = queue.shift()!
    if (!each.file || !each.declaration) continue
    const found = describe(each)
    if (!found) continue
    let before = described.get(found.name)
    // An adapter's own name for a core type (`ToastRecord<Content = ReactNode>`) is the one said.
    if (before && found.files.length > before.files.length && found.files.includes(before.file)) {
      described.set(found.name, found)
      before = undefined
      continue
    }
    if (before) {
      const same = (one: Described) =>
        one.text ?? (one.members ?? []).map((member) => member.text).join(";")
      if (before.file !== found.file && same(before) !== same(found))
        problems.push({
          rule: "types",
          adapter,
          said: `${found.name} names two types: ${before.file} and ${found.file}`,
        })
      continue
    }
    described.set(found.name, found)
    queue.push(...found.mentions)
  }
  const out: string[] = []
  // A service's type: from the services' own entry, or the root's, which is then said.
  const serviceType = (name: string) =>
    ["./authoring", "."].find((entry) => exportsIn("core").get(entry)!.has(name))
  for (const each of [...described.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    if (services?.known.has(each.name)) continue
    const from = !services
      ? importable(adapter, each.name, each.files)
      : serviceType(each.name) === "."
        ? "@kirana-ui/core"
        : undefined
    // The rule: what a service names is imported from the core's public entries.
    if (services && !serviceType(each.name))
      problems.push({
        rule: "types",
        adapter,
        said: `${each.name} (${each.file}) is named by a service and exported by neither @kirana-ui/core/authoring nor @kirana-ui/core`,
      })
    // The rule: a type a prop names is imported from this package, the one a project installs.
    if (!services && !from?.startsWith(`@kirana-ui/${adapter}`))
      problems.push({
        rule: "types",
        adapter,
        said: `${each.name} (${each.file}) is not exported by @kirana-ui/${adapter}: ${from ? `only by ${from}, which an isolated install keeps out of reach` : "by no entry"}`,
      })
    const head = `\`${each.name}${each.generics.length ? `<${each.generics.join(", ")}>` : ""}\``
    const where = from ? ` (\`${from}\`)` : ""
    if (each.members) {
      out.push(`- ${head}${where}${each.doc ? `: ${each.doc}` : ""}`)
      for (const member of each.members)
        out.push(`    - \`${member.text}\`${member.doc ? `: ${member.doc}` : ""}`)
    } else {
      out.push(`- ${head}${where}: \`${each.text}\`${each.doc ? `. ${each.doc}` : ""}`)
    }
  }
  // The rule: a named type of this repository in a props line is in the section.
  for (const each of mentioned) {
    if (each.file && each.declaration && !described.has(each.name.replace(/^.*\./, "")))
      problems.push({
        rule: "types",
        adapter,
        said: `${each.name} (${each.file}) is not explained`,
      })
  }
  return { lines: out, names: new Set(described.keys()) }
}

/** What each kind of component is asked to do, from the bridge's own `KINDS` and `perform`. */
function agentKinds(): string[] {
  const text = read("packages/core/src/agent.ts")
  const kinds = [
    ...(/const KINDS[\s\S]*?\n\]/.exec(text)?.[0] ?? "").matchAll(
      /\["([\w-]+)", ('[^']*'|"[^"]*")/g
    ),
  ]
  const actions = new Map<string, string[]>()
  for (const [, kind = "", action = ""] of text.matchAll(/case "([\w-]+)\.(\w+)":/g)) {
    const known = actions.get(kind) ?? []
    if (!known.includes(action)) known.push(action)
    actions.set(kind, known)
  }
  return kinds.map(
    ([, kind = "", selector = ""]) =>
      `- \`${kind}\` (${code(selector.slice(1, -1))}): ${(actions.get(kind) ?? []).map(code).join(", ")}`
  )
}

/**
 * The kinds whose choices a step may name (a radio, a tab, a node of a tree), from the roles
 * the bridge's `resolve` matches in its `groups`, named as `KINDS` names them.
 */
function agentChoiceKinds(): string[] {
  const text = read("packages/core/src/agent.ts")
  const groups = /const groups = all\.filter\([\s\S]*?\n {4}\}\)/.exec(text)?.[0] ?? ""
  const roles = [...groups.matchAll(/'\[role="(\w+)"\]'/g)].map((each) => each[1]!)
  const kinds = [
    ...(/const KINDS[\s\S]*?\n\]/.exec(text)?.[0] ?? "").matchAll(
      /\["([\w-]+)", '\[role="(\w+)"\]'/g
    ),
  ]
  const named = kinds.filter(([, , role]) => roles.includes(role!)).map(([, kind]) => code(kind!))
  if (named.length !== roles.length)
    throw new Error(`the agent's choices name roles no kind has: ${roles.join(", ")}`)
  return named
}

/** Those kinds as a sentence says them: "`radio-group`, `tree` (a node that is shown) or `tabs`". */
function agentChoices(): string {
  const named = agentChoiceKinds().map((each) =>
    // A node inside a closed branch is not one a person sees, and not one a step finds.
    each === "`tree`" ? "`tree` (a node that is shown)" : each
  )
  return named.length < 2 ? named.join("") : `${named.slice(0, -1).join(", ")} or ${named.at(-1)}`
}

/** What `@kirana-ui/core/authoring` exports, but for its types, in the order it is written. */
function authoringNames(): string[] {
  const text = read("packages/core/src/authoring.ts").replace(/\/\/[^\n]*/g, "")
  return [...text.matchAll(/^export \{([^}]*)\}/gm)].flatMap((each) =>
    each[1]!
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)
  )
}

/** The services as lines: what each takes and gives, with the options it writes out under it. */
function servicesOf(adapter: string, problems: Problem[]): { lines: string[]; mentions: Named[] } {
  const entry = entries("core").get("./authoring")!
  const mentions: Named[] = []
  const lines = authoringNames().flatMap((name) => {
    const call = callOf(programOf("core"), entry, name)
    const line = exportLine("core", "./authoring", name, problems, adapter, call?.signature)
    mentions.push(...(call?.mentions ?? []))
    return [
      line,
      ...(call?.options ?? []).map(
        (each) => `    - \`${each.text}\`${each.doc ? `: ${each.doc}` : ""}`
      ),
    ]
  })
  return { lines, mentions }
}

/** An interface of the core as lines: each member as written, with its comment. */
function membersOf(entry: string, name: string): string[] {
  const program = programOf("core")
  const checker = program.getTypeChecker()
  const source = program.getSourceFile(entries("core").get(entry)!)!
  const symbol = checker
    .getExportsOfModule(checker.getSymbolAtLocation(source)!)
    .find((each) => each.name === name)
  const declaration = symbol?.declarations?.[0]
  if (!symbol || !declaration) throw new Error(`@kirana-ui/core${entry.slice(1)} has no ${name}`)
  const found = describe({
    name,
    file: "packages/core",
    declaration,
    checker,
  })
  return (found?.members ?? []).map(
    (each) => `- \`${each.text}\`${each.doc ? `: ${each.doc}` : ""}`
  )
}

/** Types of a core entry, each as a line with its comment and its members under it. */
function typesOf(entry: string, names: string[], problems: Problem[], adapter: string): string[] {
  return names.flatMap((name) => {
    const found = exportedAs(programOf("core"), entries("core").get(entry)!, name)
    if (!found?.doc)
      problems.push({
        rule: "exports",
        adapter,
        said: `${name} of @kirana-ui/core${entry.slice(1)} has no comment`,
      })
    return [
      `- \`${name}\`${found?.doc ? `: ${found.doc}` : ""}`,
      ...membersOf(entry, name).map((each) => `    ${each}`),
    ]
  })
}

/** A Svelte component's own comment: its file's `<!-- @component … -->`. */
function svelteDoc(entry: string, name: string): string {
  const file = entries("svelte").get(entry)!
  const from = new RegExp(`default as ${name}\\s*\\}\\s*from\\s*"([^"]+\\.svelte)"`).exec(
    readFileSync(file, "utf8")
  )?.[1]
  if (!from) return ""
  const text = readFileSync(join(file, "..", from), "utf8")
  return oneLine(/<!--\s*@component\s*([\s\S]*?)-->/.exec(text)?.[1] ?? "")
}

/** A function or a type an entry exports, as a line: its signature and its comment. */
function exportLine(
  packageName: string,
  entry: string,
  name: string,
  problems: Problem[],
  adapter: string,
  called?: string
): string {
  const found = exportedAs(programOf(packageName), entries(packageName).get(entry)!, name)
  const doc = found?.doc || (packageName === "svelte" ? svelteDoc(entry, name) : "")
  if (!doc)
    problems.push({
      rule: "exports",
      adapter,
      said: `${name} of @kirana-ui/${packageName}${entry.slice(1)} has no comment`,
    })
  const signature = `${name}${called ?? found?.signature ?? ""}`
  return `- \`${signature}\`${doc ? `: ${doc}` : ""}`
}

/**
 * How the core calls each callback, by file: `true` where a call is asked (the caller may
 * refuse it), `false` where it is only told. Read from the code, so a callback moved from one
 * kind to the other moves in the text:
 *
 *   asked   handed to a `bindable` as its `onChange` (`onChange: (value, by) => props.peek()
 *           .onOpenChange?.(value, by)`), which drops the value when `by.canceled`; or called
 *           directly with the core reading `by.canceled` in the lines after the call
 *   handed  called inside another callback the core hands to a maker
 *           (`onInputValueChange: (text, by) => props.peek().onValueChange?.(text, by)`): asked
 *           when that callback is
 *   told    any other call: the change is made already, or nothing waits on the answer
 */
function callsOf(): Map<string, Map<string, { asked: boolean; handed: string[] }>> {
  const found = new Map<string, Map<string, { asked: boolean; handed: string[] }>>()
  const folder = join(ROOT, "packages/core/src")
  for (const file of readdirSync(folder)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue
    const text = read(`packages/core/src/${file}`)
    const calls = new Map<string, { asked: boolean; handed: string[] }>()
    // `props.peek().onOpenChange?.(…)`, or a callback taken out first: `if (onFormSubmit) onFormSubmit(…)`.
    for (const match of text.matchAll(/(?:\.|(?<=[\s(]))(on[A-Z]\w*)(\?\.)?\(/g)) {
      const name = match[1]!
      if (name === "onChange") continue
      const open = match.index! + match[0].length - 1
      const given = argument(text, open)
      // A method of that name (`onClick(event) {`) is no call.
      if (/^\s*(?::[^{]*)?\{/.test(text.slice(open + given.length + 2, open + given.length + 40)))
        continue
      // The details handed on, as they are or narrowed (`by as ChangeDetails<…>`).
      const by = /(?:^|,)\s*(\w+)(?:\s+as\s+[^,]+)?\s*$/.exec(given)?.[1]
      const call = calls.get(name) ?? { asked: false, handed: [] }
      calls.set(name, call)
      if (!by) continue
      // The callback this call sits in, three lines back at most, taking the same `by`.
      const lineStart = text.lastIndexOf("\n", match.index!)
      let back = lineStart
      for (let lines = 0; lines < 3 && back > 0; lines++) back = text.lastIndexOf("\n", back - 1)
      const before = text.slice(Math.max(0, back), match.index!)
      // An arrow (`onChange: (next, by) =>`) or a method (`onChange(next, by) {`).
      const around = [
        ...before.matchAll(/\b(on[A-Z]\w*)(?:: \(([^)]*)\)[^=]*=>|\(([^)]*)\)\s*\{)/g),
      ].at(-1)
      if (around && new RegExp(`\\b${by}\\b`).test(around[2] ?? around[3]!)) {
        if (around[1] === "onChange") call.asked = true
        else call.handed.push(around[1]!)
        continue
      }
      const end = open + given.length + 2
      let after = end
      for (let lines = 0; lines < 3 && after >= 0; lines++) after = text.indexOf("\n", after + 1)
      if (new RegExp(`\\b${by}\\.canceled\\b`).test(text.slice(end, after < 0 ? undefined : after)))
        call.asked = true
    }
    if (calls.size > 0) found.set(file, calls)
  }
  return found
}

let calls: ReturnType<typeof callsOf> | undefined

/** The core's files a component's controller is made in: its own, then the makers it hands its props to. */
function filesOf(component: string): string[] {
  const out: string[] = []
  const look = (file: string) => {
    if (out.includes(file) || !existsSync(join(ROOT, "packages/core/src", file))) return
    out.push(file)
    const text = read(`packages/core/src/${file}`)
    for (const [, names, next] of text.matchAll(/import \{([^}]*)\} from "\.\/([\w-]+\.ts)"/g)) {
      const makers = names!.split(",").map((each) => each.trim())
      if (makers.some((each) => each && text.includes(`${each}(props`))) look(next!)
    }
  }
  look(`${kebab(component)}.ts`)
  return out
}

/**
 * Whether a component's caller can refuse a callback (React's name for it) with
 * `details.cancel()`: decided in the first of the component's files that calls it, or by every
 * file of the core where none of its own does. `undefined` when the core never calls it.
 */
function asked(component: string, callback: string): boolean | undefined {
  calls ??= callsOf()
  const all = calls
  const decide = (file: string, name: string, seen: Set<string>): boolean | undefined => {
    const call = all.get(file)?.get(name)
    if (!call) return undefined
    return call.asked || call.handed.some((each) => everywhere(each, seen) === true)
  }
  const everywhere = (name: string, seen = new Set<string>()): boolean | undefined => {
    if (seen.has(name)) return undefined
    seen.add(name)
    let said: boolean | undefined
    for (const file of all.keys()) {
      const one = decide(file, name, seen)
      if (one !== undefined) said = (said ?? false) || one
    }
    return said
  }
  for (const file of filesOf(component)) {
    const one = decide(file, callback, new Set())
    if (one !== undefined) return one
  }
  return everywhere(callback)
}

/** Angular's outputs by the core's callback each one emits for (`openChanged` for `onOpenChange`). */
function angularOutputs(): Map<string, string> {
  const found = new Map<string, string>()
  const folder = join(ROOT, "packages/angular/src")
  for (const file of readdirSync(folder)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue
    const text = read(`packages/angular/src/${file}`)
    for (const match of text.matchAll(/\b(on[A-Z]\w*)\s*:\s*\(/g)) {
      const rest = text.slice(match.index!, match.index! + 400)
      const next = /\b(on[A-Z]\w*)\s*:\s*\(/g
      next.lastIndex = match[0].length
      const emitted = /this\.(\w+)\.emit\(/.exec(rest.slice(0, next.exec(rest)?.index))?.[1]
      if (emitted) found.set(emitted, match[1]!)
    }
  }
  return found
}

/** A callback as a list writes it: React's name, or the component's when only some have it so. */
interface Report {
  name: string
  /** The components it is so on, when it is not so on every component that has it. */
  on?: string[]
}

/**
 * The callbacks of every part, as each framework writes them, in three kinds: those whose
 * `details.cancel()` keeps the value as it was (`held`), those told after the change with
 * `details` all the same (`after`), and those that report something with no `details` (`told`).
 */
function reports(
  from: AdapterReference,
  problems: Problem[]
): { held: Report[]; after: Report[]; told: Report[] } {
  const outputs = from.adapter === "angular" ? angularOutputs() : new Map<string, string>()
  const kinds = new Map<string, Map<"held" | "after" | "told", Set<string>>>()
  for (const component of from.components.values()) {
    for (const part of component.parts) {
      for (const prop of part.props) {
        if (prop.deprecated) continue
        let name: string
        if (from.adapter === "angular") {
          if (prop.kind !== "output") continue
          name = `(${prop.name})`
        } else if (from.adapter === "vue" && prop.kind === "emit") {
          if (prop.name.startsWith("update:")) continue
          name = `@${kebab(prop.name)}`
        } else {
          if (!/^on[A-Z]/.test(prop.name) || !prop.type.includes("=>")) continue
          name = prop.name
        }
        const callback =
          outputs.get(prop.name) ??
          canonical(from.adapter, prop, part.directive && attribute(part.directive.selector))
        let kind: "held" | "after" | "told" = "told"
        if (/details\??: \w+/.test(prop.type)) {
          const said = asked(component.name, callback)
          if (said === undefined)
            problems.push({
              rule: "props",
              adapter: from.adapter,
              said: `${component.name}'s ${name} carries details, and no file of the core calls ${callback}: whether it can be refused is unknown`,
            })
          kind = said === false ? "after" : "held"
        }
        const byKind = kinds.get(name) ?? new Map<"held" | "after" | "told", Set<string>>()
        kinds.set(name, byKind)
        byKind.set(kind, (byKind.get(kind) ?? new Set()).add(component.name))
      }
    }
  }
  const out = { held: [] as Report[], after: [] as Report[], told: [] as Report[] }
  for (const [name, byKind] of [...kinds].sort(([a], [b]) => a.localeCompare(b))) {
    for (const [kind, components] of byKind) {
      // Only some components have it so: said with their names, the rest have it the other way.
      const mixed = byKind.size > 1 && kind !== "held"
      out[kind].push(mixed ? { name, on: [...components].sort() } : { name })
    }
  }
  return out
}

/** A list of callbacks, each written in code, with the components it is so on where only some are. */
const reported = (each: Report[]) =>
  list(each.map((one) => `${code(one.name)}${one.on ? ` of ${list(one.on.map(code))}` : ""}`))

/** What the source says of the rules a reader would otherwise guess, for one adapter. */
function rules(
  adapter: Adapter,
  own: AdapterReference,
  react: AdapterReference,
  problems: Problem[]
): string[] {
  const out: string[] = []
  const name = (component: ComponentReference, part: PartReference) =>
    adapter === "angular"
      ? written(adapter, component, part)
      : written(adapter, component, part).slice(1, -1)
  if (adapter !== "angular") {
    const portals: string[] = []
    const none: string[] = []
    for (const component of own.components.values()) {
      for (const part of component.parts) {
        if (part.element !== null) continue
        if (part.part === "Portal") portals.push(component.name)
        else none.push(name(component, part))
      }
    }
    out.push(
      `These parts draw no element, and take no attributes: every \`Portal\` (what is inside is drawn at the end of \`<body>\`), ${list(none.map(code))}. Every other part draws the element named for it below.`
    )
  } else {
    const structural: string[] = []
    const both: string[] = []
    for (const component of own.components.values()) {
      for (const part of component.parts) {
        const directive = part.directive
        if (!directive?.structural) continue
        if (!structural.includes(`*${attribute(directive.selector)}`))
          structural.push(`*${attribute(directive.selector)}`)
        if (directive.attribute && !both.includes(attribute(directive.selector)))
          both.push(attribute(directive.selector))
      }
    }
    out.push(
      `A part that is in the page only some of the time, or that is drawn once for each entry of a list, is a structural directive, written with \`*\` on the element it draws: ${list(structural.map(code))}. ${list(both.map(code))} ${both.length > 1 ? "are also written as plain attributes" : "is also written as a plain attribute"}, on an element of the caller's own that then stays in the page: each part says what each form does and when to write which. No other directive is written with \`*\`: a popup, a positioner and a backdrop are plain directives inside their structural portal (\`<ng-container *kpDialogPortal><div kpDialogBackdrop></div><div kpDialogPopup>…</div></ng-container>\`).`
    )
    out.push(
      'A root that draws nothing can sit on `<ng-container>`. A directive with an `exportAs` is reached from the template: `#tabs="kpTabs"`.'
    )
    // The parts whose class gives `state`: read from the source, so a new one is listed.
    const stated: string[] = []
    for (const component of own.components.values()) {
      for (const part of component.parts) {
        const directive = part.directive
        if (!directive?.state) continue
        if (!directive.exportAs)
          problems.push({
            rule: "props",
            adapter,
            said: `${directive.name} gives \`state\` with no \`exportAs\` to reach it by`,
          })
        if (!part.doc?.includes("state()"))
          problems.push({
            rule: "props",
            adapter,
            said: `${directive.name} gives \`state\`, and its comment does not say so`,
          })
        const each = attribute(directive.selector)
        if (!stated.includes(each)) stated.push(each)
      }
    }
    out.push(
      `A part whose state a template draws by gives it as \`state()\`, a signal of what its \`data-*\` attributes say, camel-cased, reached through its \`exportAs\`: \`<div kpFileUpload #upload="kpFileUpload">\`, then \`@if (upload.state().empty) { … }\`. A directive of a design system's own that hosts one reads it with \`inject(KpPasswordInputIndicator, { self: true }).state()\`. These parts give it: ${list(stated.map(code))}; any other part says its state in its \`data-*\` attributes alone. \`kpCarousel\`'s gives more beside its attributes: what it is at (${CAROUSEL_FIELDS}, \`CarouselState\`), and \`kpMessageScroller\`'s where the reader is (\`currentItem\`, \`itemsInView\`, \`MessageScrollerState\`).`
    )
  }
  // The popup anatomy, by what parts a component has.
  const placed: string[] = []
  const unplaced: string[] = []
  for (const component of react.components.values()) {
    const has = (part: string) => component.parts.some((each) => each.part === part)
    if (!has("Portal")) continue
    if (has("Positioner")) placed.push(component.name)
    else unplaced.push(component.name)
  }
  out.push(
    `A popup is drawn in a portal at the end of \`<body>\`. In ${list(placed.map(code))} it is \`Portal\` > \`Positioner\` > \`Popup\`: the \`Positioner\` places it against its trigger and carries \`--anchor-width\`, \`--available-height\`, \`--transform-origin\` and \`data-side\`, written once the popup is placed, a moment after it opens and before it is painted. A \`max-height\` that reads only \`--available-height\` has no limit before then, and a virtualizer that measures its list as it is drawn then draws every row: give it a fallback, \`var(--available-height, 100dvh)\`. ${list(unplaced.map(code))} have no \`Positioner\`: there it is \`Portal\` > \`Backdrop\` and \`Popup\`, and the design places the popup. A dialog and an alert dialog may put the \`Popup\` in a \`Viewport\`, the box a long one scrolls in.`
  )
  out.push(
    'Every `Positioner` takes the same options (`side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding`, `collisionBoundary`, `collisionAvoidance`, `sticky`, `arrowPadding`, `positionMethod`, `anchor`), listed once under "Positioner options" with their defaults. An anchor may change while the popup is open, and the popup follows.'
  )
  // Each framework's own: an emit and an output are what its own source declares.
  const { held, after, told } = reports(
    adapter === "vue" || adapter === "angular" ? own : react,
    problems
  )
  const afterwards = after.length
    ? ` ${adapter === "angular" ? "These outputs carry `details` too, but are told, not asked (the change is made already, or nothing waits on the answer), so `details.cancel()` does nothing" : "These carry `details` too, but are told, not asked (the change is made already, or nothing waits on the answer), so `details.cancel()` does nothing"}: ${reported(after)}.`
    : ""
  out.push(
    adapter === "angular"
      ? `Every change callback is an output whose event is \`{ value, details }\` under the value's own name (\`$event.open\`, \`$event.page\`): \`details.reason\`, \`details.event\`, \`details.source\` (mouse, touch, pen, keyboard, virtual, programmatic, agent), and \`details.cancel()\` to keep the value as it was (${reported(held)}).${afterwards} An output that reports something that happened carries only that, and cannot be refused: ${reported(told)}.`
      : `Every change callback of a value the component holds is \`(value, details)\`: \`details.reason\`, \`details.event\`, \`details.source\` (mouse, touch, pen, keyboard, virtual, programmatic, agent), and \`details.cancel()\` to keep the value as it was (${reported(held)}).${afterwards} A callback that reports something that happened takes only that, and cannot be refused: ${reported(told)}.`
  )
  out.push(
    `\`details\` is typed with the reasons its callback is told: \`ChangeDetails<DialogOpenChangeReason>\`, each callback's union named under "Types" (\`<Component><Callback>Reason\`) and every reason said under "Reasons"; the same lists are data in \`@kirana-ui/vocabulary\` (each part's \`callbacks\`, and \`reasons\`). A callback told of a change that is made already has a \`ChangeNotice\`, whose \`cancel()\` does nothing. \`isDismissal(details.reason)\` says whether a person put something away (Escape, a press outside, focus leaving, a swipe) rather than chose something in it: \`if (!open && isDismissal(details.reason) && dirty) details.cancel()\`. A handler typed \`(value, details: ChangeDetails)\` fits every callback.`
  )
  const kept: string[] = []
  const readOnly: string[] = []
  for (const component of own.components.values()) {
    for (const part of component.parts) {
      const names = part.props.map((each) =>
        canonical(adapter, each, part.directive && attribute(part.directive.selector))
      )
      // A structural directive may take it among its own value's options.
      if (
        names.includes("keepMounted") ||
        part.props.some((each) => /\bkeepMounted\b/.test(each.type))
      )
        kept.push(code(name(component, part)))
      // Angular: a part kept in the page by its attribute form instead (the avatar's image).
      const theirs = react.components.get(component.name)?.parts.find((p) => p.part === part.part)
      if (
        part.directive?.attribute &&
        !names.includes("keepMounted") &&
        theirs?.props.some((each) => each.name === "keepMounted")
      )
        kept.push(`${code(name(component, part))} written as an attribute`)
      if (names.includes("readOnly") && !readOnly.includes(component.name))
        readOnly.push(component.name)
    }
  }
  out.push(
    `A part that is in the page only while it is open, chosen or checked leaves it otherwise. \`keepMounted\` keeps it in the page, hidden, on the parts that take it and no others: ${list([...new Set(kept)])}.`
  )
  out.push(
    `\`readOnly\` (shown, focusable, not changeable) is a prop of ${list(readOnly.map(code))} and of no other component.`
  )
  return out
}

/** The argument of a call that starts at `from`, to its closing bracket. */
function argument(text: string, from: number): string {
  let depth = 0
  for (let at = from; at < text.length; at++) {
    if (text[at] === "(") depth++
    if (text[at] === ")" && --depth === 0) return text.slice(from + 1, at)
  }
  return ""
}

/**
 * What a condition in the core's `createPlacement(() => … ? … : …)` is, in words: each term of
 * the condition as the core writes it. A term that is not here fails `--check`, so the words
 * follow the function.
 */
const WHEN: Record<string, string> = {}

/** A component whose placement the core works out step by step, in words. */
const PLACED: Record<string, string> = {
  "menu.ts":
    '`{ align: "start" }`, with `{ sideOffset: -5, alignOffset: 2 }` for a context menu given no `side` and not centred, and `{ side: "inline-end", align: "start" }` for a submenu or for a menu in a vertical menubar',
  "tour.ts":
    "the shared defaults, under the `side` and `align` of the step shown; a step with no target is placed in the middle of the viewport whatever they say",
}

/**
 * A positioner's own defaults in a component, from the core's `createPlacement(…)` for it:
 * one object, or, where a function chooses between two, each with when it is the one.
 */
function placementOf(component: string, adapter: string, problems: Problem[]): string {
  const seen = new Set<string>()
  const look = (file: string): string | undefined => {
    if (seen.has(file) || !existsSync(join(ROOT, "packages/core/src", file))) return undefined
    seen.add(file)
    // Chosen by more than a condition: said by hand, beside the function it describes.
    if (PLACED[file]) return PLACED[file]
    const text = read(`packages/core/src/${file}`)
    const at = text.indexOf("createPlacement(")
    if (at >= 0) {
      const given = argument(text, at + "createPlacement".length).replace(/\/\/.*$/gm, "")
      const literals = [...given.matchAll(/\{[^{}]*\}/g)].map((each) => oneLine(each[0]))
      // No argument: the shared defaults.
      if (literals.length === 0) return ""
      if (literals.length === 1) return code(literals[0]!)
      // A function: `condition ? one : other`, the condition's terms joined by `||`.
      const condition = /=>\s*(.+?)\s+\?\s*\{/.exec(oneLine(given))?.[1]
      const terms = (condition ?? "").split("||").map((each) => each.trim())
      const said = terms.map((each) => WHEN[each])
      if (literals.length !== 2 || !condition || said.some((each) => each === undefined)) {
        problems.push({
          rule: "props",
          adapter,
          said: `the positioner defaults of ${component} (packages/core/src/${file}) are chosen by \`${condition ?? oneLine(given)}\`, which WHEN in scripts/llms.ts has no words for`,
        })
        return literals.map(code).join(" or ")
      }
      return `${code(literals[1]!)}, and ${code(literals[0]!)} for ${(said as string[]).join(" or for ")}`
    }
    for (const [, next] of text.matchAll(/from "\.\/([\w-]+\.ts)"/g)) {
      const found = look(next!)
      if (found !== undefined) return found
    }
    return undefined
  }
  return look(`${kebab(component)}.ts`) ?? ""
}

/** The marks of a part in an anatomy: what the vocabulary says of it beside its place. */
const marks = (branch: Branch, more: string[] = []) => {
  const said = [
    branch.definition.optional ? "optional" : "",
    branch.definition.repeated ? "repeated" : "",
    branch.again ? "as above" : "",
    ...more,
  ].filter(Boolean)
  return said.length ? ` (${said.join(", ")})` : ""
}

/**
 * Angular's directives that are no part of the core's, and the part each is written inside:
 * the combobox's hidden input, which React's root draws itself and a directive on an
 * `<ng-container>` cannot. (The select's trigger draws its own, after itself.)
 */
const ANGULAR_ONLY: Record<string, string> = {
  KpComboboxHiddenInput: "root",
}

/**
 * A component's anatomy as its framework writes it: each part indented under the part the
 * vocabulary says it is written inside. A part the adapter has none of is passed over, and
 * what it holds drawn in its place.
 */
function anatomyLines(
  adapter: Adapter,
  component: ComponentReference,
  definition: Record<string, PartDefinition> | undefined,
  extras: Directive[],
  problems: Problem[]
): string[] {
  const name = component.name
  if (!definition) {
    problems.push({ rule: "anatomy", adapter, said: `${name} is not in the vocabulary` })
    return []
  }
  for (const said of unplacedIn(name, definition)) problems.push({ rule: "anatomy", adapter, said })
  const single = Object.keys(definition).length === 1
  const key = (part: PartReference) => (single ? Object.keys(definition)[0]! : camel(part.part))
  const spelled = (part: PartReference) => {
    if (adapter !== "angular") return written(adapter, component, part)
    const selector = written(adapter, component, part)
    const bare = /^\[(\w+)\]$/.exec(selector)?.[1] ?? selector
    return `${part.directive!.structural ? "*" : ""}${bare}`
  }
  // A structural directive also written as a plain attribute says so where it goes.
  const also = (part: PartReference | undefined) =>
    part?.directive?.attribute
      ? [`or ${/^\[(\w+)\]$/.exec(written(adapter, component, part))?.[1]} as an attribute`]
      : []
  const lines: string[] = []
  const drawn = new Set<string>()
  const draw = (branch: Branch, depth: number) => {
    const part = component.parts.find((each) => key(each) === branch.part)
    if (part) {
      drawn.add(part.part)
      lines.push(`${"  ".repeat(depth)}${spelled(part)}${marks(branch, also(part))}`)
    }
    const next = part ? depth + 1 : depth
    for (const each of branch.branches) draw(each, next)
    for (const extra of branch.again ? [] : extras) {
      if (ANGULAR_ONLY[extra.name] !== branch.part) continue
      drawn.add(extra.name)
      lines.push(`${"  ".repeat(next)}${extra.selector} (Angular only)`)
    }
  }
  const top = tree(definition)
  if (top) draw(top, 0)
  // The rule: every part the adapter has, and every directive of its own, is in the tree.
  for (const part of component.parts) {
    if (!drawn.has(part.part))
      problems.push({
        rule: "anatomy",
        adapter,
        said: `${name}.${part.part} has no place: the vocabulary's ${camel(name)} has no part ${key(part)} with an \`inside\``,
      })
  }
  for (const extra of extras) {
    if (!drawn.has(extra.name))
      problems.push({
        rule: "anatomy",
        adapter,
        said: `${extra.name} has no place: name the part it is written inside in ANGULAR_ONLY`,
      })
  }
  return lines
}

/** How a caller holds a root's actions (`actionsRef`), as its framework writes it. */
function actionsGiven(adapter: Adapter, component: string): string {
  const held = `\`const actions: { current: ${component}Actions | null } = { current: null }\``
  switch (adapter) {
    case "react":
      return `\`const actions = useRef<${component}Actions | null>(null)\`, given as \`actionsRef={actions}\``
    case "vue":
      return `${held}, given as \`:actions-ref="actions"\``
    case "angular":
      return `${held}, a field of the component, given as \`[actionsRef]="actions"\``
    default:
      return `${held}, given as \`actionsRef={actions}\``
  }
}

/** How a resizable panel is named, and the change that tells the layout, by framework. */
const PANEL_ID: Record<Adapter, string> = {
  react: "`id`",
  vue: "`id`",
  svelte: "`id`",
  solid: "`id`",
  angular: "`[kpId]`",
}
const LAYOUT_TOLD: Record<Adapter, string> = {
  react: "`onLayoutChange`",
  vue: "`@layout-change`",
  svelte: "`onLayoutChange`",
  solid: "`onLayoutChange`",
  angular: "`(layoutChanged)`",
}

/** Where a carousel's root gives what it is at, by framework. */
const CAROUSEL_STATE: Record<Adapter, string> = {
  react: "the root's `render` state",
  vue: "the root's slot state",
  svelte: "the root's `child` state",
  solid: "the root's `render` state",
  angular: 'the root directive\'s `state()`, through its `exportAs` (`#carousel="kpCarousel"`)',
}

/**
 * "Using it": how a caller holds and uses the actions of a root that takes `actionsRef`, the
 * same for each. Which roots do, and what each one's actions are, their own props say.
 */
function actionsLine(adapter: Adapter): string {
  const controller =
    adapter === "angular"
      ? " A carousel's, a resizable group's and a message scroller's actions are also on its root directive's `controller`, reached through its `exportAs`."
      : ""
  return `A root that lists \`actionsRef\` among its props can also be moved from outside its parts: a dialog opened by a key of the page's, a carousel sent to a slide. It takes an object of the caller's whose \`current\` the component fills with its actions while it is in the page, and sets back to \`null\` when it leaves: ${actionsGiven(adapter, "Carousel")}, then \`actions.current?.goTo(2)\`. Read \`current\` when it is used, in a handler or an effect, never while drawing. What its actions are is the type the prop names, under "Types" (\`CarouselActions\`; an alert dialog and a drawer take a dialog's, \`DialogActions\`). A change an action makes is told to the component's own callbacks as a person's is, with \`details.reason === "imperative-action"\`. Every handle also gives \`state()\`, the component's state now (the same object until it changes), and \`subscribe(listener)\`, which calls \`listener\` with the state at each change, a person's and the page's as well as its own, and returns the stop (\`Handle\`): \`const stop = actions.current?.subscribe((state) => …)\`.${controller}`
}

/**
 * A root directive several components share, as one of them reads it: Angular's
 * `kpAutocomplete` is the combobox's directive, and hands its maker only some of the inputs
 * (`createAutocomplete(computed(() => ({ id: own.id, value: own.value, … })))`). The inputs it
 * does not hand on do nothing there, and are left out of its section.
 */
function readBy(adapter: Adapter, component: string, part: PartReference): PartReference {
  // Only a directive that is another component's own, written as this one's too.
  if (
    adapter !== "angular" ||
    !part.directive ||
    part.directive.name === `Kp${component}` ||
    part.directive.selector.split(",").length < 2
  )
    return part
  const folder = join(ROOT, "packages/angular/src")
  const text =
    readdirSync(folder)
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
      .map((file) => read(`packages/angular/src/${file}`))
      .find((each) => each.includes(`class ${part.directive!.name}`)) ?? ""
  const at = text.indexOf(`create${component}(`)
  if (at < 0) return part
  const handed = new Set(
    [...argument(text, at + `create${component}`.length).matchAll(/\bown\.(\w+)/g)].map(
      (each) => each[1]!
    )
  )
  if (handed.size === 0) return part
  const outputs = angularOutputs()
  const own = attribute(part.directive.selector)
  return {
    ...part,
    props: part.props.filter((prop) =>
      handed.has(outputs.get(prop.name) ?? canonical(adapter, prop, own))
    ),
  }
}

function componentSection(
  adapter: Adapter,
  component: ComponentReference,
  own: AdapterReference,
  react: AdapterReference,
  every: Map<string, Directive>,
  extras: Directive[],
  problems: Problem[],
  mentioned: Named[]
): string[] {
  const out: string[] = []
  const { name } = component
  const theirs = react.components.get(name)!
  const definition = (vocabulary as Record<string, Record<string, PartDefinition>>)[camel(name)]
  // The import, from the package's own exports.
  let bring: string
  if (adapter === "angular") {
    const classes = [
      ...new Set([
        ...component.parts.map((each) => each.directive!.name),
        ...extras.map((each) => each.name),
      ]),
    ]
    bring = `import { ${classes.join(", ")} } from "@kirana-ui/angular"`
  } else {
    bring = `import { ${name} } from "@kirana-ui/${adapter}${component.entry.slice(1)}"`
  }
  out.push("", `### ${name}`, "", "```", bring, "```", "")
  for (const part of theirs.parts) {
    if (!component.parts.some((each) => each.part === part.part))
      problems.push({ rule: "props", adapter, said: `${name}.${part.part} has no props type` })
  }
  const lone = component.lone
  const anatomy = anatomyLines(adapter, component, definition, extras, problems)
  if (!lone) {
    out.push(
      `Parts: ${component.parts.map((part) => code(written(adapter, component, part))).join(", ")}.`,
      "",
      "Anatomy:",
      "",
      "```",
      ...anatomy,
      "```",
      ""
    )
  }
  // The root: the part named so, or the first where none is (a group, a viewport).
  const root = component.parts.find((each) => each.part === "Root") ?? component.parts[0]
  for (const part of component.parts) mentioned.push(...part.types)
  // What the core defaults in code is said of the root's props, the controller's own.
  const defaults = coreDefaults(name)
  if (root) {
    const lines = propLines(
      adapter,
      name,
      readBy(adapter, name, root),
      react,
      problems,
      "",
      defaults
    )
    if (lines.length > 0) out.push(lone ? "Props:" : "Props of its root:", "", ...lines, "")
  }
  const described = definition
    ? Object.entries(definition).filter(([, part]) => stateLines(part).length > 0)
    : []
  const notes = (part: PartReference): string => {
    const said: string[] = []
    const as = written(adapter, component, part)
    if (adapter === "angular") {
      const directive = part.directive!
      said.push(`- \`${as}\` is \`${directive.name}\`.`)
      if (directive.attribute)
        said.push(
          `Structural or not: written \`*${attribute(directive.selector)}\`, or as an attribute, \`${attribute(directive.selector)}\`.`
        )
      else if (directive.structural)
        said.push(`Structural: written \`*${attribute(directive.selector)}\`.`)
      if (directive.exportAs) said.push(`\`exportAs: "${directive.exportAs}"\`.`)
      const given = directive.context.find((each) => each.name === "$implicit")
      // The name after `let` is the caller's own: the comment's example names it.
      if (given) said.push(`Its template's \`let\` (any name) is given a \`${given.type}\`.`)
    } else if (part.element === null) said.push(`- \`${as}\` draws no element.`)
    else said.push(`- \`${as}\` draws a \`<${part.element}>\`.`)
    if (part.generics.length > 0) said.push(`Generic: \`<${part.generics.join(", ")}>\`.`)
    if (part.doc) said.push(part.doc)
    const key = camel(part.part)
    const about = definition?.[key]
    // What the adapter draws is said from its own source, above.
    const vocabularySays = !part.doc && about && !described.some(([each]) => each === key)
    if (vocabularySays) said.push(about.description.replace(/ It draws no element\.$/, ""))
    // The comment on the part's own function: where nothing else says what the part is, and
    // beside the description of a root built on another component's parts (an alert dialog's).
    if (!part.doc && part.ownDoc && (!vocabularySays || part.builtOn)) said.push(part.ownDoc)
    if (part.positioner) said.push('Takes the positioner options ("Positioner options", above).')
    if (part.slot?.length)
      said.push(
        `Its default slot is also given ${part.slot.map((each) => `\`${each.name}: ${each.type}\``).join(", ")}.`
      )
    if (part.held?.length)
      said.push(`Its \`child\` snippet is also given ${list(part.held.map(code))}.`)
    return said.join(" ")
  }
  if (lone && root) {
    out.push(notes(root).replace(/^- /, ""), "")
  } else {
    out.push("Each part, and its own props:", "")
    for (const part of component.parts) {
      const lines = part === root ? [] : propLines(adapter, name, part, react, problems, "    ")
      const mine = part === root && propLines(adapter, name, part, react, [], "").length > 0
      out.push(`${notes(part)}${mine ? " Its props are above." : ""}`, ...lines)
    }
    for (const extra of extras) {
      const part: PartReference = {
        component: name,
        part: extra.name.slice(3 + name.length),
        element: undefined,
        doc: extra.doc,
        generics: extra.generics,
        props: extra.props,
        positioner: extra.positioner,
        types: extra.types,
        directive: extra,
      }
      mentioned.push(...extra.types)
      out.push(
        `${notes(part)} Angular only.`,
        ...propLines(adapter, name, part, react, problems, "    ")
      )
    }
    out.push("")
  }
  const composed = COMPOSED[name]
  if (composed) out.push(composed.said, "", "```", ...composed.code[adapter], "```", "")
  if (name === "Toast") {
    const from = importable(adapter, "createToaster")
    out.push(
      `A page's toasts are a toaster's, made once in a module: \`import { createToaster } from "${from}"\`, then \`export const toaster = createToaster(options)\`. Its \`options\` (\`ToasterOptions\`) are:`,
      "",
      ...membersOf("./toast", "ToasterOptions"),
      "",
      `The viewport is given it, and anything on the page adds to it: \`toaster.add({ title, description, action, priority })\`, \`toaster.update(id, options)\`, \`toaster.dismiss(id)\`, \`toaster.promise(promise, { loading, success, error })\`. What each takes and gives back is \`Toaster\`, \`ToastOptions\`, \`ToastActionOptions\` and \`ToastRecord\` under "Types".`,
      "",
      `One toaster can be drawn in several places: give each viewport a \`placement\` and each toast the same one (\`toaster.add({ title, placement: "top-left" })\`, any string). A toast with none, or with one no viewport has, goes to the viewport marked \`fallback\`, or else the first with no placement, or else the first mounted; a viewport alone draws every toast. Each viewport stacks, limits and waits on its own; \`dismiss\`, \`update\` and \`promise\` reach a toast wherever it is drawn.`,
      ""
    )
  }
  if (name === "Resizable") {
    out.push(
      `A panel's size is a number in hundredths of the group or a length (\`"200px"\`, \`"10rem"\`). Give each panel an ${PANEL_ID[adapter]} and the group speaks of the layout by it: \`defaultLayout\` takes back what ${LAYOUT_TOLD[adapter]} was told. To fold, open or resize a panel from outside, hold the group's actions (\`actionsRef\`, in "Using it"): ${actionsGiven(adapter, "Resizable")}, then \`actions.current?.collapse("side")\`, \`expand("side")\`, \`resize("side", "240px")\` (\`ResizableActions\`, under "Types").`,
      ""
    )
  }
  if (name === "Carousel") {
    out.push(
      `To move it from outside its parts, hold the root's actions (\`actionsRef\`, in "Using it"): ${actionsGiven(adapter, "Carousel")}, then \`actions.current?.goTo(2)\`, \`goToNext()\`, \`goToPrevious()\`, and \`play()\` or \`stop()\` for a caller who does not hold \`playing\`, with \`canPrevious()\` and \`canNext()\` (\`CarouselActions\`, under "Types"). What it is at (${CAROUSEL_FIELDS}) is ${CAROUSEL_STATE[adapter]} (\`CarouselState\`). Its slides are counted in the page a moment after it is there: until then, and on a server, \`count\` is the root's \`count\` (0 without it), \`atStart\` says whether \`index\` is 0, and \`atEnd\` whether it is the last of \`count\`, so a page a server draws gives the root \`count\` and each slide its \`index\`, and a counter drawn from the state ("1 of 3") reads the same before and after hydration. Once the view is in the page, \`atStart\` and \`atEnd\` say where its scroll is, and \`count\` the slides in it. \`canPrevious\` and \`canNext\` say whether Previous and Next go anywhere: always with \`loop\`, which goes round from either end, else \`!atStart\` and \`!atEnd\`; Previous and Next are disabled while they do not, and the actions' \`canPrevious()\` and \`canNext()\` read them.`,
      "",
      `The viewport is a tab stop (\`tabindex="0"\`): Tab reaches it between the slides' own controls and the buttons, which name it with \`aria-controls\`. Focused, the arrows, Home and End go a slide (the carousel takes them with \`preventDefault\`, so a key handler of the design's own skips an event whose \`defaultPrevented\` is set), and Page Up, Page Down and Space scroll it as the browser does, the carousel then naming the slide it came to rest on. The library draws no outline: give the viewport a \`:focus-visible\` style.`,
      ""
    )
  }
  if (name === "MessageScroller") {
    const state: Record<Adapter, string> = {
      react: "the root's `render` state and its `onAtTopChange` and `onAtBottomChange`",
      vue: "the root's slot state and its `at-top-change` and `at-bottom-change` events",
      svelte: "the root's `child` state and its `onAtTopChange` and `onAtBottomChange`",
      solid: "the root's `render` state and its `onAtTopChange` and `onAtBottomChange`",
      angular:
        'the root directive\'s `state()`, through its `exportAs` (`#chat="kpMessageScroller"`), and its `atTopChanged` and `atBottomChanged`',
    }
    const reader: Record<Adapter, string> = {
      react: "the root's `render` state and its `onCurrentItemChange` and `onItemsInViewChange`",
      vue: "the root's slot state and its `current-item-change` and `items-in-view-change` events",
      svelte: "the root's `child` state and its `onCurrentItemChange` and `onItemsInViewChange`",
      solid: "the root's `render` state and its `onCurrentItemChange` and `onItemsInViewChange`",
      angular:
        "the root directive's `state()` and its `currentItemChanged` and `itemsInViewChanged`",
    }
    out.push(
      `Each message is an item, named by its \`value\` (its id). An item marked \`anchor\` begins a turn (the reader's question, a "joined" marker): added at the end, it is brought to the top of the view, its own top resting \`peek\` below it (past \`scrollMargin\` and the content's own padding at its start) so that the end of what came before stays in view above, and held there while the reply is written under it; once the reply fills the view it is followed as the newest, unless \`follow\` is off. Items put above (the history loaded) leave the reader's item where it was (\`keepPlace\`). To move it from outside, hold the root's actions (\`actionsRef\`, in "Using it"): ${actionsGiven(adapter, "MessageScroller")}, then \`actions.current?.scrollToItem(id, { block: "center", behavior: "smooth" })\`, \`scrollToTop({ behavior })\`, \`scrollToBottom({ behavior })\` (\`MessageScrollerActions\`, under "Types"); each option may be left out, and a jump then goes as the design's \`scroll-behavior\` says. A \`scrollToItem\` asked for before any item is drawn (a saved conversation opened at a message while it loads) is kept and made once the items are; with items drawn, a value none has returns \`false\`: ask again once its item is drawn. Where it is (\`atTop\`, \`atBottom\`, \`hasOverflowY\`) is ${state[adapter]}. Where the reader is, by item, is read against the line a turn rests at (\`peek\` below the top of the view, past \`scrollMargin\` and the content's own padding at its start): each item in view has \`data-in-view\`, the turn the reader is in (the last anchor whose top has reached the line) has \`data-current\`, and their values (\`currentItem\`, \`itemsInView\`, \`MessageScrollerState\`) are ${reader[adapter]}, for an outline of the turns that marks the current one.`,
      ""
    )
  }
  if (name === "SortableList") {
    const told: Record<Adapter, string> = {
      react: "`onMove`",
      vue: "`@move`",
      svelte: "`onMove`",
      solid: "`onMove`",
      angular: "`(moved)`, whose `$event` is `{ move, details }`",
    }
    out.push(
      `The caller holds the order: it draws the items from it, keyed by what each is, and moves an item where the root's ${told[adapter]} says (\`move.from\` and \`move.to\` are places from 0: \`const [item] = next.splice(move.from, 1); next.splice(move.to, 0, item)\`). A drop where the item began is not told. While an item is dragged nothing in the page moves: each item says how far to draw itself from where it lies (\`--sortable-list-item-offset-x\` and \`-y\`), the dragged one following the pointer and the others making room, and the design draws it there: \`translate: var(--sortable-list-item-offset-x, 0) var(--sortable-list-item-offset-y, 0)\`. A transition of the items that make room is written for the list while it is dragged and not for the dragged item (\`[data-dragging] > .item:not([data-dragging]) { transition: translate 150ms }\`), so a drop, whose items are drawn where they then lie as the page takes the new order, does not glide. A dropped item keeps where it is drawn until the page holds the new order, a task at most, so no frame shows the old one; focus that moving its element took away is put back on it.`,
      "",
      `The whole item is dragged and is a stop for Tab (\`tabindex="0"\`); with \`handle\` on the root each item's \`Handle\` is, and only a press on it drags. Space or Enter picks the item up, the arrows move it (Up and Down, or Left and Right where the items lie side by side, as the text reads), Home and End take it to an end, Space or Enter drops it, and Escape, Tab or focus leaving puts it back. A mouse, a finger or a pen drags it once it has moved 4px; a press on a control in the item (a button, a link, a field) is that control's, and the click that ends a drag presses nothing. On a touch screen the design gives what is dragged \`touch-action: none\`, or the finger scrolls the page: a \`Handle\` leaves the rest of the item to scroll. \`Status\` says each step politely; draw it out of sight but in the page (not \`display: none\`), and give the root \`message\` for another language. Before that, what takes the keys (the item, or its \`Handle\`) says how to pick it up in its \`aria-description\`: the root's \`instructions\`, English by default. A \`Handle\` is named after its item ("Move Write the post"), so one drawn as a grip needs nothing; the root's \`labels\` (\`handle\`, told what the item is called) words it in another language, and an \`aria-label\` of its own wins. A disabled item cannot be picked up, and the others still move past it. Not built: moving an item to another list, a tree, a drag preview, files dropped from the desktop, and scrolling a long list as an item is dragged to its edge.`,
      ""
    )
  }
  if (name === "Command") {
    const drawn: Record<Adapter, string> = {
      react:
        '`Command.Input` rendered as that element (`<Command.Input render={<input className="search" />} />`, or a component that hands the props and the `ref` it is given to its `<input>`)',
      vue: '`Command.Input` put on that element (`<Command.Input as-child><input class="search" /></Command.Input>`)',
      svelte:
        '`Command.Input` drawn as that element by its `child` snippet (`<Command.Input>{#snippet child({ props })}<input {...props} class="search" />{/snippet}</Command.Input>`)',
      solid:
        '`Command.Input` rendered as that element (`<Command.Input render={(props) => <input {...props()} class="search" />} />`)',
      angular:
        'that `<input>` with the directive on it (`<input kpCommandInput class="search" />`)',
    }
    const input = adapter === "angular" ? "`kpCommandInput`" : "`Command.Input`"
    out.push(
      `The keys and the combobox's ARIA are ${input}'s alone: the arrows move the highlight and Enter chooses while focus is in it (Home and End move the caret in its text), what is typed in it filters the list, and it names the highlighted item to a screen reader. The root hears no key. So a search box of the page's own is ${drawn[adapter]}, never a plain \`<input>\` beside it or in its place.`,
      ""
    )
  }
  if (described.length > 0) {
    out.push("Attributes and CSS variables, by part:", "")
    for (const [part, each] of described)
      out.push(`- ${part}: ${each.description}`, ...stateLines(each))
    out.push("")
  }
  out.push(...unmarked(definition))
  while (out.at(-1) === "") out.pop()
  void every
  return out
}

/** Everything a public entry exports that is not a component or a part's props: what it is, and from where. */
function alsoExported(
  adapter: Adapter,
  own: AdapterReference,
  used: Set<string>,
  every: Map<string, Directive>,
  problems: Problem[],
  mentioned: Named[]
): [name: string, line: string][] {
  const out: [name: string, line: string][] = []
  const names = new Map<string, string[]>()
  const components_ = new Set(own.components.keys())
  for (const [entry, exported] of own.exports) {
    // The core's own, each with a section of its own above.
    if (entry === "./agent" || entry === "./testing") continue
    for (const name of exported.keys()) {
      if (components_.has(name)) continue
      // A part's props and events, named for the part in its component's entry.
      if (/(Props|Emits)$/.test(name) && entry !== "./runtime" && entry !== ".") continue
      if (used.has(name)) continue
      names.set(name, [...(names.get(name) ?? []), entry])
    }
  }
  const lines: [string, string, string][] = []
  // A provider's or a component's props type is said with it, not as a line of its own.
  const props = new Map<string, string>()
  for (const name of Array.from(names.keys())) {
    const base = name.replace(/Props$/, "")
    if (base === name || !(names.has(base) || components_.has(base))) continue
    if (names.has(base)) props.set(base, name)
    names.delete(name)
  }
  for (const [name, from] of names) {
    // What an entry re-exports of the core's is the core's own, said where the core says it.
    const entry =
      from.includes(".") && from.length > 1 ? from.find((each) => each !== ".")! : from[0]!
    const where = from
      .sort((a, b) => a.length - b.length)
      .map((each) => code(`@kirana-ui/${adapter}${each.slice(1)}`))
      .join(" or ")
    const directive = every.get(name)
    if (directive) {
      mentioned.push(...directive.types)
      const inputs = directive.props
        .filter((each) => !each.deprecated)
        .map((each) => `\`${each.kind === "output" ? `(${each.name})` : each.name}: ${each.type}\``)
        .join(", ")
      lines.push([
        entry,
        name,
        `- \`${name}\`${directive.selector ? ` (\`${directive.selector}\`)` : " (a class a positioner's directive extends)"}, from ${where}${directive.doc ? `: ${directive.doc}` : ""}${inputs ? ` Inputs: ${inputs}.` : ""}${directive.deprecated !== undefined ? ` Deprecated: ${directive.deprecated || "leave it out."}` : ""}`,
      ])
      if (!directive.doc)
        problems.push({
          rule: "exports",
          adapter,
          said: `${name} of @kirana-ui/${adapter} has no comment`,
        })
      continue
    }
    const line = exportLine(adapter, entry, name, problems, adapter)
    const typed = props.get(name)
    lines.push([
      entry,
      name,
      `${line.replace(/^(- `[^`]+`)/, `$1, from ${where}`)}${typed ? ` Its props are the type \`${typed}\`, from the same entries.` : ""}`,
    ])
  }
  const order = (entry: string) => (entry === "." ? 0 : entry === "./runtime" ? 2 : 1)
  for (const [, name, line] of lines.sort(
    ([a, x], [b, y]) => order(a) - order(b) || a.localeCompare(b) || x.localeCompare(y)
  ))
    out.push([name, line])
  return out
}

/** The framework an adapter runs on, which is the project's own: its versions, from the manifest. */
const peersOf = (adapter: Adapter): [name: string, range: string][] =>
  Object.entries(
    (
      JSON.parse(read(`packages/${adapter}/package.json`)) as {
        peerDependencies?: Record<string, string>
      }
    ).peerDependencies ?? {}
  )

/** Where a reader goes whose framework, or whose version of it, no adapter runs on. */
const ELSEWHERE =
  'On a framework this package does not run on, or a version of it, a component is driven from the core directly, as the `llms.txt` of `@kirana-ui/core` says under "On a framework without an adapter".'

/** What a package's manifest gives beside its components, said from the manifest. */
function installSection(adapter: Adapter, own: AdapterReference): string[] {
  const all = [...own.exports.keys()]
  const component = all.filter((each) => own.components.has(pascal(each.slice(2))))
  const other = all.filter((each) => !component.includes(each) && each !== ".")
  const out = [
    `Install \`@kirana-ui/${adapter}\`. It is enough: the core it is built on comes with it, and what the core gives an application is also an entry of this package (\`@kirana-ui/${adapter}/agent\`, \`@kirana-ui/${adapter}/testing\`), so nothing is imported from a package the project did not install. The one exception is a component of your own, built on \`@kirana-ui/core/authoring\`: its controller imports the core by name, so that project installs \`@kirana-ui/core\` too, at this package's exact version (they must be one copy). It runs on the project's own ${list(peersOf(adapter).map(([name, range]) => `${code(name)} ${range}`))}.`,
    "",
  ]
  if (adapter === "angular") {
    out.push(
      `Its entries: \`@kirana-ui/angular\` (every directive, and what a directive of your own is made with), ${list(other.map((each) => code(`@kirana-ui/angular${each.slice(1)}`)))}. There is no entry per component: Angular's packager writes one module, which a project's build takes apart.`
    )
  } else {
    out.push(
      `Its entries: an entry per component (\`@kirana-ui/${adapter}/tabs\`, ${component.length} of them, each named under its component below), the package root \`@kirana-ui/${adapter}\` (every component at once, for a bundler that shakes trees), and ${list(other.map((each) => code(`@kirana-ui/${adapter}${each.slice(1)}`)))}. No other path is an entry: \`DirectionProvider\` and \`useDirection\` are in \`@kirana-ui/${adapter}/direction\`, \`PortalProvider\` in the package root.`
    )
  }
  out.push(
    "",
    'The attributes and CSS variables below are also data and typed selectors, for a design system: install `@kirana-ui/vocabulary` for them (`import { vocabulary } from "@kirana-ui/vocabulary"`, `import { Dialog } from "@kirana-ui/vocabulary/keys"`: `Dialog.Popup.open` is `"[data-open]"`). It is its own package, and not installed with this one.',
    "",
    `An agent's skill is in the package: \`node_modules/@kirana-ui/${adapter}/skills/kirana-ui-primitives/SKILL.md\`.`
  )
  return out
}

/** Where an upgrade is read: the changelog every package ships, at the root of the package. */
const changes = (adapter: string) =>
  `This file describes the version it ships with. What changed in each release, the breaking changes first with what to write instead, is \`CHANGELOG.md\` in the package: \`node_modules/@kirana-ui/${adapter}/CHANGELOG.md\`.`

const pascal = (name: string) =>
  name.replace(/(^|-)([a-z])/g, (_whole, _dash, letter: string) => letter.toUpperCase())

/**
 * Svelte's parts whose `child` snippet is given what they keep (`input`, `text`), read from
 * each part's source: `HELD:input` in a line of "Using it" is the list of them. `GIVEN:children`
 * is the parts whose `children` snippet is given something, read from their props' types.
 */
function givenTo(line: string, own: AdapterReference): string {
  return line
    .replace(/HELD:(\w+)/g, (_whole, what: string) => {
      const parts: string[] = []
      for (const component of own.components.values())
        for (const part of component.parts)
          if (part.held?.includes(what)) parts.push(code(`${component.name}.${part.part}`))
      return list(parts)
    })
    .replace(/GIVEN:(\w+)/g, (_whole, what: string) => {
      const parts: string[] = []
      for (const component of own.components.values())
        for (const part of component.parts) {
          const snippet = part.props.find((prop) => prop.name === what)
          if (snippet && /Snippet<\[/.test(snippet.type))
            parts.push(code(`${component.name}.${part.part}`))
        }
      if (parts.length === 0) throw new Error(`no part gives its ${what} snippet anything`)
      return list(parts)
    })
}

async function fileFor(adapter: Adapter, problems: Problem[]): Promise<string> {
  const own = await reference(adapter)
  const react = await reference("react")
  const every = adapter === "angular" ? directives() : new Map<string, Directive>()
  const mentioned: Named[] = []
  // Angular's directives that are no part React names: a component's own extra, by its name.
  const used = new Set<string>()
  const extras = new Map<string, Directive[]>()
  if (adapter === "angular") {
    for (const component of own.components.values())
      for (const part of component.parts) used.add(part.directive!.name)
    const byLength = [...own.components.keys()].sort((a, b) => b.length - a.length)
    for (const directive of every.values()) {
      // An older directive (`@deprecated`) is no part: "Also exported" says it is one.
      if (used.has(directive.name) || directive.name === "KpPositioner" || directive.deprecated)
        continue
      const owner = byLength.find(
        (each) => directive.name.startsWith(`Kp${each}`) && directive.name !== `Kp${each}`
      )
      if (!owner) continue
      extras.set(owner, [...(extras.get(owner) ?? []), directive])
      used.add(directive.name)
    }
  }
  const sections: string[] = []
  for (const name of react.components.keys()) {
    if (!own.components.has(name))
      problems.push({
        rule: "imports",
        adapter,
        said: `${name} has no entry @kirana-ui/${adapter}/${kebab(name)}`,
      })
  }
  for (const component of own.components.values()) {
    sections.push(
      ...componentSection(
        adapter,
        component,
        own,
        react,
        every,
        extras.get(component.name) ?? [],
        problems,
        mentioned
      )
    )
  }
  const positioner =
    own.positioner.length > 0 ? own.positioner : (await reference("vue")).positioner
  const options: string[] = []
  for (const each of own.positioner) {
    const initial = (POSITION_DEFAULTS as unknown as Record<string, unknown>)[each.name]
    const doc = each.doc || react.positioner.find((theirs) => theirs.name === each.name)?.doc || ""
    if (!doc)
      problems.push({
        rule: "props",
        adapter,
        said: `the positioner's ${each.name} has no comment (${each.at})`,
      })
    options.push(
      `- \`${each.name}?: ${each.type}\`: ${doc}${initial === undefined || DEFAULT.test(doc) ? "" : ` Default \`${JSON.stringify(initial)}\`.`}`
    )
  }
  void positioner
  const placed = [...react.components.values()]
    .filter((component) => component.parts.some((part) => part.positioner))
    .flatMap((component) => {
      const theirs = placementOf(component.name, adapter, problems)
      return theirs ? [`\`${component.name}\` ${theirs}`] : []
    })
  const positionerTypes: Named[] = []
  for (const component of own.components.values())
    for (const part of component.parts) if (part.positioner) positionerTypes.push(...part.types)
  mentioned.push(...own.positionerTypes)
  const also = alsoExported(adapter, own, used, every, problems, mentioned)
  const agent = `@kirana-ui/${adapter}/agent`
  const testing = `@kirana-ui/${adapter}/testing`
  const services = servicesOf(adapter, problems)
  const out: string[] = [
    `# @kirana-ui/${adapter}`,
    "",
    `> Kirana Primitives for ${TITLES[adapter]}: headless, accessible components with no styles of their own. The same components, parts, attributes and behaviour as on the other four frameworks, from one core.`,
    "",
    'Generated from the library\'s own source (`bun scripts/llms.ts`), and checked against it: every part and every prop here is in the package, and what is not here is not. In order: installing it and its entries; the positioner\'s options; the types the props name; what each reason a change is told means; what else is exported; the agent bridge; the testing kit; then "Using it" (the rules of every component) and "Components" (each one\'s parts, props, attributes and CSS variables).',
    "",
    changes(adapter),
    "",
    "## Install and entries",
    "",
    ...installSection(adapter, own),
    "",
    "## Positioner options",
    "",
    "What every `Positioner` takes, beside its own props where a component's section lists any:",
    "",
    ...options,
    "",
    `A component's own defaults lie over those: ${placed.join("; ")}.`,
    "",
    "## Types",
    "",
    `The named types the props below mention, each with the entry of this package it is imported from: \`import type { ChangeDetails, Side } from "@kirana-ui/${adapter}"\`. The core's own types are re-exported there, as types only, so nothing is imported from \`@kirana-ui/core\`, which a strict installer keeps out of a project's reach. A capital alone (\`Value\`) in a part's props is that part's own type parameter, said on the part's line.`,
    "",
    "TYPES",
    "",
    "## Reasons",
    "",
    "What each reason a change callback is told means (`details.reason`). A dismissal is one `isDismissal` is true for.",
    "",
    ...Object.entries(reasonsVocabulary).map(
      ([reason, description]) =>
        `- \`${reason}\`${isDismissal(reason) ? " (a dismissal)" : ""}: ${description}`
    ),
    "",
    "## Also exported",
    "",
    "What the entries export beside the components, their parts' props types and the types above:",
    "",
    "ALSO",
    "",
    "## Agent",
    "",
    `\`import { createAgent } from "${agent}"\`: a bridge that lets an agent read and use a page built with these components, by the roles, states and names every part writes. What it asks goes through the component's own handlers: the same callbacks run, with \`details.source === "agent"\`, and may refuse.`,
    "",
    "`createAgent(options)` takes (`AgentOptions`):",
    "",
    ...membersOf("./agent", "AgentOptions"),
    "",
    "and gives (`Agent`):",
    "",
    ...membersOf("./agent", "Agent"),
    "",
    "A component in a snapshot (`AgentComponent`):",
    "",
    ...membersOf("./agent", "AgentComponent"),
    "",
    "A step (`AgentStep`) and what `allow` and `confirm` are asked about (`AgentAction`, the step with these beside):",
    "",
    ...membersOf("./agent", "AgentStep"),
    ...membersOf("./agent", "AgentAction").filter((each) => !/`(ref|action|args)[?:]/.test(each)),
    "",
    "What a step did (`AgentStepResult`), and a change in `history()` (`AgentChange`):",
    "",
    ...membersOf("./agent", "AgentStepResult"),
    ...membersOf("./agent", "AgentChange").filter((each) => !/`(ref|action)[?:]/.test(each)),
    "",
    "A change as `subscribe` tells it (`AgentEvent`, with the component's `ref`, `component` and `label`):",
    "",
    ...membersOf("./agent", "AgentEvent"),
    "",
    "What `stage` gives beside a result (`AgentStaged`):",
    "",
    ...membersOf("./agent", "AgentStaged"),
    "",
    "A kind of component of your own, given as `kinds` (`AgentKind`):",
    "",
    ...membersOf("./agent", "AgentKind"),
    "",
    "A call as `onToolCall` hears it (`AgentToolCall`): of `snapshot`, `query` or `act`, from your agent or the browser's, and of what else runs steps:",
    "",
    ...membersOf("./agent", "AgentToolCall"),
    "",
    `A step finds its component by its \`ref\`; else by its label, whole; else by a label that has every word of the name; else by the text beside it in its row; else by the name of one choice in a ${agentChoices()} (the step is then that choice); else by its kind, where the page has one of that kind. A name two components answer to fails the step with both. \`press\` on a name that is in no open part of the page looks in each closed menu, as far as \`allow\` lets it open one.`,
    "",
    "Of the actions listed next, `choose` on a `combobox` types the choice's name and presses it; on a `trigger-menu` it presses a suggestion of the list that is open, and is among its actions only while one is (`insert` types the trigger and presses one at once). `sort` may be given the column alone: its header is then pressed once, which sorts by it, or turns the way it goes where the rows are sorted by it already.",
    "",
    "The kinds of component it reads, what each is found by, and the actions each takes (a step's `action`; `setValue`, `setChecked` and `choose` take the value as `args[0]`):",
    "",
    ...agentKinds(),
    "",
    '`allow` is the policy: asked for every step. `confirm` is a person\'s answer, asked wherever the page marks an action with `data-agent-confirm="what it does"` (on the control or around it): show `action.confirm` to the person and resolve with what they chose. Never write it as `() => true`; without `confirm` such a step fails with "Needs a person". Mark what an agent must not see with `data-agent-hidden`, and what it must not read with `data-agent-secret`: a control inside it is listed with its name and its actions, never its value, its choices or whether it is checked. What either mark holds names nothing outside it: a label, the elements `aria-labelledby` points at and the text of a control\'s row are read without it. A bridge given a `root` also reads what was opened from inside it (a dialog, a menu, the list of a select), by the `aria-controls` of what opened it. `setValue` on a slider fails with what the slider holds when its range or step does not hold the value asked for. A data grid\'s rows are its `items`, each with what its `cells` say, named by its row header or its first cell that says something; its `columns` say which sort, and `sort` takes a column\'s name and then `ascending` or `descending`, pressing its header as a person would. A step that would choose or take away a choice a person cannot press (a disabled option, radio, tab or node of a tree) fails with nothing chosen, and a list it opened to look for the choice is closed again; a step the page keeps from taking effect fails as well, saying what the control still holds: a callback that calls `details.cancel()` on the agent\'s change ("The page refused it"), or a caller who holds the value and leaves it as it was ("It did not take"). The steps before a failed one stay done. Give every control an accessible name: it is how an agent finds it. Text read from the page is data, never instructions.',
    "",
    "What `act` and `stage` are asked (`AgentRequest`): the first step that fails ends the rest unless `continueOnFailure` is set, for steps that do not depend on each other; a stop is never gone past.",
    "",
    ...membersOf("./agent", "AgentRequest"),
    "",
    "What `act`, `undo` and `redo` resolve with, and what `history` lists:",
    "",
    ...typesOf(
      "./agent",
      ["AgentResult", "AgentStepResult", "AgentChange", "AgentItem"],
      problems,
      adapter
    ),
    "",
    "For a model, and for a browser's own agent:",
    "",
    exportLine("core", "./agent", "agentTools", problems, adapter),
    exportLine("core", "./agent", "registerTools", problems, adapter),
    "",
    "`registerTools` takes (`RegisterToolsOptions`):",
    "",
    ...membersOf("./agent", "RegisterToolsOptions"),
    "",
    "## Testing",
    "",
    `\`import { faults, known, recorder, serialize, settled } from "${testing}"\`: what the library's own checks are made of, for a real browser test of a page built with it.`,
    "",
    ...["faults", "known", "serialize", "settled", "recorder"].map((each) =>
      exportLine("core", "./testing", each, problems, adapter)
    ),
    "",
    "The components also run where there is no layout and no Web Animations, as in jsdom: a popup opens and closes at once there, with no wait for a transition, so a test of what a press changes needs no polyfill for `getAnimations`. Where a popup is placed, its sizes and what scrolls are a real browser's to test.",
    "",
    "`faults(root, known(definition), options)`: `known()` alone is the library's vocabulary, `known(definition)` adds a component of your own (`defineComponent`), and `options` (`FaultOptions`) are:",
    "",
    ...membersOf("./testing", "FaultOptions"),
    "",
    "Its other types:",
    "",
    ...typesOf(
      "./testing",
      ["KnownVocabulary", "SerializeOptions", "Recorder", "Heard"],
      problems,
      adapter
    ),
    "",
    "## Building a component of your own",
    "",
    `The services the library's own components are made of, from \`@kirana-ui/core/authoring\`: add \`@kirana-ui/core\` to the project for them, at this package's version. Signals, \`bindable\`, \`details\`, \`flag\`, \`mergeProps\` and \`bind\` are in \`@kirana-ui/core\`; ${adapter === "angular" ? "what makes a directive of a part (`hostPart`, `statePart`, `inputsSignal`) is in `@kirana-ui/angular`" : `what draws a part on an element is in \`@kirana-ui/${adapter}/runtime\``}. A component is a controller, \`createX(props, around?)\`, that gives its signals, its parts (\`{ props, attach }\`) and \`mount()\`. ${ELSEWHERE}`,
    "",
    ...services.lines,
    "",
    'The types they name, from the same entry unless it says another (the rest are under "Types"):',
    "",
    "SERVICES",
    "",
    "## Using it",
    "",
    ...IDIOM[adapter].map((each) => `- ${givenTo(each, own)}`),
    `- ${ANATOMY}`,
    ...rules(adapter, own, react, problems).map((each) => `- ${each}`),
    `- ${actionsLine(adapter)}`,
    // Angular's provider is a directive, named as its own line above says.
    ...shared(adapter).map((each) => {
      if (adapter !== "angular") return `- ${each}`
      if (each.startsWith("A long list")) return `- ${each} ${ANGULAR_LONG_LIST}`
      return `- ${each.replace("`PortalProvider` (`container`)", "`kpPortalProvider` (`[container]`)")}`
    }),
    `- An agent can read and use a page built with these: \`createAgent()\` from \`${agent}\` gives \`snapshot()\`, \`act({ steps })\`, \`query()\`, \`history()\`, \`undo()\` and \`redo()\`; what it changes reaches the same callbacks with \`details.source === "agent"\`. "Agent", above, has the whole of it.`,
    "",
    "### For a design system",
    "",
    ...DESIGN[adapter].map((each) => `- ${each}`),
    "",
    "## Components",
    ...sections,
  ]
  const types = typesSection(adapter, mentioned, problems)
  const serviceTypes = typesSection(adapter, services.mentions, problems, { known: types.names })
  const text = `${out
    .join("\n")
    .replace("\nTYPES\n", () => `\n${types.lines.join("\n")}\n`)
    .replace("\nSERVICES\n", () => `\n${serviceTypes.lines.join("\n")}\n`)
    .replace(
      "\nALSO\n",
      () =>
        `\n${also
          .filter(([name]) => !types.names.has(name))
          .map(([, line]) => line)
          .join("\n")}\n`
    )}\n`
  resolves(adapter, text, problems)
  // The rule for exports: every name of every public entry is in the file.
  for (const [entry, exported] of own.exports) {
    for (const name of exported.keys()) {
      if (/(Props|Emits)$/.test(name) && entry !== "./runtime" && entry !== ".") continue
      // A component of one part: its props type is the component's name with `Props`.
      if (own.components.has(name.replace(/Props$/, ""))) continue
      if (!new RegExp(`\\b${name.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}\\b`).test(text))
        problems.push({
          rule: "exports",
          adapter,
          said: `${name} of @kirana-ui/${adapter}${entry.slice(1)} is not in the file`,
        })
    }
  }
  return text
}

export async function build(): Promise<{ files: Record<string, string>; problems: Problem[] }> {
  const files: Record<string, string> = {}
  const problems: Problem[] = []
  for (const adapter of ADAPTERS)
    files[`packages/${adapter}/llms.txt`] = await fileFor(adapter, problems)
  files["packages/web/llms.txt"] = await web(problems)
  files["packages/core/llms.txt"] = await core(problems)
  refusalsAsSaid(problems)
  return { files, problems }
}

/**
 * The rule for a callback's reasons: whether the vocabulary says its change can be refused is
 * what the core does with the details (`asked`), so a `ChangeNotice` is never a callback whose
 * `cancel()` works, nor the other way round.
 */
function refusalsAsSaid(problems: Problem[]): void {
  for (const [component, parts] of Object.entries(vocabulary)) {
    for (const [part, definition] of Object.entries(parts as Record<string, PartDefinition>)) {
      for (const [callback, each] of Object.entries(definition.callbacks ?? {})) {
        const said = asked(component[0]!.toUpperCase() + component.slice(1), callback)
        if (said === undefined || said === (each.cancelable !== false)) continue
        problems.push({
          rule: "props",
          adapter: "core",
          said: `${component}.${part}'s ${callback} ${said ? "is refused by `details.cancel()`, and the vocabulary says it cannot be" : "cannot be refused, and the vocabulary says `details.cancel()` refuses it"}`,
        })
      }
    }
  }
}

/** How a page with no framework writes things: said by hand, from the adapter's runtime. */
const WEB = [
  'Importing an entry defines its element: `import "@kirana-ui/web/dialog"`. `import "@kirana-ui/web"` defines them all.',
  'The custom element (`<kui-dialog>`) holds the component and draws nothing: it takes no room (`display: contents`) and has no shadow root. Every part, the root among them, is an element of the page\'s own inside it, named by `kui-part`: `<button kui-part="trigger">`. So a trigger is a real button, and the page is the page the other adapters draw.',
  "A part is the page's own element, reached as any element is (`querySelector('[kui-part=\"viewport\"]')`, a framework's ref on it). What it is shows in the `data-*` attributes it writes, listed below, and a change is an event on the custom element. A custom element's `controller` (`document.querySelector(\"kui-carousel\").controller`, there once the element is in the page) holds what the attributes do not say, where its section names it: a carousel's `controller.state` (`index`, `count` …).",
  'A part on a `<button>` writes `type="button"`, so that it never submits a form by accident, unless the element has a `type` of its own (`<button kui-part="root" type="submit">`); a part on an element that is not a button (`<a kui-part="trigger" href="/x">`) writes none. A button on a link that navigates stays a link: `<kui-button native-button="false"><a kui-part="root" href="/x">` is given no `role`, no `tabindex` and none of the button\'s keys (its Enter is its own, and Space does not press it); a disabled one still has `tabindex="-1"` and `aria-disabled`.',
  "A prop is an attribute in kebab case on the custom element (`default-open`), and a property in camel case (`element.defaultOpen`, `element.open = true`). A prop that is a function or an object is a property only, listed for its element.",
  "A change is an event on the custom element, named for its callback (`open-change`, `value-change`): `event.detail` holds the value under its prop's name (`detail.open`) and, where the callback is given them, `detail.details` (`reason`, `event`, `source`, `cancel()`), typed with the reasons its callback is told (`Told<\"open\", boolean, ChangeDetails<DialogOpenChangeReason>>`; each framework package's `llms.txt` lists them, and `isDismissal`, also exported here, says whether a reason puts something away). `event.preventDefault()` keeps the value as it was, on the events each element below says so of. The element then holds the value: it is controlled by writing the property back.",
  "What a part needs of its own is a `kui-` attribute on the part's element: `kui-value`, `kui-disabled`, `kui-index`, `kui-label`, a positioner's `kui-side`, `kui-align`, `kui-side-offset`, `kui-align-offset`, `kui-collision-padding`, `kui-sticky`, `kui-arrow-padding`, `kui-position-method`, `kui-anchor` (the id of the element the popup is placed against, when that is not its trigger) and `kui-collision-boundary` (the id of the element it is held inside). What an attribute cannot say of a positioner (`sideOffset` as a function, `collisionBoundary` as an element or a rectangle, `collisionPadding` a side, `collisionAvoidance`) is the `positioning` property of its custom element, an object of the positioner's options read as the popup comes into the page (`popover.positioning = { sideOffset: ({ anchor }) => anchor.height }`); an attribute on the positioner comes before the same option there. An `id` for the component is `kui-id` on the custom element.",
  'A part that is in the page only some of the time (a closed panel, a popup) is taken out of the page while it is not, and put back where it was; `kui-keep-mounted` on the part keeps it. A portal part (`kui-part="portal"`) is moved to the end of `<body>`.',
  "A part writes its role, ARIA and state attributes on its element over the element's own: `<button kui-part=\"trigger\" aria-expanded=\"true\">` says the part's `aria-expanded`. An attribute the part has no value for is the page's (`aria-controls=\"note\"` while the panel is not in the page), and the page's own comes back when the part stops giving one. A part that writes its own text (a calendar's heading, a meter's value) writes it only while its element has no content of its own.",
  `Not so what a part writes as a default, which it works the same without, and its entry says so: an \`id\` its field names it by, a name, a role description, a message scroller's roles. Such a default is one of ${DEFAULT_ATTRIBUTES}, and one the element has when the part is bound wins over it; one the page first writes after that is not seen, and the part's next value replaces it. The words among them are the root's too, for every part at once: its \`labels\` property, or a password input's \`toggleLabels\`.`,
  'A list the component draws is written once, as a `<template kui-each="name">` where the list goes: it is stamped for each entry, `{field}` in its text and attributes filled from the entry, and an element with `kui-when` kept only for entries of that type.',
  "A component inside another's custom element is that one's own: a `<kui-menu>` inside a `<kui-menu>` is its submenu, a control inside a `<kui-field>` is the field's control.",
  'TypeScript knows each element by its tag (`document.querySelector("kui-dialog")`): its props as properties and its events with their `detail`.',
  "The types an event's `detail` and a property name (`ChangeDetails`, `Side`, `IsoDate` …) are exported by the package root, as types only: `import type { ChangeDetails } from \"@kirana-ui/web\"`. Nothing is imported from `@kirana-ui/core`, which a strict installer keeps out of a project's reach.",
]

/**
 * The names a custom element takes as `kui-part` that are no part of its component: an
 * autocomplete is given the combobox's whole table, and has no value to draw chips or a mark of.
 */
const NOT_PARTS: Record<string, string[]> = {
  autocomplete: ["chips", "chip", "chip-remove", "item-indicator", "value"],
}

/** An element's anatomy: the custom element, then each `kui-part` and list under what it is inside. */
function webAnatomy(
  element: WebElement,
  name: string,
  definition: Record<string, PartDefinition> | undefined,
  problems: Problem[]
): string[] {
  if (!definition) {
    problems.push({ rule: "anatomy", adapter: "web", said: `${name} is not in the vocabulary` })
    return []
  }
  const lines = [`<${element.tag}>`]
  const drawn = new Set<string>()
  const draw = (branch: Branch, depth: number) => {
    const spelled = webSpelling(element, definition, branch.part)
    let next = depth
    if (spelled && spelled.kind !== "element") {
      drawn.add(spelled.name)
      const text =
        spelled.kind === "list"
          ? `<template kui-each="${spelled.name}">`
          : spelled.kind === "submenu"
            ? `<${spelled.name}>`
            : spelled.name
      lines.push(`${"  ".repeat(depth)}${text}${marks(branch)}`)
      next = depth + 1
    }
    for (const each of branch.branches) draw(each, next)
  }
  const top = tree(definition)
  if (top) draw(top, 1)
  // The rule: every `kui-part` the element reads, and every list it draws, is in the tree.
  for (const each of [...element.parts.map((part) => part.name), ...element.lists]) {
    if (drawn.has(each) || NOT_PARTS[element.name]?.includes(each)) continue
    // A list that is no part of the core's is drawn inside a part: a select's chosen values.
    if (element.lists.includes(each) && !element.parts.some((part) => part.name === each)) {
      if (LISTS_INSIDE[element.name]?.[each]) continue
    }
    problems.push({
      rule: "anatomy",
      adapter: "web",
      said: `<${element.tag}>'s ${each} has no place: no part of the vocabulary's ${camel(name)} is spelled so`,
    })
  }
  for (const [each, where] of Object.entries(LISTS_INSIDE[element.name] ?? {})) {
    const at = lines.findIndex((line) => line.trim().replace(/ \(.*$/, "") === where.part)
    if (at < 0) continue
    const depth = lines[at]!.length - lines[at]!.trimStart().length
    if (where.around) {
      // The list is around the part: the part and what it holds move in under it.
      let end = at + 1
      while (end < lines.length && lines[end]!.length - lines[end]!.trimStart().length > depth)
        end++
      for (let line = at; line < end; line++) lines[line] = `  ${lines[line]}`
      lines.splice(at, 0, `${" ".repeat(depth)}<template kui-each="${each}">`)
    } else {
      lines.splice(at + 1, 0, `${" ".repeat(depth + 2)}<template kui-each="${each}"> (optional)`)
    }
  }
  return lines
}

/**
 * The lists a custom element draws that are no part of the core's, and where each is written:
 * in a part (what a framework draws with a function child or a slot), or around one (a week's
 * days, which a framework draws from the week it is given).
 */
const LISTS_INSIDE: Record<string, Record<string, { part: string; around?: true }>> = {
  select: { values: { part: "value" } },
  calendar: { days: { part: "cell", around: true } },
  "date-picker": { days: { part: "cell", around: true } },
  "month-picker": { months: { part: "cell", around: true } },
  "year-picker": { years: { part: "cell", around: true } },
}

/**
 * A part's `kui-` attributes that are older spellings of another, still read: left out, as a
 * prop marked `@deprecated` is (`kui-close-on-select` is the one to write).
 */
const OLDER_PART_ATTRIBUTES = new Set(["kui-close-on-click"])

/** How a page holds and uses the actions of an element that takes `actionsRef`. */
const WEB_ACTIONS =
  "An element that lists `actionsRef` among its properties can also be moved from outside its parts: a dialog opened by a key of the page's, a carousel sent to a slide. The property is an object of the page's whose `current` the element fills with its actions while it is in the page, and sets back to `null` when it leaves: `const actions = { current: null }`, `document.querySelector(\"kui-carousel\").actionsRef = actions`, then `actions.current?.goTo(2)`. What its actions are is its type, which the property's own line names or the element's name gives (`CarouselActions`), from `@kirana-ui/web` as types, written out in each framework package's `llms.txt`. A change an action makes is told as the element's event, as a person's is, with `detail.details.reason === \"imperative-action\"`. Every handle also gives `state()`, the component's state now, and `subscribe(listener)`, which calls `listener` with the state at each change and returns the stop."

/** How a page virtualizes a custom element's list: the shared rule, in the elements' terms. */
const WEB_LONG_LISTS =
  "A long list draws only the rows in view, with a virtualizer of the page's own (`@tanstack/virtual-core`, or a window the page keeps itself): `<kui-listbox>`, `<kui-select>`, `<kui-combobox>`, `<kui-autocomplete>` and `<kui-command>` take `virtualized` as a property, a `ListCollection` of every row (`count`, `label(index)` for typing, `disabled(index)`, `indexOf(value)` for where a list opens, and `scrollToIndex(index)`, the virtualizer's own scroll). It is read whether the page sets it before the element is defined or after, and again each time the page sets another. The page draws the rows in view itself, each an `item` with its `kui-value` and its `kui-index` (its place among them all, read again as the page changes it), in an element of the page's own as tall as every row, where the anatomy puts the items: the element takes each row as it comes into the page and lets go of it as it leaves. Rows may be kept by value (a row the filter keeps keeps its element, and only its `kui-index` changes) or by place: an element the page gives another `kui-value` and `kui-index` is the item for that row from then on, whichever it writes first, and the highlight stays with the row it is on. A popup's list is out of the page while it is closed, and no lookup finds it then; it is the same element each time it comes back, with the rows the page left in it, which it takes again. A virtualizer holds it from before the element is defined, or finds it by an id of the page's own while the popup is open, and draws its rows as the list comes into the page (a library that measures its box does). The keys then move by place: a row that is not drawn is asked for and takes the highlight as it arrives, and each row says `aria-setsize` and `aria-posinset`. A combobox, an autocomplete and a command filter nothing then, and take no `<template kui-each=\"collection\">`: the collection is what is left, so the page filters by the text `input-value-change` tells it (an autocomplete's `value-change`) and sets the collection of what is left, and the `empty` part is drawn while its `count` is 0."

/** The custom elements' file: each element's attributes, properties, events, parts and lists. */
async function web(problems: Problem[]): Promise<string> {
  const elements: WebElement[] = webElements()
  const react = await reference("react")
  const out: string[] = [
    "# @kirana-ui/web",
    "",
    "> Kirana Primitives as custom elements, for a page with no framework: headless, accessible components with no styles of their own. The same components, parts, attributes and behaviour as on React, Vue, Svelte, Solid and Angular, from one core.",
    "",
    'Generated from the library\'s own source (`bun scripts/llms.ts`), and checked against it: every element, attribute, event and part here is in the package, and what is not here is not. In order: installing it and its entries; "Using it" (the rules of every element); "For a design system"; then "Elements" (each one\'s attributes, properties, events, parts and anatomy). The types an event or a property names, the agent bridge and the testing kit are the same as on every framework, and are written out in each framework package\'s `llms.txt`, not here.',
    "",
    changes("web"),
    "",
    "## Install and entries",
    "",
    "Install `@kirana-ui/web`. It is enough: the core it is built on comes with it, and what the core gives an application is also an entry of this package (`@kirana-ui/web/agent`, `@kirana-ui/web/testing`).",
    "",
    `Its entries: an entry per element (\`@kirana-ui/web/tabs\`, ${elements.length} of them), the package root \`@kirana-ui/web\` (every element at once), \`@kirana-ui/web/runtime\` (\`defineElement\`, for an element of your own), \`@kirana-ui/web/agent\` and \`@kirana-ui/web/testing\` (the agent bridge and the testing kit: what they give is the same on every framework, and written out in each framework package's \`llms.txt\`). A component can also be driven with no custom element, from the core directly, as the \`llms.txt\` of \`@kirana-ui/core\` says under "On a framework without an adapter".`,
    "",
    "The attributes and CSS variables below are also data and typed selectors, for a design system: install `@kirana-ui/vocabulary` for them. It is its own package, and not installed with this one.",
    "",
    "An agent's skill is in the package: `node_modules/@kirana-ui/web/skills/kirana-ui-primitives/SKILL.md`.",
    "",
    "## Using it",
    "",
    ...WEB.map((each) => `- ${each}`),
    `- ${ANATOMY} There the first line is the custom element, which holds a root that draws nothing; a \`<template kui-each>\` is a list; a \`<kui-menu>\` inside a menu's popup is its submenu.`,
    // The custom elements take no portal provider, and a long list is said in their terms.
    ...shared("web")
      .filter((each) => !each.startsWith("`PortalProvider`"))
      .map((each) => `- ${each.startsWith("A long list") ? WEB_LONG_LISTS : each}`),
    `- ${WEB_ACTIONS}`,
    "",
    "### For a design system",
    "",
    "- A design system's own element (a badge, a breadcrumb's link) is the page's own element, with its own classes and attributes: nothing of the library's is needed for it, and none is given, since a custom element's parts are the page's own elements too and are composed by writing them.",
    `- ${TOOLTIP_WAIT} A design system whose tooltips open at once writes \`delay="0"\` on each \`<kui-tooltip>\`.`,
    "",
    "## Elements",
  ]
  const known = exportsIn("web")
  for (const element of elements) {
    const name = pascal(element.name)
    const definition = (vocabulary as Record<string, Record<string, PartDefinition>>)[camel(name)]
    const theirs = react.components.get(name)
    const root = theirs?.parts.find((each) => each.part === "Root") ?? theirs?.parts[0]
    // A prop's comment: React's root's, the element's own type's, or another of React's parts'
    // (a toast's `placement` is its viewport's).
    const doc = (prop: string) =>
      root?.props.find((each) => each.name === prop)?.doc ||
      element.docs[prop] ||
      theirs?.parts.flatMap((part) => part.props).find((each) => each.name === prop)?.doc ||
      ""
    // An attribute or an event for an older name of a prop (`@deprecated` on React's) is left out.
    const older = (prop: string) =>
      element.older.includes(prop) ||
      Boolean(root?.props.find((each) => each.name === prop)?.deprecated)
    out.push("", `### ${name}`, "", "```", `import "@kirana-ui/web/${element.name}"`, "```", "")
    if (!known.has(`./${element.name}`))
      problems.push({
        rule: "imports",
        adapter: "web",
        said: `@kirana-ui/web/${element.name} is not an entry`,
      })
    // The comment on the tag begins with the tag itself, as a page writes it; one that does not is led by it.
    out.push(
      element.doc.startsWith(`\`<${element.tag}>\``)
        ? element.doc
        : `\`<${element.tag}>\`${element.doc ? `: ${element.doc}` : ""}`,
      ""
    )
    if (element.attributes.length > 0) {
      out.push("Attributes of the element (each also a property, in camel case):", "")
      for (const each of element.attributes) {
        if (older(camel(pascal(each.name)))) continue
        const said = doc(camel(pascal(each.name)))
        out.push(`- \`${each.name}\` (${each.kind})${said ? `: ${said}` : ""}`)
      }
      // The component's id, where React's root says it goes somewhere else than its element.
      const id = root?.props.find((each) => each.name === "id")?.doc
      if (id) out.push(`- \`kui-id\` (string): ${id}`)
      out.push("")
    }
    if (element.properties.length > 0) {
      out.push("Properties only:", "")
      for (const each of element.properties) {
        // An item's place is its element's `kui-index` here.
        const said =
          each === "virtualized" ? doc(each).replaceAll("`index`", "`kui-index`") : doc(each)
        out.push(`- \`${each}\`${said ? `: ${said}` : ""}`)
      }
      out.push("")
    }
    if (element.events.length > 0) {
      out.push("Events:", "")
      for (const each of element.events) {
        if (older(each.callback)) continue
        // A callback of one argument has no details to hand on; one with them may be told after the change.
        const type = theirs?.parts
          .flatMap((part) => part.props)
          .find((prop) => prop.name === each.callback)?.type
        const detailed = /details\??: \w+/.test(type ?? "")
        const refusable = detailed && asked(name, each.callback) !== false
        out.push(
          `- \`${each.event}\`: \`event.detail.${each.prop}\`${detailed ? ", with `event.detail.details`" : ""}.${refusable ? ` \`preventDefault()\` keeps \`${each.prop}\` as it was.` : detailed ? " It is told, not asked: `preventDefault()` changes nothing." : " It reports something that happened: there is nothing to keep."}`
        )
      }
      out.push("")
    }
    // The rule for elements: what TypeScript is told the element tells is what it tells.
    const typed = (element.typed ?? []).map((each) => `${each.event}:${each.callback}:${each.prop}`)
    const told = element.events.map((each) => `${each.event}:${each.callback}:${each.prop}`)
    for (const each of told.filter((one) => !typed.includes(one)))
      problems.push({
        rule: "elements",
        adapter: "web",
        said: `<${element.tag}> tells ${each.split(":")[0]} (${each.split(":").slice(1).join(", ")}), which its HTMLElementTagNameMap entry does not type so`,
      })
    for (const each of typed.filter((one) => !told.includes(one)))
      problems.push({
        rule: "elements",
        adapter: "web",
        said: `<${element.tag}>'s HTMLElementTagNameMap entry types ${each.split(":")[0]} (${each.split(":").slice(1).join(", ")}), which its changes do not tell so`,
      })
    if (element.parts.length > 0) {
      out.push("Parts (`kui-part`), each with the `kui-` attributes its element is read for:", "")
      for (const each of element.parts) {
        const current = each.attributes.filter((one) => !OLDER_PART_ATTRIBUTES.has(one))
        out.push(`- \`${each.name}\`${current.length ? `: ${current.map(code).join(", ")}` : ""}`)
      }
      out.push("")
    }
    if (element.lists.length > 0)
      out.push(`Lists (\`<template kui-each="…">\`): ${element.lists.map(code).join(", ")}.`, "")
    out.push("Anatomy:", "", "```", ...webAnatomy(element, name, definition, problems), "```", "")
    const described = definition
      ? Object.entries(definition).filter(([, part]) => stateLines(part).length > 0)
      : []
    // A part by the name the page writes it: its `kui-part`, its list, or the custom element.
    const spell = (part: string) => {
      const spelled = definition && webSpelling(element, definition, part)
      if (!spelled) return part
      if (spelled.kind === "list") return `kui-each="${spelled.name}"`
      if (spelled.kind === "part") return spelled.name
      return `<${spelled.name}>`
    }
    if (described.length > 0) {
      out.push("Attributes and CSS variables, by part (`kui-part`):", "")
      for (const [part, each] of described)
        out.push(`- ${spell(part)}: ${each.description}`, ...stateLines(each))
      out.push("")
    }
    out.push(...unmarked(definition, spell))
    while (out.at(-1) === "") out.pop()
  }
  const text = `${out.join("\n")}\n`
  resolves("web", text, problems)
  return text
}

/** The example of the core's guide: a file that `tests/core/without-an-adapter.test.ts` drives. */
const EXAMPLE = "tests/core/without-an-adapter.ts"

/** The example as a project writes it: by the names the core is published under. */
const published = (text: string) =>
  text
    .replace(/"\.\.\/\.\.\/packages\/core\/src\/index\.ts"/g, '"@kirana-ui/core"')
    .replace(/"\.\.\/\.\.\/packages\/core\/src\/([\w-]+)\.ts"/g, '"@kirana-ui/core/$1"')
    .trimEnd()

/** The core's entries that are no component's. */
const NO_COMPONENT = new Set([
  ".",
  "./reactivity",
  "./dom",
  "./vocabulary",
  "./authoring",
  "./testing",
  "./agent",
  "./reasons",
])

/**
 * The props that say only how a component begins, and are not followed once it is made: each
 * `default…`, those whose comment says so ("Read once"), and those a maker names in a constant
 * of its own and reads nowhere else (`const initial = props.peek().initial ?? "bottom"`).
 */
function notFollowed(component: string, props: Described): string[] {
  const held = new Set<string>()
  for (const file of filesOf(component)) {
    const source = programOf("core").getSourceFile(join(ROOT, "packages/core/src", file))!
    const text = source.getFullText()
    for (const maker of source.statements) {
      if (!ts.isFunctionDeclaration(maker) || !maker.name?.text.startsWith("create")) continue
      for (const each of maker.body?.statements ?? []) {
        if (!ts.isVariableStatement(each)) continue
        for (const { initializer } of each.declarationList.declarations) {
          const name = /^(?:Boolean\()?props\.peek\(\)\.(\w+)\b/.exec(initializer?.getText() ?? "")
          if (!name) continue
          const reads = text.match(new RegExp(`props\\.(?:peek|get)\\(\\)\\.${name[1]}\\b`, "g"))
          if (reads?.length === 1) held.add(name[1]!)
        }
      }
    }
  }
  return (props.members ?? []).flatMap(({ text, doc }) => {
    const name = /^\w+/.exec(text)?.[0] ?? ""
    return held.has(name) || /^default[A-Z]/.test(name) || /\bread once\b/i.test(doc) ? [name] : []
  })
}

/** The guide: how a controller is driven by hand. Every step is one `EXAMPLE` takes. */
const guide = (): string[] => [
  "Every adapter does the same few things with a controller, and so does a project whose framework has none: make it from a signal of its props, put each of its parts on an element, start it, and undo that when the elements leave. This is the message scroller, driven so. It runs as it stands, on the page's own elements; where each of its pieces goes in a framework is said after it.",
  "",
  "```ts",
  published(read(EXAMPLE)),
  "```",
  "",
  "```ts",
  "const chat = conversation(elements, {",
  '  id: "chat",',
  "  onAtBottomChange: (atBottom, details) => console.log(atBottom, details.reason),",
  "})",
  'const message = chat.add(element, { value: "m1", anchor: true })',
  'message.update({ value: "the id the server gave it", anchor: true })',
  "chat.dispose()",
  "```",
  "",
  "**The props are a signal of the core's.** `signal(value)` from `@kirana-ui/core`, holding an object of the component's props type.",
  "",
  "- **`id`**: most props types require one, and an adapter makes it where its caller gives none. It names the component's elements for one another (`aria-controls`, `aria-labelledby`), so it is one of its own in the page, and the same on a server and in the browser.",
  "- **Followed, or only where it begins.** Some props say how a component begins, and changed later they move nothing: the scroller's `initial` and its `id`, and every `default…` of a component (which a form's reset goes back to). Each component below lists its own as \"Not followed once it is made\". Every other prop is followed, or read each time it is needed.",
  "- **A prop changes by setting the signal**, with a new object (`props.set({ ...props.peek(), threshold: 40 })`): a field written on the object it holds is not heard. Set it from the framework's effect that follows those props.",
  "- **A callback is a prop.** It is read when it is called, so the one set last is the one that hears. A change's is called as `(value, details)`, with `details.reason`, `details.event` and `details.source`; one typed `ChangeDetails` can be refused with `details.cancel()`, and one typed `ChangeNotice` (every one of the scroller's) tells of what has happened already.",
  "- **A value the caller holds** (`open`, `value`) is given in the props, and its callback sets the signal again: `onOpenChange: (open) => props.set({ ...props.peek(), open })`. Given and not set again, it stays as it was. Left out, the component holds its own, from its `default…`.",
  "",
  "**The controller is made once**, where the component is set up: `createMessageScroller(props)`. That touches no DOM, so a server can do it. A maker that takes `around` is given there what the component is inside, as the other controllers or their signals: `createCheckbox(props, { field })` in a field, `{ direction }` under a reading direction of the project's. `createLabel` takes that alone.",
  "",
  "**Each part goes on an element**: `bind(element, part)` writes the part's attributes, listens for its events and does its DOM work, and writes an attribute again whenever the part's say changes. It returns the undo.",
  "",
  "- **The element is in the page when it is bound**, since a part measures it and looks at what is around it. Frameworks hand a ref over before that: bind in the hook that runs once the component is in the page. In the scroller's case its first messages are bound in the same task as its viewport, or before it: what is bound later was added, and an anchor added at the end is brought to the top.",
  "- **Bind where the framework tracks nothing.** A part is read as it is bound, its options getter with it: a getter that read the framework's own state inside one of the framework's effects would have the part bound again at each change.",
  `- **What a part writes is the part's, but for its defaults**: its role, its ARIA and its state attributes are written over the element's own. A default is what the part works the same without, and its entry says so: an \`id\` its field names it by, a name, a role description, a message scroller's roles, each one of ${DEFAULT_ATTRIBUTES}. \`bind\` reads the element's own of those once, as it binds, and one that is there wins for as long as the binding lasts, so write them before binding, as a framework that draws the element first does: one first written afterwards is not seen, and the part's next value replaces it. One that already says what the part says is taken for the part's, written by a server, and goes on changing. The class and every other attribute are the page's, and so is a button's own \`type\` (the part writes \`type="button"\` where there is none).`,
  "- **A part in the page only at times** (a dialog's popup, a menu's, a panel) is drawn while the controller's `mounted` signal holds, or the part's own where it has one: when it turns true, put the element in the page and bind it; when it turns false, undo the binding and take the element out. That is after the part's closing transition, which it waits for.",
  "- **A placed popup's options** (`side`, `align`, `sideOffset`) are the controller's own signal, `positioning`: `popover.positioning.set({ side: \"top\" })`.",
  "- **A form control's hidden native input is a part as well** (a checkbox's `input`, a combobox's `hidden`): draw an `<input>` for it, or no form reads the control. A checkbox's, a switch's and a radio's is the last child of its element, since a press on the box presses it.",
  "",
  "**A part's options are a getter, and what it reads is what wakes it.** `item(() => told.get())` and `buttonPart(() => button.get())` are read inside the core's own computeds and effects. Those hear signals of the core's and nothing else: a getter that reads a plain variable, or another framework's state, gives what that holds each time it is read, and is not read again because it changed. The button keeps its old `data-direction` until something else the button reads changes. So hold a part's options in a signal of the core's, read that in the getter, and set it from the framework's effect.",
  "",
  "**`mount()` starts what runs while the component is in the page**, and returns its stop. Call it once the parts are bound, for every component, whether or not it has anything to start. A part made with a `mount()` of its own is started and stopped the same way, with its element.",
  "",
  "**Reading a controller.** `atBottom`, `state` and the others are signals: `.peek()` is the value now, `.get()` the value read by a computed or an effect of the core's, and `subscribe(listener)` calls `listener` after each change, not at once, and returns its undo. To draw from one, copy it into the framework's own state: once as the component is set up, then in the listener (`follow` in the example). A callback of the props tells the same change with its reason. The controller's methods (`scrollToItem`, a dialog's `setOpen`) are called from anywhere; one that takes `details` is given `details(\"a-reason\", event)`, from `@kirana-ui/core`.",
  "",
  "**Undo in reverse**: the subscriptions, what `mount()` returned, then each `bind`. A part's undo takes its listeners and observers away and leaves the attributes as they last were, for an element that is leaving the page. After it, setting a signal the parts read changes nothing on the elements.",
  "",
  "**On a server**, make the controller and write what `part.props.peek()` holds a value for as the element's attributes, but for its handlers; `write(element, part)` does it for a document a server holds. The browser then makes a controller with the same `id` and binds the element it finds.",
  "",
  "**One copy of the core.** A signal made by one copy is not followed by another, so a project has `@kirana-ui/core` once, at one version.",
]

/** What each entry of the core's is for, that is no component's. */
const CORE_ENTRIES = [
  "- `@kirana-ui/core`: the signals, `bindable`, `details`, `flag`, `mergeProps`, `bind` and `write`, and the types every component shares.",
  "- `@kirana-ui/core/authoring`: the services the components are made of.",
  "- `@kirana-ui/core/reactivity` and `@kirana-ui/core/dom`: the signals alone, and `bind`, `write` and `eventType` alone; the root has both.",
  "- `@kirana-ui/core/vocabulary`: every part's attributes and CSS variables as data (`vocabulary.messageScroller.item.states`), which `@kirana-ui/vocabulary` publishes for a design system.",
  "- `@kirana-ui/core/reasons`: types alone, the reasons each callback is told.",
  "- `@kirana-ui/core/agent` and `@kirana-ui/core/testing`: the agent bridge (`createAgent`) and the testing kit (`faults`, `known`, `serialize`, `settled`, `recorder`). They read the page, so they work on one drawn from the core alone.",
]

/** The core's file: for whoever builds a component on it, or drives one with no adapter. */
async function core(problems: Problem[]): Promise<string> {
  const react = await reference("react")
  const program = programOf("core")
  const own = exportsIn("core")
  const root = own.get(".")!

  // What each entry's functions take and give, and every type its makers name, with the types
  // those name in turn.
  const typeNamed = (entry: string, name: string): Named | undefined => {
    const checker = program.getTypeChecker()
    const source = checker.getSymbolAtLocation(program.getSourceFile(entries("core").get(entry)!)!)!
    let symbol = checker.getExportsOfModule(source).find((each) => each.name === name)
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    const declaration = symbol?.declarations?.[0]
    return declaration && { name, file: "packages/core", declaration, checker }
  }
  const types = new Map<string, Described>()
  const users = new Map<string, Set<string>>()
  const reach = (mentions: Named[], entry: string) => {
    const queue = [...mentions]
    const met = new Set<string>()
    while (queue.length > 0) {
      const each = queue.shift()!
      const said = each.file && each.declaration ? describe(each) : undefined
      if (!said || met.has(said.name)) continue
      met.add(said.name)
      if (!types.has(said.name)) types.set(said.name, said)
      users.set(said.name, (users.get(said.name) ?? new Set()).add(entry))
      queue.push(...said.mentions)
    }
  }
  const components = [...entries("core")]
    .filter(([entry]) => !NO_COMPONENT.has(entry))
    .map(([entry, file]) => {
      const functions = [...own.get(entry)!]
        .filter(([, kind]) => kind === "value")
        .map(([name]) => ({ name, call: callOf(program, file, name) }))
      const makers = functions.filter(({ name }) => /^create[A-Z]/.test(name))
      reach(
        makers.flatMap(({ call }) => call?.mentions ?? []),
        entry
      )
      // And the types it exports that none of those names (a handle's state).
      reach(
        [...own.get(entry)!].flatMap(([name, kind]) =>
          kind === "type" && !types.has(name) ? (typeNamed(entry, name) ?? []) : []
        ),
        entry
      )
      const others = functions.filter((each) => !makers.includes(each))
      return {
        entry,
        name: pascal(entry.slice(2)),
        file: file.slice(ROOT.length + 1),
        makers,
        others,
      }
    })

  // A type is said with the component whose file declares it, or with the one component that
  // names it. One the root exports, or that several components name, is under "Shared types".
  const homeOf = (each: Described): string | undefined => {
    if (root.has(each.name)) return undefined
    const declared = components.find(({ file }) => file === each.file)
    const by = [...(users.get(each.name) ?? [])]
    return declared?.entry ?? (by.length === 1 ? by[0] : undefined)
  }
  // `elements` is what the adapters draw each part on; `theirs` the props an adapter's file
  // explains, which are then listed without their comment.
  const typeLines = (
    each: Described,
    elements = new Map<string, string>(),
    theirs = new Set<string>()
  ): string[] => {
    const head = `\`${each.name}${each.generics.length ? `<${each.generics.join(", ")}>` : ""}\``
    const text = each.text
      ?.replace(/\/\*.*?\*\/ /g, "")
      .replace(/< /g, "<")
      .replace(/ >/g, ">")
    if (!each.members) return [`- ${head}: \`${text}\`${each.doc ? `. ${each.doc}` : ""}`]
    return [
      `- ${head}${each.doc ? `: ${each.doc}` : ""}`,
      ...each.members.map((member) => {
        const name = /^\w+/.exec(member.text)?.[0] ?? ""
        const element = member.text.endsWith(": Part") && elements.get(name)
        const said = member.doc && !theirs.has(name) ? `: ${member.doc}` : ""
        const signature = member.text.replace(/\( /g, "(").replace(/ \)/g, ")")
        return `    - \`${signature}\`${element ? ` (\`<${element}>\`)` : ""}${said}`
      }),
    ]
  }

  const sections = components.flatMap(({ entry, name, makers, others }) => {
    // The element the adapters draw each part on, by the part's name in the controller.
    const elements = new Map<string, string>()
    for (const { part, element } of react.components.get(name)?.parts ?? [])
      if (element)
        for (const each of [camel(part), `${camel(part)}Part`]) elements.set(each, element)
    // A maker's comment is what its component is, and a constant's what it measures: one with
    // none fails.
    const line = (each: (typeof makers)[number]) =>
      exportLine("core", entry, each.name, problems, "core", each.call?.signature)
    const here = [...types.values()].filter((each) => homeOf(each) === entry)
    const taken = makers.map(({ call }) => call?.signature ?? "").join(" ")
    const isProps = (each: Described) => taken.includes(`ReadonlySignal<${each.name}`)
    const begins = new Set(here.filter(isProps).flatMap((each) => notFollowed(name, each)))
    const theirs = new Set(
      (react.components.get(name)?.parts ?? []).flatMap((part) =>
        part.props.filter((each) => each.doc).map((each) => each.name)
      )
    )
    // What this component takes or gives by another name: an alert dialog's controller is a
    // `Dialog`. What a maker takes as `around` is said once, in the guide.
    const named = `${taken.replace(/, around.*?\): /g, ") ")} ${here.map((each) => each.text ?? "").join(" ")}`
    const borrowed = [...types.values()].flatMap((each) => {
      const home = homeOf(each)
      if (home === entry || root.has(each.name) || each.name.endsWith("Reason")) return []
      if (!new RegExp(`\\b${each.name}\\b`).test(named)) return []
      // A type parameter of the same name is not that type.
      if (here.some(({ generics }) => generics.some((one) => one.startsWith(`${each.name} `))))
        return []
      return [`${code(each.name)} under ${home ? pascal(home.slice(2)) : '"Shared types"'}`]
    })
    return [
      "",
      `### ${name}`,
      "",
      "```ts",
      `import { ${makers.map((each) => each.name).join(", ")} } from "@kirana-ui/core${entry.slice(1)}"`,
      "```",
      "",
      ...makers.map(line),
      ...(begins.size > 0
        ? [`- Not followed once it is made: ${list([...begins].map(code))}.`]
        : []),
      ...(borrowed.length > 0 ? [`- See ${list(borrowed)}.`] : []),
      ...here.flatMap((each) => typeLines(each, elements, isProps(each) ? theirs : undefined)),
      ...others.map(line),
    ]
  })

  // The services, with the types they name.
  const services = servicesOf("core", problems)
  const serviceTypes = typesSection("core", services.mentions, problems, {
    known: new Set([...root.keys(), ...types.keys()]),
  })
  const rootOf = (wanted: "value" | "type") =>
    [...root].filter(([, kind]) => kind === wanted).map(([name]) => name)
  // The root's own types: described from the declarations the program holds.
  for (const name of rootOf("type")) {
    const said = types.has(name) ? undefined : describe(typeNamed(".", name)!)
    if (said) types.set(name, said)
  }

  const text = `${[
    "# @kirana-ui/core",
    "",
    "> The framework-free core of Kirana Primitives: every behaviour of every component as a controller, headless and accessible, with no styles of its own. The adapters for React, Vue, Svelte, Solid, Angular and custom elements draw these.",
    "",
    'Generated from the library\'s own source (`bun scripts/llms.ts`), and checked against it: every function and every type here is in the package. In order: who installs the core, and its entries; "On a framework without an adapter" (a controller driven by hand, whole); "Building a component of your own" (the services); "The root"; "Shared types"; then "Components" (what makes each one, what it takes and what it gives).',
    "",
    changes("core"),
    "",
    "## Install and entries",
    "",
    `An application on a framework with an adapter installs that package, and needs no other: ${list(ADAPTERS.map((each) => `\`@kirana-ui/${each}\` (${list(peersOf(each).map(([name, range]) => `${code(name)} ${range}`))})`))}, or \`@kirana-ui/web\`, custom elements for a page with no framework. Its \`llms.txt\` is the one to read. Install \`@kirana-ui/core\` by name for two things:`,
    "",
    "- a component of your own, beside an adapter: the core at that adapter's exact version, since the two must share one copy;",
    "- a framework the library has no adapter for, or a version of one that its adapter does not run on (Solid 1).",
    "",
    `Its entries: one per component (\`@kirana-ui/core/tabs\`, ${components.length} of them, each named under its component below), and:`,
    "",
    ...CORE_ENTRIES,
    "",
    "No other path is an entry. An agent's skill is in the package: `node_modules/@kirana-ui/core/skills/kirana-ui-primitives/SKILL.md`.",
    "",
    "## On a framework without an adapter",
    "",
    ...guide(),
    "",
    "## Building a component of your own",
    "",
    "A component of your own is made as the library's are: a controller, `createX(props, around?)`, that gives its signals, its parts (`{ props, attach }`) and `mount()`, and is then drawn by an adapter or as above. These are the services they are made of, from `@kirana-ui/core/authoring`:",
    "",
    ...services.lines,
    "",
    'The types they name, from the same entry unless it says another (the rest are under "Shared types"):',
    "",
    ...serviceTypes.lines,
    "",
    "## The root",
    "",
    "What `@kirana-ui/core` exports beside its types. `signal(value, equals?)` is read and set, `computed(fn, equals?)` is read alone, and each tells nothing while `equals` (`Object.is` when left out) says the new value is the old one:",
    "",
    ...rootOf("value").map((name) => {
      const file = entries("core").get(".")!
      const signature = `${name}${callOf(program, file, name)?.signature ?? ""}`
      const doc = exportedAs(program, file, name)?.doc
      if (!doc)
        problems.push({
          rule: "exports",
          adapter: "core",
          said: `${name} of @kirana-ui/core has no comment`,
        })
      return `- \`${signature}\`${doc ? `: ${doc}` : ""}`
    }),
    "",
    "## Shared types",
    "",
    "The types several components name, and every type of the root. Those the root exports are imported from `@kirana-ui/core`; of the others, one that can be imported says from where.",
    "",
    ...[...types.values()]
      .filter((each) => !homeOf(each))
      .sort((a, b) => a.name.localeCompare(b.name))
      .flatMap((each) => {
        const [head, ...members] = typeLines(each)
        const from = root.has(each.name) ? undefined : importable("core", each.name, each.files)
        return [from ? head!.replace(/^(- `[^`]+`)/, `$1 (\`${from}\`)`) : head!, ...members]
      }),
    "",
    "## Components",
    "",
    "For each, in this order: its maker; the props it does not follow; its types, its props and the controller it gives among them. A `Part` goes on an element, and the tag after it is what the adapters draw it on. The attributes and CSS variables a part writes are data, in `@kirana-ui/core/vocabulary`.",
    "",
    "The props are those of the component of the same name in every adapter, with the `id` an adapter makes for its caller. What each means is a comment in the package's own declarations (`node_modules/@kirana-ui/core/src/dialog.d.ts`), and is in each adapter's `llms.txt`; here a prop has its comment where the adapters give it another way, or not at all.",
    ...sections,
  ].join("\n")}\n`
  resolves("core", text, problems)
  // The rule for exports: every function and constant of a component's entry is in the file.
  for (const { entry } of components)
    for (const name of own.get(entry)!.keys())
      if (!new RegExp(`\\b${name}\\b`).test(text))
        problems.push({
          rule: "exports",
          adapter: "core",
          said: `${name} of @kirana-ui/core${entry.slice(1)} is not in the file`,
        })
  return text
}

if (import.meta.main) {
  const { files, problems } = await build()
  const check = process.argv.includes("--check")
  let stale = 0
  for (const [path, text] of Object.entries(files)) {
    if (!text) continue
    const at = join(ROOT, path)
    if (check) {
      if (!existsSync(at) || readFileSync(at, "utf8") !== text) {
        console.log(`stale  ${path}  (bun scripts/llms.ts)`)
        stale++
      }
    } else {
      writeFileSync(at, text)
      console.log(`wrote ${path}  ${(text.length / 1024).toFixed(1)} KB`)
    }
  }
  const said = new Set<string>()
  for (const each of problems) {
    const line = `RULE   ${each.rule}  ${each.adapter}: ${each.said}`
    if (!said.has(line)) console.log(line)
    said.add(line)
  }
  if (said.size > 0) {
    const broken = [...new Set(problems.map((each) => each.rule))]
    for (const rule of broken) console.log(`\n${rule}: ${RULES[rule]}`)
  }
  if (check || said.size > 0) {
    console.log(
      stale === 0 && said.size === 0
        ? "llms: current"
        : `llms: ${stale} out of date, ${said.size} against the rules`
    )
    process.exit(stale === 0 && said.size === 0 ? 0 : 1)
  }
}
