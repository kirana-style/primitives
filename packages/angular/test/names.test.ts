// A name a part writes as a default (a password input's toggle says "Show password") and who
// may give another: the element, in its template, wins and keeps winning; a design system's
// directive that hosts the part gives the words to the root, since a host binding is written
// after the part is bound and is no attribute of the element's own.
// An input of that directive named `aria-label` takes a caller's `[aria-label]` for itself, and
// the element is left with the part's name.
// Angular's own packages come partly compiled, and are finished in the browser by its compiler;
// the adapter and these pages are compiled ahead of time.
import "@angular/compiler"
import { Component, Directive, input, provideZonelessChangeDetection, signal } from "@angular/core"
import type { ApplicationRef, Type } from "@angular/core"
import { createApplication } from "@angular/platform-browser"
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import {
  KpPasswordInput,
  KpPasswordInputInput,
  KpPasswordInputToggle,
} from "../src/password-input.ts"
import { hostInputs } from "../src/runtime.ts"

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

/** What every page holds: the name it gives, or none. */
abstract class Named {
  readonly name = signal<string | undefined>("Afficher")
}

/** Draws a page for one test, and takes it away when the test ends. */
async function draw<Page extends Named>(page: Type<Page>) {
  const host = document.createElement("kp-page")
  document.body.append(host)
  const app: ApplicationRef = await createApplication({
    providers: [provideZonelessChangeDetection()],
  })
  const drawn = app.bootstrap(page, host)
  onTestFinished(() => {
    app.destroy()
    host.remove()
  })
  const settle = async () => {
    app.tick()
    await settled()
    app.tick()
    await settled()
  }
  await settle()
  const toggle = host.querySelector<HTMLElement>("button")!
  return {
    page: drawn.instance,
    settle,
    toggle,
    name: () => toggle.getAttribute("aria-label"),
    /** Shows the password, or hides it: the part's own name changes. */
    async press() {
      await userEvent.click(toggle)
      await settle()
    },
  }
}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, KpPasswordInputToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kpPasswordInputToggle aria-label="Afficher"></button>
    </div>
  `,
})
class WrittenPage extends Named {}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, KpPasswordInputToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kpPasswordInputToggle [attr.aria-label]="name()"></button>
    </div>
  `,
})
class BoundPage extends Named {}

/** A design system's toggle whose host binding gives the name. */
@Directive({
  selector: "[kuiBoundToggle]",
  hostDirectives: [KpPasswordInputToggle],
  host: { "[attr.aria-label]": "name()" },
})
class BoundToggle {
  readonly name = input<string | undefined>(undefined, { alias: "kuiName" })
}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, BoundToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiBoundToggle [kuiName]="name()"></button>
    </div>
  `,
})
class HostBoundPage extends Named {}

/** A design system's toggle with a fixed word, a static attribute of its host. */
@Directive({
  selector: "[kuiFixedToggle]",
  hostDirectives: [KpPasswordInputToggle],
  host: { "aria-label": "Afficher" },
})
class FixedToggle {}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, FixedToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiFixedToggle></button>
    </div>
  `,
})
class HostFixedPage extends Named {}

/** A design system's root that gives the words to the root it hosts. */
@Directive({
  selector: "[kuiPassword]",
  hostDirectives: [KpPasswordInput],
})
class WordedRoot {
  readonly words = signal({ show: "Afficher", hide: "Masquer" })

  constructor() {
    hostInputs(KpPasswordInput, { toggleLabels: () => this.words() })
  }
}

@Component({
  selector: "kp-page",
  imports: [WordedRoot, KpPasswordInputInput, KpPasswordInputToggle],
  template: `
    <div kuiPassword>
      <input kpPasswordInputInput aria-label="Password" />
      <button kpPasswordInputToggle></button>
    </div>
  `,
})
class HostWordedPage extends Named {}

/** A design system's toggle that takes the name as an input of its own, named as the attribute. */
@Directive({
  selector: "[kuiInputToggle]",
  hostDirectives: [KpPasswordInputToggle],
})
class InputToggle {
  readonly label = input<string | undefined>(undefined, { alias: "aria-label" })
}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, InputToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiInputToggle [aria-label]="name()"></button>
    </div>
  `,
})
class InputBoundPage extends Named {}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, InputToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiInputToggle [attr.aria-label]="name()"></button>
    </div>
  `,
})
class InputAttributePage extends Named {}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, InputToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiInputToggle aria-label="Afficher"></button>
    </div>
  `,
})
class InputWrittenPage extends Named {}

/** A design system's toggle with no input of that name: the binding is the element's. */
@Directive({
  selector: "[kuiPlainToggle]",
  hostDirectives: [KpPasswordInputToggle],
})
class PlainToggle {}

@Component({
  selector: "kp-page",
  imports: [KpPasswordInput, KpPasswordInputInput, PlainToggle],
  template: `
    <div kpPasswordInput>
      <input kpPasswordInputInput aria-label="Password" />
      <button kuiPlainToggle [aria-label]="name()"></button>
    </div>
  `,
})
class PlainBoundPage extends Named {}

describe("a name a part writes as a default", () => {
  it("gives way to one written on the element, whatever the part goes on to say", async () => {
    const { name, press } = await draw(WrittenPage)
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Afficher")
  })

  it("gives way to one the element's template binds, and follows it", async () => {
    const { page, name, press, settle } = await draw(BoundPage)
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Afficher")
    page.name.set("Masquer")
    await settle()
    expect(name()).toBe("Masquer")
    // It always holds a value: with none the attribute goes, and the part's own is not put back.
    page.name.set(undefined)
    await settle()
    expect(name()).toBeNull()
  })

  it("is the root's words when a directive that hosts the root gives them", async () => {
    const { name, press } = await draw(HostWordedPage)
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Masquer")
  })

  it("gives way to a fixed word a hosting directive writes as its host's attribute", async () => {
    const { name, press } = await draw(HostFixedPage)
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Afficher")
  })

  it("gives way to `[aria-label]` on a hosting directive with no input of that name", async () => {
    const { page, name, press, settle } = await draw(PlainBoundPage)
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Afficher")
    page.name.set("Masquer")
    await settle()
    expect(name()).toBe("Masquer")
  })

  it("stands when a hosting directive's input named `aria-label` takes the caller's binding", async () => {
    // Angular gives `[aria-label]` to the input: nothing is written on the element.
    const { name, press } = await draw(InputBoundPage)
    expect(name()).toBe("Show password")
    await press()
    expect(name()).toBe("Hide password")
  })

  it("gives way past such an input to `[attr.aria-label]` and to a written attribute", async () => {
    const bound = await draw(InputAttributePage)
    expect(bound.name()).toBe("Afficher")
    await bound.press()
    expect(bound.name()).toBe("Afficher")
    const written = await draw(InputWrittenPage)
    expect(written.name()).toBe("Afficher")
    await written.press()
    expect(written.name()).toBe("Afficher")
  })

  it("is written again over a hosting directive's binding, which is not the element's own", async () => {
    const { page, name, press, settle } = await draw(HostBoundPage)
    // Written after the part was bound: it is over the part's name, until the part says another.
    expect(name()).toBe("Afficher")
    await press()
    expect(name()).toBe("Hide password")
    // And a binding that comes to hold nothing takes the attribute away, the part's name with it.
    page.name.set("Masquer")
    await settle()
    page.name.set(undefined)
    await settle()
    expect(name()).toBeNull()
  })
})
