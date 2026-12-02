import { readFileSync } from "node:fs"
import { join } from "node:path"

import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite-plus"
import type { Plugin } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The engines the root's `browser` task runs in (`BROWSERS`, as for the core's services).
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

/**
 * `@kirana-ui/solid` as the fixture's pages import it (`test/strict-reads.test.tsx` draws them):
 * every export as it is, but each part given its props through a signal
 * (`test/reactive-props.ts`), so Solid's development build warns where a part reads one wrongly.
 * A test that imports a part from `src` gets it as it is.
 */
function reactiveSolid(): Plugin {
  const id = "\0reactive-solid"
  const index = join(import.meta.dirname, "src/index.ts")
  const wrap = join(import.meta.dirname, "test/reactive-props.ts")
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

// The Solid adapter in a browser (`test/*.test.tsx`), compiled for the client in Solid's
// development build, where its scheduler's diagnostics are reported: a project of the root's
// tests, run by `vp run browser`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [reactiveSolid(), solid({ dev: true })],
  // One copy of Solid, the adapter's and the fixture page's alike.
  resolve: { dedupe: ["solid-js", "@solidjs/web", "@solidjs/signals"] },
  // Nothing is bundled ahead: every dependency of the page is an ES module already, and one
  // found while a test runs reloads the page under the test, which then sees two copies of Solid.
  optimizeDeps: { noDiscovery: true, include: [] },
  test: {
    name: "solid",
    include: ["test/**/*.test.tsx"],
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
