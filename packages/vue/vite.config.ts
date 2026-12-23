import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The engines the root's `browser` task runs in (`BROWSERS`, as for the core's services).
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

// The Vue adapter in a browser (`test/*.test.ts`, its pages written with `h`, so no compiler
// is needed), in Vue's development build: a project of the root's tests, run by `vp run browser`.
export default defineConfig({
  root: import.meta.dirname,
  // Vue's flags, set as its own plugin sets them for a page.
  define: {
    __VUE_OPTIONS_API__: "true",
    __VUE_PROD_DEVTOOLS__: "false",
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
  },
  // Known before the first test asks for it: a dependency found late reloads the page. The
  // core's own is found through the core, as this package does not depend on it itself.
  optimizeDeps: {
    include: ["vite-plus/test/browser", "vue", "@kirana-ui/core > @floating-ui/dom"],
  },
  test: {
    name: "vue",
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
