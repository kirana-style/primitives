import { provideZonelessChangeDetection } from "@angular/core"
import type { Type } from "@angular/core"
import { createApplication } from "@angular/platform-browser"
import { onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

/**
 * Draws a component in the page for one test, in an application of its own, and takes it out
 * when the test ends. Answers the component.
 */
export async function draw<T>(component: Type<T>): Promise<T> {
  const host = document.createElement("div")
  document.body.append(host)
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const { instance } = app.bootstrap(component, host)
  await app.whenStable()
  onTestFinished(() => {
    app.destroy()
    host.remove()
    // What a popup left at the end of `<body>`.
    for (const each of document.querySelectorAll("[data-kirana-portal]")) each.remove()
  })
  return instance
}

/** The element a test id names, anywhere in the page (a popup is drawn at the end of `<body>`). */
export function find(testid: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${testid}"]`)
}

/**
 * Takes the real pointer to the far corner of the page. It stays wherever the test before left
 * it: a trigger that then appears under it is hovered, and a popup opens for a pointer no test
 * moved.
 */
export async function park(): Promise<void> {
  const corner = document.createElement("div")
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:2px;height:2px"
  document.body.append(corner)
  await userEvent.hover(corner)
  corner.remove()
}
