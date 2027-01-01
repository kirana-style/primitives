/**
 * Packs the packages the way they would be published, without publishing them.
 *
 *   bun scripts/pack.ts                     # into dist-packages/
 *   bun scripts/pack.ts --version <version> # as another version, for a rehearsal
 *
 * The workspace keeps reading TypeScript source. Each package is compiled in a staging copy, file
 * for file (no bundle: an entry per component stays a file per component, and an import of
 * another package stays an import), with its declarations beside the code; its manifest is
 * rewritten to name the compiled files and real versions; then `npm pack` makes the tarball.
 * Every export is then checked: its code and its declarations are in the tarball's files.
 *
 * The core, the vocabulary, React and Vue are plain TypeScript. The other three are built the
 * way their frameworks' libraries are:
 *   - Solid ships its JSX with the types taken off, for a project's own Solid compiler (the
 *     `solid` condition), beside two compiled copies: one for the browser and one for a server.
 *   - Svelte ships its components as `.svelte` files (`svelte-package`), which a project's own
 *     Svelte compiles.
 *   - Angular is built by Angular's packager in partial-compilation mode: one flat module.
 */
import { spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const out = path.join(root, "dist-packages")
const PLAIN = ["core", "vocabulary", "react", "vue", "web"]
const INSTALL_SCRIPTS = ["preinstall", "install", "postinstall", "prepare"]
const ADAPTERS = ["react", "vue", "svelte", "solid", "angular", "web"]

/**
 * The skill as an adapter ships it: `<framework>` is the adapter, in every path and import.
 * A line that is about the six packages together (it names `<framework>` with no path) is kept.
 * Every path it then names in the adapter is one of the adapter's entries (or its `llms.txt`):
 * a path true of five adapters is written for each, not as `<framework>`.
 */
function skillFor(adapter: string, text: string, exports: Exports): string {
  const written = text.replaceAll("@kirana-ui/<framework>", `@kirana-ui/${adapter}`)
  for (const [, entry] of written.matchAll(
    new RegExp(`@kirana-ui/${adapter}/([\\w./-]*[\\w])`, "g")
  )) {
    if (entry !== "llms.txt" && !(`./${entry}` in exports))
      throw new Error(`the skill names @kirana-ui/${adapter}/${entry}, which is not an entry`)
  }
  return written
}

interface Manifest {
  name: string
  version: string
  private?: boolean
  exports: Record<string, string | Record<string, string>>
  dependencies?: Record<string, string> | undefined
  peerDependencies?: Record<string, string> | undefined
  devDependencies?: Record<string, string>
  scripts?: Record<string, string>
  [key: string]: unknown
}

// `--version 0.1.0-rehearsal.1`: every package as that version, whatever the manifests say. For
// a rehearsal against a registry of one's own; a release's version is in the manifests.
const override = process.argv.includes("--version")
  ? process.argv[process.argv.indexOf("--version") + 1]
  : undefined
const read = (file: string) => {
  const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest
  return override && manifest.name?.startsWith("@kirana-ui/")
    ? { ...manifest, version: override }
    : manifest
}
const workspace = read(path.join(root, "package.json")) as unknown as {
  workspaces: { catalog: Record<string, string> }
}

function files(directory: string): string[] {
  if (!existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)))
}

/** `workspace:*` is the version this package is released with; `catalog:` the catalog's range. */
function resolved(dependencies: Record<string, string> | undefined, version: string) {
  if (!dependencies) return undefined
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, range]) => {
      if (range.startsWith("workspace:")) return [name, version]
      if (range === "catalog:") {
        const from = workspace.workspaces.catalog[name]
        if (!from) throw new Error(`${name} is not in the catalog`)
        return [name, from]
      }
      return [name, range]
    })
  )
}

const compiled = (source: string) => source.replace(/\.tsx?$/, ".js")
const declared = (source: string) => source.replace(/\.tsx?$/, ".d.ts")

type Exports = Manifest["exports"]

function staged(name: string) {
  const source = path.join(root, "packages", name)
  const stage = path.join(out, "stage", name)
  rmSync(stage, { recursive: true, force: true })
  mkdirSync(stage, { recursive: true })
  const manifest = read(path.join(source, "package.json"))
  const scripts = INSTALL_SCRIPTS.filter((each) => manifest.scripts?.[each])
  if (scripts.length) throw new Error(`${manifest.name} has ${scripts.join(", ")}: no package may`)
  return { source, stage, manifest }
}

const sources = (source: string) =>
  files(path.join(source, "src")).filter(
    (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.endsWith(".d.ts")
  )

function run(command: string, args: string[], cwd: string) {
  const done = spawnSync(command, args, { cwd, encoding: "utf8" })
  if (done.status !== 0)
    throw new Error(`${command} ${args.join(" ")} failed\n${done.stdout}\n${done.stderr}`)
  return done.stdout
}

/** Writes the manifest a registry gets, checks every export is in the package, and packs it. */
function finish(
  name: string,
  stage: string,
  manifest: Manifest,
  exports: Exports,
  shipped: string[],
  extra: Partial<Manifest> = {}
): string {
  // Its page on npm: a package with no README has an empty one.
  if (!existsSync(path.join(root, "packages", name, "README.md")))
    throw new Error(`packages/${name} has no README.md, which is its page on npm`)
  for (const file of ["README.md", "REFERENCE.md", "llms.txt"]) {
    const from = path.join(root, "packages", name, file)
    if (existsSync(from)) cpSync(from, path.join(stage, file))
  }
  // What a model reads of the core and of every adapter; the vocabulary's is `REFERENCE.md`.
  if (name !== "vocabulary" && !existsSync(path.join(stage, "llms.txt")))
    throw new Error(`packages/${name} has no llms.txt: \`bun scripts/llms.ts\` writes it`)
  // What an agent is given to work with the package: the skill. It is written once, in the
  // core, for `<framework>`; an adapter ships it too, with its own name in the paths, so the
  // one package a project installs has it and names only its own entries.
  const skills = path.join(root, "packages/core/skills")
  if (name === "core") cpSync(skills, path.join(stage, "skills"), { recursive: true })
  else if (ADAPTERS.includes(name)) {
    for (const file of files(skills)) {
      const text = readFileSync(path.join(skills, file), "utf8")
      // The skill names the package it is in; a reference beside it may have no need to.
      if (path.basename(file) === "SKILL.md" && !text.includes("<framework>"))
        throw new Error(`${file} names no <framework>`)
      const to = path.join(stage, "skills", file)
      mkdirSync(path.dirname(to), { recursive: true })
      writeFileSync(to, skillFor(name, text, manifest.exports))
    }
  }
  cpSync(path.join(root, "LICENSE"), path.join(stage, "LICENSE"))
  // The repository's changelog, the same in every package: they share one version, and what
  // a project upgrading reads is in what it installed (each `llms.txt` names it at its top).
  cpSync(path.join(root, "CHANGELOG.md"), path.join(stage, "CHANGELOG.md"))
  const { private: _private, devDependencies: _dev, scripts: _scripts, ...kept } = manifest
  const published: Manifest = {
    ...kept,
    homepage: "https://ui.kirana.style",
    repository: {
      type: "git",
      url: "git+https://github.com/kirana-style/primitives.git",
      directory: `packages/${name}`,
    },
    bugs: { url: "https://github.com/kirana-style/primitives/issues" },
    publishConfig: { access: "public" },
    files: [
      ...shipped,
      "README.md",
      "REFERENCE.md",
      "llms.txt",
      "skills",
      "LICENSE",
      "CHANGELOG.md",
    ],
    ...extra,
    exports: { ...exports, "./package.json": "./package.json" },
    dependencies: resolved(manifest.dependencies, manifest.version),
    peerDependencies: manifest.peerDependencies,
  }
  writeFileSync(path.join(stage, "package.json"), `${JSON.stringify(published, null, 2)}\n`)

  // Every export names files that are there, and no TypeScript source is shipped as code.
  const named = (target: string | Record<string, unknown>): string[] =>
    typeof target === "string"
      ? [target]
      : Object.values(target).flatMap((each) => named(each as string | Record<string, unknown>))
  for (const [entry, target] of Object.entries(exports)) {
    for (const file of named(target)) {
      if (!existsSync(path.join(stage, file)))
        throw new Error(`${manifest.name} ${entry}: ${file} is not in the package`)
    }
  }
  const left = shipped
    .flatMap((directory) =>
      files(path.join(stage, directory)).map((file) => `${directory}/${file}`)
    )
    .filter((file) => /\.tsx?$/.test(file) && !/\.d(\.svelte)?\.ts$/.test(file))
  if (left.length) throw new Error(`${manifest.name} ships source: ${left.join(", ")}`)

  const [{ filename, size, entryCount }] = JSON.parse(
    run("npm", ["pack", "--pack-destination", out, "--json"], stage)
  ) as [{ filename: string; size: number; entryCount: number }]
  console.log(
    `packed  ${manifest.name}  ${Object.keys(exports).length} exports, ${entryCount} files, ${(size / 1024).toFixed(1)} KB  ${filename}`
  )
  return filename
}

/** Plain TypeScript: compiled file for file, declarations and source maps beside the code. */
async function plain(name: string): Promise<string> {
  const { source, stage, manifest } = staged(name)
  const { build } = await import("vite-plus/pack")
  await build({
    config: false,
    cwd: source,
    entry: sources(source).map((file) => path.join("src", file)),
    unbundle: true,
    root: source,
    outDir: stage,
    clean: false,
    format: "esm",
    fixedExtension: false,
    platform: "neutral",
    target: "es2022",
    deps: { neverBundle: true },
    tsconfig: path.join(root, "tsconfig.pack.json"),
    dts: { tsconfig: path.join(root, "tsconfig.pack.json") },
    sourcemap: true,
    report: false,
    logLevel: "warn",
  })
  for (const file of files(path.join(source, "src")).filter((each) => each.endsWith(".json")))
    cpSync(path.join(source, "src", file), path.join(stage, "src", file))
  const exports: Exports = {}
  for (const [entry, target] of Object.entries(manifest.exports)) {
    if (typeof target !== "string") throw new Error(`${manifest.name} ${entry}: not a file`)
    exports[entry] = target.endsWith(".json")
      ? target
      : { types: declared(target), default: compiled(target) }
  }
  return finish(name, stage, manifest, exports, ["src"])
}

/**
 * Solid compiles JSX itself, differently for a browser and for a server, so a Solid library ships
 * three things: `src/`, the JSX with the types taken off, which a project's Solid plugin compiles
 * with its own settings (the `solid` condition); `dom/` and `server/`, compiled here, for a
 * project that has no such step; and `types/`.
 */
async function solid(): Promise<string> {
  const { source, stage, manifest } = staged("solid")
  const need = createRequire(path.join(source, "package.json"))
  const typescript = need("typescript") as {
    transpileModule(
      text: string,
      options: { compilerOptions: Record<string, unknown>; fileName: string }
    ): { outputText: string }
  }
  const compiler = need("@solidjs/compiler") as {
    transform(code: string, options: object): { code: string }
  }
  const write = (file: string, text: string) => {
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  for (const file of sources(source)) {
    const jsx = file.endsWith(".tsx")
    // The types off, the JSX left, and `./x.tsx` named `./x.jsx` (TypeScript's enums by number:
    // JSX preserved, ES2022, ES modules).
    const code = typescript.transpileModule(readFileSync(path.join(source, "src", file), "utf8"), {
      fileName: file,
      compilerOptions: {
        jsx: 1,
        target: 9,
        module: 99,
        verbatimModuleSyntax: true,
        rewriteRelativeImportExtensions: true,
      },
    }).outputText
    const emitted = file.replace(/\.tsx$/, ".jsx").replace(/\.ts$/, ".js")
    write(path.join(stage, "src", emitted), code)
    for (const [directory, generate] of [
      ["dom", "dom"],
      ["server", "ssr"],
    ] as const) {
      const built = jsx
        ? compiler.transform(code, { filename: emitted, generate, hydratable: true }).code
        : code
      write(
        path.join(stage, directory, emitted.replace(/\.jsx$/, ".js")),
        // A compiled file imports compiled files.
        built.replace(/(from\s*["'])(\.{1,2}\/[^"']+)\.jsx(["'])/g, "$1$2.js$3")
      )
    }
  }
  run(
    path.join(source, "node_modules/.bin/tsc"),
    ["-p", "tsconfig.pack.json", "--outDir", path.join(stage, "types")],
    source
  )
  const exports: Exports = {}
  for (const [entry, target] of Object.entries(manifest.exports)) {
    if (typeof target !== "string") throw new Error(`${manifest.name} ${entry}: not a file`)
    const file = target.replace(/^\.\/src\//, "")
    const built = compiled(file)
    exports[entry] = {
      types: `./types/${declared(file)}`,
      solid: `./src/${file.replace(/\.tsx$/, ".jsx").replace(/\.ts$/, ".js")}`,
      // Where there is no browser: Node, Deno, a worker.
      node: `./server/${built}`,
      deno: `./server/${built}`,
      worker: `./server/${built}`,
      default: `./dom/${built}`,
    }
  }
  return finish("solid", stage, manifest, exports, ["src", "dom", "server", "types"])
}

/**
 * Svelte's own packager: `.svelte` files go as they are and `.ts` files are compiled, both into
 * `src/`; the declarations go into `types/`, a component's as `<Name>.d.svelte.ts`. Imports of a
 * `.ts` file are rewritten to the `.js` it becomes.
 */
function svelte(): string {
  const { source, stage, manifest } = staged("svelte")
  // TypeScript reads the module format of a declaration from the manifest nearest to where it is
  // written, and refuses one that is not its source's: the stage says it holds modules first.
  writeFileSync(path.join(stage, "package.json"), `${JSON.stringify({ type: "module" })}\n`)
  run(
    path.join(source, "node_modules/.bin/svelte-package"),
    ["--input", "src", "--output", stage, "--preserve-output", "--tsconfig", "tsconfig.json"],
    source
  )
  for (const directory of ["src", "types"]) {
    for (const file of files(path.join(stage, directory)))
      if (/\.test\.(js|d\.ts)$/.test(file)) rmSync(path.join(stage, directory, file))
  }
  const exports: Exports = {}
  for (const [entry, target] of Object.entries(manifest.exports)) {
    const file = typeof target === "string" ? target : target.default!
    exports[entry] = {
      types: declared(file).replace("./src/", "./types/"),
      svelte: compiled(file),
      default: compiled(file),
    }
  }
  return finish("svelte", stage, manifest, exports, ["src", "types"], { svelte: "./src/index.js" })
}

/**
 * Angular's packager, in partial-compilation mode: the directives are compiled as far as a
 * library may be and finished by the project's own Angular. It writes one flat module with its
 * declarations and the manifest's `exports` for them; the core is read from its packed
 * declarations (`tsconfig.pack.json`'s paths), so it is packed first.
 */
function angular(): string {
  const { source, stage, manifest } = staged("angular")
  const build = path.join(out, "stage", "angular-build")
  rmSync(build, { recursive: true, force: true })
  writeFileSync(
    path.join(source, "ng-package.json"),
    `${JSON.stringify(
      {
        dest: path.relative(source, build),
        lib: { entryFile: "src/index.ts" },
        // The core is a dependency, at the same version: an adapter is only right for its core.
        allowedNonPeerDependencies: ["@kirana-ui/core", "tslib"],
      },
      null,
      2
    )}\n`
  )
  // The agent bridge and the testing kit are secondary entry points, as Angular's own
  // libraries have them (`@angular/core/testing`): a folder each, which the packager finds by
  // its `ng-package.json` and writes into the manifest's `exports`.
  const secondary = ["agent", "testing"].map((each) => path.join(source, each, "ng-package.json"))
  for (const file of secondary)
    writeFileSync(file, `${JSON.stringify({ lib: { entryFile: "index.ts" } }, null, 2)}\n`)
  try {
    run(
      path.join(source, "node_modules/.bin/ng-packagr"),
      ["-p", "ng-package.json", "-c", "tsconfig.pack.json"],
      source
    )
  } finally {
    rmSync(path.join(source, "ng-package.json"))
    for (const file of secondary) rmSync(file)
  }
  const written = read(path.join(build, "package.json"))
  for (const directory of ["fesm2022", "types"])
    cpSync(path.join(build, directory), path.join(stage, directory), { recursive: true })
  rmSync(build, { recursive: true, force: true })
  const { "./package.json": _own, ...exports } = written.exports
  for (const entry of ["./agent", "./testing"]) {
    if (!exports[entry])
      throw new Error(`@kirana-ui/angular has no ${entry}: the packager wrote none`)
  }
  return finish("angular", stage, manifest, exports, ["fesm2022", "types"], {
    module: written.module,
    typings: written.typings,
  })
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const name of PLAIN) await plain(name)
await solid()
svelte()
angular()
