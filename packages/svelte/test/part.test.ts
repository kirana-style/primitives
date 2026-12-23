// A part's element stays the part's while the component's other props change: a field's `value`
// changes as one types, and the field's part is read again with it. Taken again, the part would
// start over, and the menu its typing opened would no longer be said open.
import { mount, unmount } from "svelte"
import { expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import TriggerInputPage from "./pages/TriggerInputPage.svelte"

it("an input keeps its part as one types in it, and says the menu it opened is open", async () => {
  const told: unknown[] = []
  const host = document.createElement("div")
  document.body.append(host)
  const drawn = mount(TriggerInputPage, {
    target: host,
    props: { told: (value: unknown) => void told.push(value) },
  })
  onTestFinished(() => {
    void unmount(drawn)
    host.remove()
  })
  const field = host.querySelector<HTMLInputElement>('[data-testid="field"]')!
  await userEvent.click(field)
  await userEvent.keyboard("to @k")
  await expect.poll(() => field.getAttribute("aria-expanded")).toBe("true")
  await expect
    .poll(() => document.querySelector('[data-testid="kofi"]')?.hasAttribute("data-highlighted"))
    .toBe(true)
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => field.value).toBe("to @Kofi Mensah ")
  expect(told).toEqual(["kofi"])
  expect(field.getAttribute("aria-expanded")).toBe("false")
})
