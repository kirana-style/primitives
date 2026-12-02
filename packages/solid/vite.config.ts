import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The engines the root's `browser` task runs in (`BROWSERS`, as for the core's services).
const BROWSERS = (process.env.BROWSERS ?? "chromium,firefox").split(",") as (
  | "chromium"
  | "firefox"
  | "webkit"
)[]

// The Solid adapter in a browser (`test/*.test.tsx`), compiled for the client in Solid's
// development build, where its scheduler's diagnostics are reported: a project of the root's
// tests, run by `vp run browser`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [solid({ dev: true })],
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
