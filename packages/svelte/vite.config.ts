import { svelte } from "@sveltejs/vite-plugin-svelte"
import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The engines the root's `browser` task runs in (`BROWSERS`, as for the core's services).
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

// The Svelte adapter in a browser (`test/*.test.ts`, drawing the `.svelte` pages beside them),
// compiled for the client in Svelte's development build: a project of the root's tests, run by
// `vp run browser`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [svelte({ compilerOptions: { dev: true } })],
  // Svelte's client build, not the server's the unit tests render with.
  resolve: { conditions: ["browser"] },
  // Known before the first test asks for it: a dependency found late reloads the page.
  optimizeDeps: { include: ["vite-plus/test/browser"] },
  test: {
    name: "svelte",
    include: ["test/**/*.test.ts"],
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
