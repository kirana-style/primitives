/**
 * Uses the packed packages as a project would: installs the tarballs `scripts/pack.ts` made into
 * an empty folder with the five frameworks, loads every export in Node, renders a component on a
 * server with each adapter, and type-checks a file per adapter against the packages'
 * declarations. Svelte's components are compiled from the package first, as a project's own
 * Svelte would; Angular's are finished by Angular's compiler at run time.
 *
 *   bun scripts/pack.ts && bun scripts/consume.ts   # the tarballs in dist-packages/
 *   bun scripts/consume.ts --version 0.1.0          # that release, from the registry
 *   … --version <version> --registry <url>          # from another registry (a rehearsal)
 *
 * From the registry it first waits until the edge it reaches lists the version for every package:
 * a release ends when the registry has accepted it, and an edge may serve its older list for
 * as long as the registry's own `max-age` says. The wait is bounded by that age.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const packed = path.join(root, "dist-packages")
const option = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index < 0 ? undefined : process.argv[index + 1]
}
const released = option("version")
const registry = (option("registry") ?? "https://registry.npmjs.org").replace(/\/$/, "")
const rehearsed = registry !== "https://registry.npmjs.org"
const ADAPTERS = ["react", "vue", "svelte", "solid", "angular", "web"]
// The releases published before every package carried `CHANGELOG.md`.
const SHIPPED_NO_CHANGELOG = ["0.1.0", "0.1.1", "0.2.0", "0.3.0"]
// The core carries an `llms.txt` from the release after this one.
const LAST_NO_CORE_FILE = "0.4.8"
const noCoreFile =
  released !== undefined &&
  !rehearsed &&
  released.localeCompare(LAST_NO_CORE_FILE, undefined, { numeric: true }) <= 0
const tarballs = released ? [] : readdirSync(packed).filter((file) => file.endsWith(".tgz"))
if (!released && tarballs.length === 0)
  throw new Error("nothing is packed: run `bun scripts/pack.ts` first")

const catalog = (
  JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as {
    workspaces: { catalog: Record<string, string> }
  }
).workspaces.catalog
// What the project depends on: each tarball, or each package at the released version.
const names = released
  ? readdirSync(path.join(root, "packages")).map((stage) => ({
      name: `@kirana-ui/${stage}`,
      spec: released,
    }))
  : tarballs.map((file) => ({
      name: `@kirana-ui/${file.replace(/^kirana-ui-/, "").replace(/-\d.*$/, "")}`,
      spec: `file:${path.join(packed, file)}`,
    }))

/** Waits until this edge lists the released version of every package, for the cache's age at most. */
async function served(version: string) {
  const started = Date.now()
  for (;;) {
    let maxAge = 0
    const missing: string[] = []
    await Promise.all(
      names.map(async ({ name }) => {
        const response = await fetch(`${registry}/${name.replaceAll("/", "%2f")}`, {
          headers: { Accept: "application/vnd.npm.install-v1+json" },
          signal: AbortSignal.timeout(15_000),
        }).catch(() => undefined)
        const age = /max-age=(\d+)/.exec(response?.headers.get("cache-control") ?? "")
        if (age) maxAge = Math.max(maxAge, Number(age[1]))
        const json = response?.ok
          ? ((await response.json()) as { versions?: Record<string, unknown> })
          : undefined
        if (!json?.versions?.[version]) missing.push(name)
      })
    )
    if (missing.length === 0) return
    if (Date.now() - started > (maxAge + 120) * 1000) {
      throw new Error(
        `${missing.join(", ")} did not list ${version} within the cache's age (${maxAge} s) and two minutes`
      )
    }
    console.log(`waiting  not listed here yet: ${missing.sort().join(", ")}`)
    await new Promise((resolve) => setTimeout(resolve, 15_000))
  }
}
if (released) await served(released)

const project = mkdtempSync(path.join(tmpdir(), "kirana-ui-consume-"))
function run(command: string, args: string[]) {
  const done = spawnSync(command, args, { cwd: project, encoding: "utf8" })
  if (done.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed\n${done.stdout}\n${done.stderr}`)
  }
  return done.stdout
}

try {
  writeFileSync(
    path.join(project, "package.json"),
    JSON.stringify(
      {
        name: "consumer",
        private: true,
        type: "module",
        dependencies: {
          ...Object.fromEntries(names.map((each) => [each.name, each.spec])),
          react: catalog.react,
          "react-dom": catalog["react-dom"],
          vue: catalog.vue,
          "solid-js": catalog["solid-js"],
          "@solidjs/web": catalog["@solidjs/web"],
          svelte: catalog.svelte,
          "@angular/common": catalog["@angular/common"],
          "@angular/compiler": catalog["@angular/compiler"],
          "@angular/core": catalog["@angular/core"],
          "@angular/platform-browser": catalog["@angular/platform-browser"],
          "@angular/platform-server": catalog["@angular/platform-server"],
          rxjs: catalog.rxjs,
        },
        devDependencies: {
          "@types/react": catalog["@types/react"],
          "@types/react-dom": catalog["@types/react-dom"],
          typescript: catalog.typescript,
        },
        // A tarball's dependency on another package of the family is the tarball beside it.
        ...(released
          ? {}
          : { overrides: Object.fromEntries(names.map((each) => [each.name, each.spec])) }),
      },
      null,
      2
    )
  )
  if (rehearsed) {
    writeFileSync(
      path.join(project, "bunfig.toml"),
      `[install.scopes]\n"@kirana-ui" = "${registry}"\n`
    )
  }
  // A registry of a rehearsal's own holds a version for one run, and the next run's holds
  // the same version with other files: the machine's cache would hand this project the
  // earlier ones, and the check would pass on packages nobody published. Its cache is its own.
  run("bun", rehearsed ? ["install", "--cache-dir", path.join(project, ".cache")] : ["install"])

  // Every export loads, in Node, by the name a project imports.
  const entries = names.flatMap((each) => {
    const manifest = JSON.parse(
      readFileSync(path.join(project, "node_modules", each.name, "package.json"), "utf8")
    ) as { exports: Record<string, unknown> }
    return Object.keys(manifest.exports)
      .filter((entry) => entry !== "./package.json" && !entry.endsWith(".json"))
      .map((entry) => path.posix.join(each.name, entry))
  })
  // An entry of types alone: each callback's reasons, which every adapter's root re-exports.
  const TYPES_ONLY = ["@kirana-ui/core/reasons"]
  // A `.svelte` file is not a module until Svelte compiles it: Svelte's entries load below.
  const plain = entries.filter((entry) => !entry.startsWith("@kirana-ui/svelte"))
  const svelte = entries.filter((entry) => entry.startsWith("@kirana-ui/svelte"))
  writeFileSync(
    path.join(project, "load.mjs"),
    `
import "@angular/compiler"
import assert from "node:assert/strict"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { createSSRApp, h } from "vue"
import { renderToString as renderVue } from "vue/server-renderer"

for (const entry of ${JSON.stringify(plain)}) {
  const module = await import(entry)
  // Types alone: it loads, with nothing in it to hold.
  if (${JSON.stringify(TYPES_ONLY)}.includes(entry)) continue
  assert.ok(Object.keys(module).length > 0, entry + " exports nothing")
}

const { Collapsible } = await import("@kirana-ui/react/collapsible")
const react = renderToString(
  createElement(
    Collapsible.Root,
    { defaultOpen: true },
    createElement(Collapsible.Trigger, null, "Details"),
    createElement(Collapsible.Panel, null, "Content")
  )
)
assert.match(react, /aria-expanded="true"/)
assert.match(react, /data-open/)

const vue = await import("@kirana-ui/vue/collapsible")
const drawn = await renderVue(
  createSSRApp({
    render: () =>
      h(vue.Collapsible.Root, { defaultOpen: true }, () => [
        h(vue.Collapsible.Trigger, null, () => "Details"),
        h(vue.Collapsible.Panel, null, () => "Content"),
      ]),
  })
)
assert.match(drawn, /aria-expanded="true"/)

// Node takes Solid's server build (the \`node\` condition).
const solid = await import("@kirana-ui/solid/collapsible")
const { createComponent, renderToString: renderSolid } = await import("@solidjs/web")
const written = renderSolid(() =>
  createComponent(solid.Collapsible.Root, {
    defaultOpen: true,
    get children() {
      return [
        createComponent(solid.Collapsible.Trigger, { children: "Details" }),
        createComponent(solid.Collapsible.Panel, { children: "Content" }),
      ]
    },
  })
)
assert.match(written, /aria-expanded="true"/)

// Angular's package is compiled as far as a library may be; \`@angular/compiler\`, imported
// first, finishes it here as a project's build would.
const { Component, provideZonelessChangeDetection } = await import("@angular/core")
const { bootstrapApplication } = await import("@angular/platform-browser")
const { provideServerRendering, renderApplication } = await import("@angular/platform-server")
const kp = await import("@kirana-ui/angular")
const App = Component({
  selector: "app-root",
  imports: [kp.KpCollapsible, kp.KpCollapsibleTrigger, kp.KpCollapsiblePanel],
  template:
    '<div kpCollapsible [defaultOpen]="true"><button kpCollapsibleTrigger>Details</button>' +
    '<div *kpCollapsiblePanel>Content</div></div>',
})(class {})
const page = await renderApplication(
  (context) =>
    bootstrapApplication(
      App,
      { providers: [provideZonelessChangeDetection(), provideServerRendering()] },
      context
    ),
  { document: "<html><body><app-root></app-root></body></html>", url: "/" }
)
assert.match(page, /aria-expanded="true"/)
assert.match(page, /Content/)

// An input bound to \`undefined\` says nothing: the component's own default holds, as when it is
// not bound (a native button, not one drawn as \`role="button"\`).
const Unsaid = Component({
  selector: "app-root",
  imports: [kp.KpButton],
  template: '<button kpButton [nativeButton]="nothing">Save</button>',
})(class { nothing = undefined })
const unsaid = await renderApplication(
  (context) =>
    bootstrapApplication(
      Unsaid,
      { providers: [provideZonelessChangeDetection(), provideServerRendering()] },
      context
    ),
  { document: "<html><body><app-root></app-root></body></html>", url: "/" }
)
assert.match(unsaid, /type="button"/)
assert.doesNotMatch(unsaid, /role="button"/)

// In development a dialog given a drawer's inputs says so, once and by their names; a drawer,
// and a dialog given none, say nothing.
const said = []
const warn = console.warn
console.warn = (...given) => void said.push(given.join(" "))
const Dialogs = Component({
  selector: "app-root",
  imports: [kp.KpDialog],
  template:
    '<div kpDialog swipeDirection="left" [defaultSnapPoint]="1"></div>' +
    '<div kpDrawer swipeDirection="left" [defaultSnapPoint]="1"></div><div kpDialog></div>',
})(class {})
await renderApplication(
  (context) =>
    bootstrapApplication(
      Dialogs,
      { providers: [provideZonelessChangeDetection(), provideServerRendering()] },
      context
    ),
  { document: "<html><body><app-root></app-root></body></html>", url: "/" }
)
console.warn = warn
assert.equal(said.length, 1, "one dialog was given a drawer's inputs: " + said.join(" | "))
assert.match(said[0], /.swipeDirection., .defaultSnapPoint. given to a dialog that is not a drawer/)

const { vocabulary } = await import("@kirana-ui/vocabulary")
assert.ok(vocabulary.components.collapsible, "the vocabulary has the collapsible")
console.log(
  ${JSON.stringify(plain.length)} + " exports load; React, Vue, Solid and Angular render on a server"
)
`
  )
  process.stdout.write(run("node", ["load.mjs"]))

  // Svelte's package holds `.svelte` files and modules with runes: compiled here from the
  // installed package by the project's Svelte, then every entry loaded and one rendered.
  writeFileSync(
    path.join(project, "svelte.mjs"),
    `
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { compile, compileModule } from "svelte/compiler"

Bun.plugin({
  name: "svelte",
  setup(build) {
    build.onLoad({ filter: /\\.svelte$/ }, (args) => ({
      contents: compile(readFileSync(args.path, "utf8"), { generate: "server", filename: args.path })
        .js.code,
      loader: "js",
    }))
    build.onLoad({ filter: /\\.svelte\\.js$/ }, (args) => ({
      contents: compileModule(readFileSync(args.path, "utf8"), {
        generate: "server",
        filename: args.path,
      }).js.code,
      loader: "js",
    }))
  },
})

for (const entry of ${JSON.stringify(svelte)}) {
  const module = await import(entry)
  assert.ok(Object.keys(module).length > 0, entry + " exports nothing")
}
const { Separator } = await import("@kirana-ui/svelte/separator")
const { render } = await import("svelte/server")
const drawn = render(Separator, { props: { orientation: "vertical" } }).body
assert.match(drawn, /role="separator"/)
assert.match(drawn, /aria-orientation="vertical"/)
console.log(${JSON.stringify(svelte.length)} + " Svelte exports compile and load; one renders on a server")
`
  )
  process.stdout.write(run("bun", ["--conditions", "svelte", "svelte.mjs"]))

  // The declarations are the packages' own, checked too (`skipLibCheck` is off), and they refuse
  // a value of the wrong type.
  writeFileSync(
    path.join(project, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "bundler",
        lib: ["ES2023", "DOM", "DOM.Iterable"],
        jsx: "react-jsx",
        strict: true,
        // As a project that has it on: every optional prop takes \`undefined\` given outright.
        exactOptionalPropertyTypes: true,
        noEmit: true,
        skipLibCheck: false,
        types: [],
      },
      include: ["use.tsx", "use-vue.ts", "use-svelte.ts", "use-angular.ts", "use-web.ts"],
    })
  )
  // Solid's JSX has its own types.
  writeFileSync(
    path.join(project, "tsconfig.solid.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "bundler",
        lib: ["ES2023", "DOM", "DOM.Iterable"],
        jsx: "preserve",
        jsxImportSource: "@solidjs/web",
        strict: true,
        exactOptionalPropertyTypes: true,
        noEmit: true,
        skipLibCheck: false,
        types: [],
      },
      include: ["use-solid.tsx"],
    })
  )
  writeFileSync(
    path.join(project, "optional.ts"),
    readFileSync(path.join(root, "tests/types/optional.ts"), "utf8")
  )
  writeFileSync(
    path.join(project, "use-solid.tsx"),
    `
import { Slider, useDirection } from "@kirana-ui/solid"
import type * as solid from "@kirana-ui/solid"
import type { PartComponentProps, PartTag } from "@kirana-ui/solid"
import { Dialog } from "@kirana-ui/solid/dialog"
import type { Drawn, Named, OptionIsOn, PartRefusals } from "./optional"
import type { TriggerProps } from "@kirana-ui/solid/dialog"

export const direction: "ltr" | "rtl" = useDirection()()
// A part's props by name: its element's, with a handler that can keep the part's own out.
export const trigger: TriggerProps = { onClick: (event) => event.preventKiranaHandler() }
// @ts-expect-error a class is text, a list or an object of conditions, never a function
export const mistyped: TriggerProps = { class: () => "wide" }
export const page = () => (
  <Dialog.Root>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Slider.Root defaultValue={40} min={0} />
    {/* @ts-expect-error a value is a number, or several */}
    <Slider.Root defaultValue="forty" />
  </Dialog.Root>
)

// Every optional prop of every part takes \`undefined\` given outright; an element's own
// attributes are Solid's to type.
type SolidOwn<Tag extends PartTag = Drawn> = Tag extends PartTag
  ? Omit<PartComponentProps<Tag>, "render" | "as">
  : never
export const on: OptionIsOn = true
export const none: Named<PartRefusals<typeof solid, SolidOwn>> = {}
`
  )
  writeFileSync(
    path.join(project, "use-svelte.ts"),
    `
import { Collapsible, useDirection } from "@kirana-ui/svelte"
import type * as all from "@kirana-ui/svelte"
import type { SelectOpenChangeReason } from "@kirana-ui/svelte"
import type { TriggerProps } from "@kirana-ui/svelte/dialog"
import { Select } from "@kirana-ui/svelte/select"
import { Slider } from "@kirana-ui/svelte/slider"
import type { Component, ComponentProps } from "svelte"
import type { SvelteHTMLElements } from "svelte/elements"
import type { Drawn, Named, OptionIsOn, Refusals } from "./optional"

export const direction: "ltr" | "rtl" = useDirection().current
export const root: typeof Collapsible.Root = Collapsible.Root
export const props: ComponentProps<typeof Slider.Root> = { defaultValue: 40 }
// A part's props by name: its element's, with a handler that can keep the part's own out.
export const trigger: TriggerProps = { onclick: (event) => event.preventKiranaHandler() }
// @ts-expect-error a class is text, a list or an object of conditions, never a number
export const mistyped: TriggerProps = { class: 42 }
// @ts-expect-error a value is a number, or several
export const wrong: ComponentProps<typeof Slider.Root> = { defaultValue: "forty" }
// A callback's details name the reasons it is told.
export const select: ComponentProps<typeof Select.Root> = {
  onOpenChange: (_open, details) => {
    const reason: SelectOpenChangeReason = details.reason
    void reason
  },
}

// Every optional prop of every part takes \`undefined\` given outright; an element's own
// attributes are Svelte's to type. A part whose element is the caller's choice is read for
// each choice, and the components a few letters at a time: either whole is more than the
// checker holds.
type Own = SvelteHTMLElements[Drawn]
type Chosen = "Input" | "Field.Control"
type PropsOf<Part> = Part extends Component<infer Props> ? Props : never
type Inside<Name extends string, Names = Chosen> = Names extends \`\${Name}.\${infer Part}\`
  ? Part
  : never
type Read<Module, Name extends string = never> = Exclude<
  keyof Module & string,
  [Name] extends [never] ? Chosen : Inside<Name>
>
type Refused<Module> = {
  [Name in Read<Module>]: Module[Name] extends Component<never>
    ? \`\${Name}.\${Refusals<PropsOf<Module[Name]>, Own> & string}\`
    : Module[Name] extends object
      ? {
          [Part in Read<Module[Name], Name>]: \`\${Name}.\${Part}.\${Refusals<
            PropsOf<Module[Name][Part]>,
            Own
          > &
            string}\`
        }[Read<Module[Name], Name>]
      : never
}[Read<Module>]
type From<Letters extends string> = Pick<typeof all, Extract<keyof typeof all, \`\${Letters}\${string}\`>>
type Inputs = typeof all.Input<"input"> | typeof all.Input<"textarea">
type Controls =
  | typeof all.Field.Control<"input">
  | typeof all.Field.Control<"textarea">
  | typeof all.Field.Control<"select">
export const on: OptionIsOn = true
export const none: [
  Named<Refused<From<"A" | "B" | "C">>>,
  Named<Refused<From<"D" | "E" | "F" | "G" | "H">>>,
  Named<Refused<From<"I" | "J" | "K" | "L" | "M" | "N" | "O">>>,
  Named<Refused<From<"P" | "Q" | "R" | "S">>>,
  Named<Refused<From<"T" | "U" | "V" | "W" | "X" | "Y" | "Z">>>,
  Named<
    | \`Input.\${Refusals<ComponentProps<Inputs>, Own> & string}\`
    | \`Field.Control.\${Refusals<ComponentProps<Controls>, Own> & string}\`
  >,
] = [{}, {}, {}, {}, {}, {}]
`
  )
  writeFileSync(
    path.join(project, "use-angular.ts"),
    `
import { KpSlider, injectDirection } from "@kirana-ui/angular"
import type * as all from "@kirana-ui/angular"
import type { HostInputs } from "@kirana-ui/angular"
import type { InputSignalWithTransform, Signal } from "@angular/core"
import type { Named, OptionIsOn, Refusals, Refusing } from "./optional"

export const direction: () => Signal<"ltr" | "rtl"> = injectDirection
export const minimum = (slider: KpSlider): number | undefined => slider.min()
// A directive's value is the caller's: a slider given a number holds a number.
export const level = (slider: KpSlider<number>): number | undefined => slider.value()
// @ts-expect-error a range's list is not a number
export const range = (slider: KpSlider<number[]>): number | undefined => slider.value()
// @ts-expect-error a slider has no such input
export const nothing = (slider: KpSlider) => slider.nonsense

// Every option object an input takes, and every input a host gives, takes \`undefined\` given
// outright.
type Written<Input> =
  Input extends InputSignalWithTransform<infer _Read, infer Write> ? Write : never
type Refused<Module> = {
  [Name in keyof Module & string]: Module[Name] extends abstract new (
    ...given: never[]
  ) => infer Directive
    ?
        | {
            [Input in keyof Directive & string]: \`\${Name}.\${Input}.\${Refusals<
              Exclude<Written<Directive[Input]>, undefined>
            > &
              string}\`
          }[keyof Directive & string]
        | \`\${Name}: hostInputs.\${Refusing<HostInputs<Directive>> & string}\`
    : never
}[keyof Module & string]
export const on: OptionIsOn = true
export const none: Named<Refused<typeof all>> = {}
`
  )
  writeFileSync(
    path.join(project, "use.tsx"),
    `
import { signal } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/react"
import { createDialog } from "@kirana-ui/core/dialog"
import { Dialog } from "@kirana-ui/react/dialog"
import type { TriggerProps } from "@kirana-ui/react/dialog"
import { Slider, isDismissal, useDirection } from "@kirana-ui/react"
import type { DialogOpenChangeReason } from "@kirana-ui/react"
import type * as react from "@kirana-ui/react"
import { Dialog as states } from "@kirana-ui/vocabulary/keys"
import type { Named, OptionIsOn, PartRefusals } from "./optional"

const dialog = createDialog(signal({ id: "d" }))
export const open: boolean = dialog.open.get()
export const selector: string = states.Popup.open
export const direction: "ltr" | "rtl" = useDirection()
// A part's props by name: its element's, with a handler that can keep the part's own out.
export const trigger: TriggerProps = { onClick: (event) => event.preventKiranaHandler() }
// @ts-expect-error a class is text
export const mistyped: TriggerProps = { className: 42 }

export const page = (
  <Dialog.Root onOpenChange={(next: boolean, details: ChangeDetails) => details.cancel()}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Slider.Root defaultValue={40} min={0} />
    {/* @ts-expect-error a value is a number, or several */}
    <Slider.Root defaultValue="forty" />
  </Dialog.Root>
)
// A callback's details name the reasons it is told.
export const told = (
  <Dialog.Root
    onOpenChange={(next, details) => {
      const reason: DialogOpenChangeReason = details.reason
      if (!next && isDismissal(reason)) details.cancel()
      // @ts-expect-error a dialog is never told a swipe
      if (details.reason === "swipe") details.cancel()
    }}
  />
)

// Every optional prop of every part takes \`undefined\` given outright.
export const on: OptionIsOn = true
export const none: Named<PartRefusals<typeof react>> = {}
`
  )
  writeFileSync(
    path.join(project, "use-vue.ts"),
    `
import { Collapsible, Tabs, useDirection } from "@kirana-ui/vue"
import type * as vue from "@kirana-ui/vue"
import type { PanelProps } from "@kirana-ui/vue/collapsible"
import type { ElementAttributes } from "@kirana-ui/vue/runtime"
import { h } from "vue"
import type { PublicProps } from "vue"
import type { Named, OptionIsOn, PartRefusals } from "./optional"

export const direction: "ltr" | "rtl" = useDirection().value
export const tabs = h(Tabs.Root, { defaultValue: "one" })
// A part's props by name, and its element's attributes with them.
export const panel: PanelProps = { keepMounted: true }
export const trigger = new Collapsible.Trigger({
  type: "submit",
  onClick: (event) => event.preventKiranaHandler(),
})
// @ts-expect-error a \`<button>\` has no \`href\`
export const mistyped = new Collapsible.Trigger({ href: "/more" })

// Every optional prop of every part takes \`undefined\` given outright; an element's own
// attributes and a vnode's props are Vue's to type.
export const on: OptionIsOn = true
export const none: Named<PartRefusals<typeof vue, ElementAttributes<string> | PublicProps>> = {}
`
  )
  writeFileSync(
    path.join(project, "use-web.ts"),
    `
import type {} from "@kirana-ui/web"
import type { Named, OptionIsOn, Refusals } from "./optional"

// Every prop of every custom element, beside an element's own, takes \`undefined\` given
// outright.
type Elements = HTMLElementTagNameMap
export const on: OptionIsOn = true
export const none: Named<
  {
    [Tag in keyof Elements & \`kui-\${string}\`]: \`\${Tag}.\${Refusals<
      Omit<Elements[Tag], keyof HTMLElement>
    > &
      string}\`
  }[keyof Elements & \`kui-\${string}\`]
> = {}
`
  )
  run(path.join(project, "node_modules/.bin/tsc"), ["-p", "."])
  run(path.join(project, "node_modules/.bin/tsc"), ["-p", "tsconfig.solid.json"])
  console.log("the declarations type-check in a project, their own files included")

  // The skill is in every adapter, with the adapter's own name in its paths.
  for (const adapter of ADAPTERS) {
    const folder = path.join(
      project,
      "node_modules/@kirana-ui",
      adapter,
      "skills/kirana-ui-primitives"
    )
    const skill = readFileSync(path.join(folder, "SKILL.md"), "utf8")
    for (const entry of ["llms.txt", "agent", "testing"]) {
      if (!skill.includes(`@kirana-ui/${adapter}/${entry}`))
        throw new Error(`@kirana-ui/${adapter}'s skill does not name its own ${entry}`)
    }
    if (skill.includes("<framework>"))
      throw new Error(`@kirana-ui/${adapter}'s skill names <framework>, not ${adapter}`)
    // Every reference the skill sends a reader to came with it, written for the adapter too.
    for (const [, reference] of skill.matchAll(/`(references\/[\w./-]+\.md)`/g)) {
      const file = path.join(folder, reference!)
      if (!existsSync(file))
        throw new Error(`@kirana-ui/${adapter}'s skill names ${reference}, which is not there`)
      if (readFileSync(file, "utf8").includes("<framework>"))
        throw new Error(`@kirana-ui/${adapter}'s ${reference} names <framework>, not ${adapter}`)
    }
  }
  console.log(`the skill is in each of the ${ADAPTERS.length} adapters, naming its own entries`)

  // What a model reads of each package came with it: the core's says how a component is driven
  // with no adapter, which its README and every adapter's file send a reader to.
  for (const name of ["core", ...ADAPTERS]) {
    if (name === "core" && noCoreFile) continue
    const file = path.join(project, "node_modules/@kirana-ui", name, "llms.txt")
    if (!existsSync(file)) throw new Error(`@kirana-ui/${name} has no llms.txt`)
    const text = readFileSync(file, "utf8")
    if (!text.startsWith(`# @kirana-ui/${name}\n`))
      throw new Error(`@kirana-ui/${name}'s llms.txt is not its own`)
    if (name === "core" && !text.includes("\n## On a framework without an adapter\n"))
      throw new Error("@kirana-ui/core's llms.txt does not say how to do without an adapter")
  }
  console.log(`llms.txt is in the ${noCoreFile ? "" : "core and the "}${ADAPTERS.length} adapters`)

  // The changelog is in every package, as the repository has it: a project upgrading reads it
  // there. Releases before it was shipped are passed over (a release published again by hand).
  if (!(released && SHIPPED_NO_CHANGELOG.includes(released))) {
    for (const { name } of names) {
      const file = path.join(project, "node_modules", name, "CHANGELOG.md")
      if (!existsSync(file)) throw new Error(`${name} has no CHANGELOG.md`)
      if (!readFileSync(file, "utf8").startsWith("# Changelog"))
        throw new Error(`${name}'s CHANGELOG.md is not the repository's changelog`)
    }
    console.log(`the changelog is in each of the ${names.length} packages`)
  }
} finally {
  rmSync(project, { recursive: true, force: true })
}

// One package is enough: the adapters alone, installed the strict way (each package sees only
// what it depends on, as pnpm and Bun's isolated linker lay a project out), load the agent
// bridge and the testing kit from their own entries. The core is not the project's to import.
const alone = mkdtempSync(path.join(tmpdir(), "kirana-ui-alone-"))
try {
  const adapters = names.filter((each) => ADAPTERS.includes(each.name.replace("@kirana-ui/", "")))
  writeFileSync(
    path.join(alone, "package.json"),
    JSON.stringify(
      {
        name: "alone",
        private: true,
        type: "module",
        dependencies: Object.fromEntries(adapters.map((each) => [each.name, each.spec])),
        devDependencies: { typescript: catalog.typescript },
        ...(released
          ? {}
          : { overrides: Object.fromEntries(names.map((each) => [each.name, each.spec])) }),
      },
      null,
      2
    )
  )
  if (rehearsed) {
    writeFileSync(
      path.join(alone, "bunfig.toml"),
      `[install.scopes]\n"@kirana-ui" = "${registry}"\n`
    )
  }
  const install = spawnSync(
    "bun",
    [
      "install",
      "--linker",
      "isolated",
      ...(rehearsed ? ["--cache-dir", path.join(alone, ".cache")] : []),
    ],
    { cwd: alone, encoding: "utf8" }
  )
  if (install.status !== 0)
    throw new Error(`bun install --linker isolated failed\n${install.stderr}`)
  if (existsSync(path.join(alone, "node_modules/@kirana-ui/core")))
    throw new Error("the isolated project can import @kirana-ui/core: the check proves nothing")
  writeFileSync(
    path.join(alone, "load.mjs"),
    `
import assert from "node:assert/strict"
for (const adapter of ${JSON.stringify(ADAPTERS)}) {
  const agent = await import("@kirana-ui/" + adapter + "/agent")
  assert.equal(typeof agent.createAgent, "function", adapter + "/agent has no createAgent")
  const testing = await import("@kirana-ui/" + adapter + "/testing")
  assert.equal(typeof testing.faults, "function", adapter + "/testing has no faults")
  assert.equal(typeof testing.known, "function", adapter + "/testing has no known")
}
await assert.rejects(import("@kirana-ui/core"), "the core is not the project's to import")
console.log(${JSON.stringify(ADAPTERS.length)} + " adapters alone, installed isolated, load their own agent and testing entries")
`
  )
  const loaded = spawnSync("node", ["load.mjs"], { cwd: alone, encoding: "utf8" })
  if (loaded.status !== 0)
    throw new Error(`the adapters alone do not load\n${loaded.stdout}\n${loaded.stderr}`)
  process.stdout.write(loaded.stdout)

  // And the types a prop names are each adapter's own to give: `ChangeDetails`, `Side` and
  // `IsoDate` are the core's, re-exported by the adapter's root as types. A wrong value is
  // refused, which a type that did not resolve (and so was anything) would not do.
  writeFileSync(
    path.join(alone, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "bundler",
        lib: ["ES2023", "DOM", "DOM.Iterable"],
        strict: true,
        exactOptionalPropertyTypes: true,
        noEmit: true,
        // The frameworks are not this project's: only the adapters' own types are asked for.
        skipLibCheck: true,
        types: [],
      },
      include: ["types.ts"],
    })
  )
  writeFileSync(
    path.join(alone, "types.ts"),
    ADAPTERS.map(
      (adapter, at) => `
import type { ChangeDetails as Details${at}, IsoDate as Day${at}, Side as Side${at} } from "@kirana-ui/${adapter}"
export const side${at}: Side${at} = "inline-end"
// @ts-expect-error a side is one of six
export const noSide${at}: Side${at} = "middle"
export const day${at}: Day${at} = "2026-03-01"
// @ts-expect-error a day is text
export const noDay${at}: Day${at} = 20260301
export const refuse${at} = (details: Details${at}): string => {
  details.cancel()
  return details.reason
}
// @ts-expect-error the details have no such field
export const none${at} = (details: Details${at}) => details.nothing
`
    ).join("")
  )
  const typed = spawnSync(path.join(alone, "node_modules/.bin/tsc"), ["-p", "."], {
    cwd: alone,
    encoding: "utf8",
  })
  if (typed.status !== 0)
    throw new Error(
      `the adapters alone do not give the core's types\n${typed.stdout}\n${typed.stderr}`
    )
  console.log(
    `${ADAPTERS.length} adapters alone give the types their props name (ChangeDetails, Side, IsoDate)`
  )
} finally {
  rmSync(alone, { recursive: true, force: true })
}
