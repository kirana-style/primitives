import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { defineConfig } from "vite-plus"
import type { Plugin } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The engines `vp run browser` runs in. CI adds WebKit (`BROWSERS=chromium,firefox,webkit`),
// which needs system libraries a development machine may not have.
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

// Headless Chromium can stop drawing frames, and an animation then never ends: without the GPU
// it keeps its clock. Made for each project, which names its instances on the objects.
const instances = () =>
  BROWSERS.map((browser) =>
    browser === "chromium"
      ? {
          browser,
          provider: playwright({
            launchOptions: { args: ["--disable-gpu", "--disable-software-rasterizer"] },
          }),
        }
      : { browser }
  )

const FIXTURES = ["react", "vue", "svelte", "solid", "angular", "web"]

/**
 * `@kirana-ui/solid` for the Solid project's tests: every export as it is, but each part given
 * its props through a signal (`packages/solid/test/reactive-props.ts`).
 */
function reactiveSolid(): Plugin {
  const id = "\0reactive-solid"
  const index = fileURLToPath(new URL("packages/solid/src/index.ts", import.meta.url))
  const wrap = fileURLToPath(new URL("packages/solid/test/reactive-props.ts", import.meta.url))
  return {
    name: "reactive-solid",
    enforce: "pre",
    resolveId: (source) => (source === "@kirana-ui/solid" ? id : null),
    load(loaded) {
      if (loaded !== id) return null
      const names = [...readFileSync(index, "utf8").matchAll(/^export \{([^}]+)\} from/gm)]
        .flatMap((match) => match[1]!.split(","))
        .map((name) => name.trim())
        .filter((name) => /^[A-Z]/.test(name))
      return [
        `import * as solid from ${JSON.stringify(index)}`,
        `import { reactive } from ${JSON.stringify(wrap)}`,
        `export * from ${JSON.stringify(index)}`,
        ...names.map((name) => `export const ${name} = reactive(solid.${name}, "${name}")`),
      ].join("\n")
    },
  }
}

/**
 * The workspace's sources, named rather than traced: tracing a task's file access can miss reads
 * of workspace packages and makes starting a native binary fail (the Kirana repository found both).
 */
const SOURCES = [
  "**/*.{ts,tsx,js,mjs,json,svelte,vue,css,html,md,yml,yaml}",
  "!**/node_modules/**",
  "!**/dist/**",
  "!**/dist-server/**",
  "!dist-packages/**",
  "!tests/conformance/out/**",
  "!bench/out/**",
  "!.agents/**",
  "!.claude/**",
  "bun.lock",
]

/**
 * The sources under some folders only, for a task that reads nothing else: a change outside
 * them (the docs, another task's tests, a workflow) leaves the task's cached result standing.
 * What every task depends on is always in: the lockfile and the root's own configuration.
 */
const sourcesIn = (...folders: string[]) => [
  ...folders.map((each) => `${each}/**/*.{ts,tsx,js,mjs,json,svelte,vue,css,html}`),
  ...SOURCES.filter((each) => each.startsWith("!")),
  "bun.lock",
  "package.json",
  "tsconfig.json",
  "vite.config.ts",
]

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["packages/*/src/**/*.test.{ts,tsx}"],
        },
      },
      // The core's services with no framework, where they run: focus, layout, pointer and
      // keyboard events, animations. Once in each engine.
      {
        // Known before the first test asks for it: a dependency found late reloads the page.
        optimizeDeps: { include: ["vite-plus/test/browser", "@floating-ui/dom"] },
        test: {
          name: "browser",
          include: ["tests/core/**/*.test.ts"],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: instances(),
          },
        },
      },
      // The Solid adapter in Solid's development build, which warns where a part reads its
      // props wrongly: the fixture's pages, every part given its props through a signal.
      {
        extends: "./fixtures/solid/vite.config.ts",
        plugins: [reactiveSolid()],
        // One copy of Solid, the adapter's and the page's alike.
        resolve: { dedupe: ["solid-js", "@solidjs/web", "@solidjs/signals"] },
        // Nothing is bundled ahead: every dependency of the page is an ES module already, and
        // one found while a test runs (none resolves from this folder, so none can be named
        // here) reloads the page under the test, which then sees two copies of Solid.
        optimizeDeps: { noDiscovery: true, include: [] },
        test: {
          name: "solid",
          include: ["packages/solid/test/**/*.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: instances(),
          },
        },
      },
    ],
  },
  // The workspace's tasks: `vp run <name>`. A cached task replays its output and restores its
  // files on a hit; `vp run --dry-run <name>` says whether it would hit, `vp run -v <name>` why it
  // missed.
  run: {
    tasks: {
      // Oxfmt, Oxlint with types, and the type check; warnings fail.
      check: {
        command: "vp check --deny-warnings",
        cache: { input: SOURCES, output: [] },
      },
      // The core's reactivity and the React adapter on the server, with no DOM.
      test: {
        command: "vp test run --project unit",
        cache: { input: SOURCES, output: [] },
      },
      // The core's services on their own, with no framework, in Chromium and Firefox; and the
      // Solid adapter's development warnings, in the same engines.
      browser: {
        command: "vp test run --project browser --project solid",
        // A task is given only the environment it names: without this, `BROWSERS` never
        // reached the configuration, and every run was Chromium and Firefox whatever was asked.
        cache: {
          input: sourcesIn("packages/core", "tests/core", "packages/solid", "fixtures/solid"),
          output: [],
          env: ["BROWSERS"],
        },
      },
      // `@kirana-ui/vocabulary` from the core's part definitions; a test fails when it is stale.
      vocabulary: { command: "bun scripts/vocabulary.ts", cache: false },
      // Each adapter's fixture: the page the conformance run walks, the same page rendered on a
      // server for the run to hydrate, and its bench page. Angular's
      // compiler checks its adapter here, and Svelte's compiles its files.
      build: {
        command: FIXTURES.map((each) => `bun run --cwd fixtures/${each} build`).join(" && "),
        cache: {
          // The fixtures, the packages they draw, and the scripts that render them.
          input: sourcesIn("fixtures", "packages", "scripts"),
          output: FIXTURES.flatMap((each) => [
            `fixtures/${each}/dist/**`,
            `fixtures/${each}/dist-server/**`,
          ]),
        },
      },
      // One set of scenarios on every adapter in a real browser, the DOM compared across them.
      conformance: {
        command: "bun tests/conformance/run.ts",
        dependsOn: ["build"],
        cache: false,
      },
      // Mount time, memory and interaction against each framework's reference library.
      bench: { command: "bun bench/run.ts", dependsOn: ["build"], cache: false },
      // Gzip per component, the framework left out, against the limits in budgets.json.
      // (`bun scripts/budgets.ts` prints the table with Base UI's beside it.)
      budgets: { command: "bun scripts/budgets.ts --check", cache: false },
      // Every adapter exports the same components and parts, and the same entry per component.
      parity: { command: "bun scripts/parity.ts", cache: false },
      // Each adapter's `llms.txt`, from its own source (every part's props), the core's
      // comments and the vocabulary: `bun scripts/llms.ts` writes them, and this fails when one
      // is out of date or breaks a rule (an import that does not resolve, a prop with no
      // comment, a named type unexplained, an export unlisted).
      llms: { command: "bun scripts/llms.ts --check", cache: false },
      // The packages as they would be published (dist-packages/), then used from an empty
      // project: installed, every export loaded, rendered on a server, type-checked.
      pack: { command: "bun scripts/pack.ts && bun scripts/consume.ts", cache: false },
      // The release path, tried against a registry of its own: `scripts/publish.ts` with a
      // refused package, lost and half-stored uploads, a release continued, then installed.
      rehearse: { command: "bun scripts/rehearse.ts", dependsOn: ["pack"], cache: false },
      // The templates' types, which `vp check` does not read: the Vue fixture's with `vue-tsc`,
      // and the Svelte fixture's with the Svelte adapter's own components with `svelte-check`.
      types: {
        command: "bun run --cwd fixtures/vue types && bun run --cwd fixtures/svelte types",
        cache: { input: sourcesIn("fixtures", "packages"), output: [] },
      },
      // Everything but conformance, side by side: none of these reads what another writes,
      // but for the rehearsal, which waits for the packing.
      gates: {
        command: "echo gates: passed",
        dependsOn: ["check", "types", "test", "browser", "parity", "llms", "budgets", "rehearse"],
        cache: false,
      },
      // The whole gate: what is run before a change is handed over, and what CI runs. The
      // conformance run comes after the rest and has the machine to itself: it plays several
      // pages at once, and its scenarios time pointers and keys.
      prepush: {
        command: "vp run gates && vp run conformance",
        cache: false,
      },
    },
  },
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    endOfLine: "lf",
    semi: false,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    printWidth: 100,
    sortPackageJson: false,
    ignorePatterns: [
      "**/dist/**",
      "**/dist-server/**",
      "dist-packages/**",
      "**/out/**",
      "bun.lock",
      ".agents/**",
      ".claude/**",
      // Written by release-please, in its own hand.
      "CHANGELOG.md",
      ".release-please-manifest.json",
      // Generated (`vp run vocabulary`), and compared byte for byte with what the generator writes.
      "packages/vocabulary/src/vocabulary.json",
      "packages/vocabulary/src/index.ts",
      "packages/vocabulary/src/keys.ts",
      "packages/vocabulary/REFERENCE.md",
    ],
  },
  lint: {
    plugins: ["import", "typescript", "unicorn", "react", "oxc"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    categories: {
      correctness: "error",
    },
    env: {
      builtin: true,
      es2022: true,
      browser: true,
    },
    ignorePatterns: [
      "**/dist/**",
      "**/dist-server/**",
      "dist-packages/**",
      "**/out/**",
      "**/vite.config.*.timestamp-*.*",
    ],
    rules: {
      // Deliberate here: `String(value)` on a caller's value, and a part's method handed on.
      "typescript/unbound-method": "off",
      "typescript/no-base-to-string": "off",
      "typescript/restrict-template-expressions": "off",
      // React Compiler's rules read an adapter's own plumbing as a mistake: the ref it merges
      // and hands on, and the reactive graph's nodes.
      "react/refs": "off",
      "react/immutability": "off",
      "no-shadow": "error",
      "no-var": "error",
      "prefer-const": "error",
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "import/first": "error",
      "import/newline-after-import": "error",
      "import/no-commonjs": "error",
      "import/no-duplicates": "error",
      "unicorn/prefer-node-protocol": "error",
      "typescript/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "typescript/no-namespace": "error",
      "typescript/prefer-as-const": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
})
