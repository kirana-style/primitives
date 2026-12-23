import { createRequire, registerHooks } from "node:module"
import { pathToFileURL } from "node:url"

import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// Analog's plugin imports `typescript` without declaring it, and Angular's compiler needs
// TypeScript 6's JavaScript API, which the workspace's TypeScript 7 does not have: as in the
// fixture's build, `typescript` is this fixture's own, for every importer, before Analog loads.
const typescript = pathToFileURL(createRequire(import.meta.url).resolve("typescript")).href
registerHooks({
  resolve: (specifier, context, next) =>
    specifier === "typescript"
      ? { url: typescript, format: "commonjs", shortCircuit: true }
      : next(specifier, context),
})
const { default: angular } = await import("@analogjs/vite-plugin-angular")

// The engines the root's `browser` task runs in (`BROWSERS`, as for the core's services).
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

// The Angular adapter in a browser (`test/*.test.ts`), compiled ahead of time as a project's
// build compiles it (`tsconfig.spec.json`): a project of the root's tests, run by `vp run browser`.
export default defineConfig({
  root: import.meta.dirname,
  resolve: { mainFields: ["module"] },
  plugins: [angular({ tsconfig: "tsconfig.spec.json", jit: false })],
  // Known before the first test asks for them: a dependency found late reloads the page.
  optimizeDeps: {
    include: [
      "@angular/compiler",
      "@angular/core",
      "@angular/common",
      "@angular/platform-browser",
      "vite-plus/test",
      "vite-plus/test/browser",
    ],
  },
  test: {
    name: "angular",
    include: ["test/**/*.test.ts"],
    // Angular's own packages are partly compiled, and Analog leaves them so in tests: their
    // compiler finishes them as they load. The tests' own components are compiled ahead.
    setupFiles: ["test/setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(),
      // Headless Chromium can stop drawing frames: without the GPU it keeps its clock.
      instances: BROWSERS.map((browser) =>
        browser === "chromium"
          ? {
              browser,
              provider: playwright({
                launchOptions: { args: ["--disable-gpu", "--disable-software-rasterizer"] },
              }),
            }
          : { browser }
      ),
    },
  },
})
