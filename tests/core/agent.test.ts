import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { agentTools, createAgent, registerTools } from "../../packages/core/src/agent.ts"
import type {
  AgentAction,
  AgentEvent,
  AgentKind,
  AgentResult,
  AgentToolCall,
} from "../../packages/core/src/agent.ts"
import { bind } from "../../packages/core/src/bind.ts"
import { createCheckboxGroup } from "../../packages/core/src/checkbox-group.ts"
import type { CheckboxGroupProps } from "../../packages/core/src/checkbox-group.ts"
import { createCheckbox } from "../../packages/core/src/checkbox.ts"
import { createCollapsible } from "../../packages/core/src/collapsible.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import type { ComboboxProps } from "../../packages/core/src/combobox.ts"
import { createDataGrid } from "../../packages/core/src/data-grid.ts"
import type { DataGridProps, DataGridSort } from "../../packages/core/src/data-grid.ts"
import { createDateField } from "../../packages/core/src/date-field.ts"
import type { DateField } from "../../packages/core/src/date-field.ts"
import { createDialog } from "../../packages/core/src/dialog.ts"
import type { DialogProps } from "../../packages/core/src/dialog.ts"
import { createInput } from "../../packages/core/src/input.ts"
import { createListbox } from "../../packages/core/src/listbox.ts"
import type { ListboxProps } from "../../packages/core/src/listbox.ts"
import { createNumberField } from "../../packages/core/src/number-field.ts"
import type { NumberFieldProps } from "../../packages/core/src/number-field.ts"
import { createPasswordInput } from "../../packages/core/src/password-input.ts"
import { createRadioGroup } from "../../packages/core/src/radio-group.ts"
import { effect, signal, untracked } from "../../packages/core/src/reactivity.ts"
import { createResizable } from "../../packages/core/src/resizable.ts"
import type { ResizableProps } from "../../packages/core/src/resizable.ts"
import { createSegmentedControl } from "../../packages/core/src/segmented-control.ts"
import { createSelect } from "../../packages/core/src/select.ts"
import type { SelectProps } from "../../packages/core/src/select.ts"
import { createSlider } from "../../packages/core/src/slider.ts"
import { createSortableList } from "../../packages/core/src/sortable-list.ts"
import type { SortableListMove } from "../../packages/core/src/sortable-list.ts"
import { createSwitch } from "../../packages/core/src/switch.ts"
import { faults, recorder } from "../../packages/core/src/testing.ts"
import { createTimeField } from "../../packages/core/src/time-field.ts"
import type { TimeField } from "../../packages/core/src/time-field.ts"
import { createToggleGroup } from "../../packages/core/src/toggle-group.ts"
import type { ToggleGroupProps } from "../../packages/core/src/toggle-group.ts"
import { createToggle } from "../../packages/core/src/toggle.ts"
import { createTree } from "../../packages/core/src/tree.ts"
import type { TreeProps } from "../../packages/core/src/tree.ts"
import { createTriggerMenu } from "../../packages/core/src/trigger-menu.ts"
import type { TriggerMenuProps } from "../../packages/core/src/trigger-menu.ts"
import { mount } from "./page.ts"

const PAGE = `
  <div class="page">
    <button class="switch" aria-label="Notifications"><input class="switch-input" /></button>
    <label for="name">Project name</label><input id="name" value="Apollo" />
    <input class="secret" type="password" aria-label="Password" value="hunter2" />
    <button class="more">Details</button>
    <button class="region" aria-label="Region"><span class="shown"></span></button>
    <div class="positioner"><div class="popup">
      <div class="option" data-v="Asia">Asia</div><div class="option" data-v="Europe">Europe</div>
    </div></div>
    <div class="control"><div class="thumb" aria-label="Volume"></div></div>
    <div data-agent-confirm="Deletes the project"><button class="delete">Delete</button></div>
    <div data-agent-hidden><button class="private">Private</button></div>
  </div>`

function page() {
  const root = mount(PAGE)
  const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(name)!
  const toggled = recorder<boolean>()
  const typed = recorder<string>()
  const picked = recorder<string | null>()
  const turned = recorder<number | number[]>()
  const pressed: string[] = []

  const made = createSwitch(signal({ id: "sw", onCheckedChange: toggled.listen }))
  onTestFinished(bind(find(".switch"), made.root))
  onTestFinished(bind(find(".switch-input"), made.input))
  onTestFinished(made.mount())

  const input = createInput(signal({ onValueChange: typed.listen }))
  onTestFinished(bind(find("#name"), input.input))

  const more = createCollapsible(signal({ id: "co" }))
  onTestFinished(bind(find(".more"), more.trigger))
  onTestFinished(more.mount())

  const select = createSelect(
    signal<SelectProps<string>>({ id: "se", defaultValue: "Asia", onValueChange: picked.listen })
  )
  onTestFinished(select.mount())
  onTestFinished(bind(find(".region"), select.trigger))
  onTestFinished(bind(find(".shown"), select.valuePart))
  for (const each of root.querySelectorAll<HTMLElement>(".option"))
    onTestFinished(bind(each, select.item(each.dataset.v!)))
  onTestFinished(bind(find(".positioner"), select.positioner))
  onTestFinished(bind(find(".popup"), select.popup))
  find(".shown").textContent = "Asia"

  const slider = createSlider(signal({ id: "sl", defaultValue: 40, onValueChange: turned.listen }))
  onTestFinished(bind(find(".control"), slider.control))
  onTestFinished(bind(find(".thumb"), slider.thumb(0)))

  find(".delete").addEventListener("click", () => pressed.push("delete"))
  const agent = createAgent({ root })
  return { root, find, agent, toggled, typed, picked, turned, pressed, select }
}

describe("the agent bridge", () => {
  it("lists the page's components: what each is, is called, holds and takes", () => {
    const { agent } = page()
    const seen = agent.snapshot().map(({ ref: _ref, ...rest }) => rest)
    expect(seen).toEqual([
      {
        component: "switch",
        label: "Notifications",
        checked: false,
        actions: ["setChecked", "toggle"],
      },
      {
        component: "input",
        label: "Project name",
        value: "Apollo",
        actions: ["setValue", "clear"],
      },
      // A password is never read out.
      {
        component: "input",
        label: "Password",
        value: "[redacted]",
        actions: ["setValue", "clear"],
      },
      { component: "disclosure", label: "Details", open: false, actions: ["open", "toggle"] },
      {
        component: "select",
        label: "Region",
        value: "Asia",
        open: false,
        actions: ["setValue", "open", "close"],
      },
      { component: "slider", label: "Volume", value: 40, min: 0, max: 100, actions: ["setValue"] },
      { component: "button", label: "Delete", confirm: "Deletes the project", actions: ["press"] },
    ])
  })

  it("asks through the component's own handlers: its callback hears an agent", async () => {
    const { agent, toggled, typed, find } = page()
    const result = await agent.act({
      steps: [
        { ref: "notifications", action: "setChecked", args: [true] },
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
      ],
    })
    expect(result.ok).toBe(true)
    expect(result.steps.map((each) => each.now?.checked ?? each.now?.value)).toEqual([
      true,
      "Atlas",
    ])
    expect(toggled.calls.map((each) => `${each.value} ${each.source}`)).toEqual(["true agent"])
    expect(typed.calls).toEqual([{ value: "Atlas", reason: "input-change", source: "agent" }])
    expect(find<HTMLInputElement>("#name").value).toBe("Atlas")
    // Already so: nothing is pressed, and nothing is heard.
    await agent.act({ steps: [{ ref: "Notifications", action: "setChecked", args: [true] }] })
    expect(toggled.calls.length).toBe(1)
  })

  it("is refused by a callback like anyone else, and fails saying what the control holds", async () => {
    const { agent, toggled, typed } = page()
    toggled.refuse()
    const result = await agent.act({
      steps: [
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "Notifications", action: "toggle" },
        { ref: "Project name", action: "setValue", args: ["Hermes"] },
      ],
    })
    expect(result.ok).toBe(false)
    expect(result.error).toBe("Step 2 (Notifications): The page refused it: checked is still false")
    // The step before stays done, and the one after is never tried.
    expect(result.steps.map((each) => each.now?.value)).toEqual(["Atlas"])
    expect(typed.calls.map((each) => each.value)).toEqual(["Atlas"])
    expect(toggled.calls.map((each) => `${each.value} ${each.source}`)).toEqual(["true agent"])
  })

  it("fails a step that a caller who holds the value leaves as it was", async () => {
    const root = mount(
      `<button class="switch" aria-label="Alerts"><input class="switch-input" /></button>`
    )
    const heard = recorder<boolean>()
    // Held by its caller, who hears the change and does not take it.
    const made = createSwitch(signal({ id: "held", checked: false, onCheckedChange: heard.listen }))
    onTestFinished(bind(root.querySelector<HTMLElement>(".switch")!, made.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".switch-input")!, made.input))
    onTestFinished(made.mount())
    const agent = createAgent({ root })
    const result = await agent.act({
      steps: [{ ref: "Alerts", action: "setChecked", args: [true] }],
    })
    expect(heard.calls.map((each) => each.value)).toEqual([true])
    expect(result.error).toBe("Step 1 (Alerts): It did not take: checked is still false")
    expect(agent.history()).toEqual([])
    // Already as asked: nothing to take, and no failure.
    const same = await agent.act({
      steps: [{ ref: "Alerts", action: "setChecked", args: [false] }],
    })
    expect(same.ok).toBe(true)
  })

  it("fails a step the page refused part of, and keeps the part that took", async () => {
    const root = mount(`
      <div class="list" aria-label="Regions">
        <div class="option" data-v="Asia">Asia</div><div class="option" data-v="Africa">Africa</div>
      </div>`)
    const made = createListbox(
      signal<ListboxProps<string>>({
        id: "regions",
        multiple: true,
        onValueChange: (next, by) => void (next.includes("Africa") && by.cancel()),
      })
    )
    for (const each of root.querySelectorAll<HTMLElement>(".option"))
      onTestFinished(bind(each, made.item(each.dataset.v!)))
    onTestFinished(bind(root.querySelector<HTMLElement>(".list")!, made.root))
    const agent = createAgent({ root })
    const result = await agent.act({
      steps: [{ ref: "Regions", action: "setValue", args: [["Asia", "Africa"]] }],
    })
    expect(result.error).toBe(
      'Step 1 (Regions): The page refused some of it: values are ["Asia"] now'
    )
    expect(made.value.peek()).toEqual(["Asia"])
    expect(agent.history().map((each) => each.after?.values)).toEqual([["Asia"]])
  })

  it("chooses from a list by its label, and reads a closed list's choices", async () => {
    const { agent, picked, select } = page()
    const [region] = await agent.query({ within: "Region" })
    expect(region!.items).toEqual([
      { value: "Asia", label: "Asia" },
      { value: "Europe", label: "Europe" },
    ])
    expect(select.open.peek()).toBe(false)
    const result = await agent.act({
      steps: [{ ref: "Region", action: "setValue", args: ["europe"] }],
    })
    expect(result.error).toBe(undefined)
    expect(picked.calls).toEqual([{ value: "Europe", reason: "item-press", source: "agent" }])
    expect(select.open.peek()).toBe(false)
    const none = await agent.act({ steps: [{ ref: "Region", action: "setValue", args: ["Mars"] }] })
    expect(none.error).toBe('Step 1 (Region): It has no choice "Mars"')
  })

  it("closes the list it opened for a choice it cannot take, and keeps none of it", async () => {
    const { agent, find, picked, select } = page()
    find('[data-v="Europe"]').setAttribute("aria-disabled", "true")
    onTestFinished(agent.record())
    const asked = (args: readonly unknown[]) =>
      agent.act({ steps: [{ ref: "Region", action: "setValue", args }] })
    for (const [args, said] of [
      [["Europe"], '"Europe" cannot be chosen'],
      [["Mars"], 'It has no choice "Mars"'],
      [[["Asia", "Europe"]], "It holds one choice"],
    ] as const) {
      expect((await asked(args)).error).toBe(`Step 1 (Region): ${said}`)
      expect(select.open.peek(), said).toBe(false)
      // What others changed is kept a moment after it happens: nothing is, by anyone.
      await new Promise((done) => setTimeout(done, 80))
      expect(agent.history(), said).toEqual([])
    }
    expect(picked.calls).toEqual([])

    // A list that was open before the step is left as it was found.
    await agent.act({ steps: [{ ref: "Region", action: "open" }] })
    expect((await asked(["Mars"])).ok).toBe(false)
    expect(select.open.peek()).toBe(true)
  })

  it("takes back what it typed in a combobox to look for a choice it does not have", async () => {
    const root = mount(`
      <input class="input" aria-label="Fruit" />
      <div class="positioner"><div class="popup"><div class="option">Apple</div><div class="option">Banana</div></div></div>`)
    const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(name)!
    const fruit = createCombobox(signal<ComboboxProps<string>>({ id: "co", defaultValue: "Apple" }))
    onTestFinished(fruit.mount())
    onTestFinished(bind(find(".input"), fruit.input))
    for (const each of root.querySelectorAll<HTMLElement>(".option"))
      onTestFinished(
        bind(
          each,
          fruit.item(each.textContent, () => ({ id: each.textContent }))
        )
      )
    onTestFinished(bind(find(".positioner"), fruit.positioner))
    onTestFinished(bind(find(".popup"), fruit.popup))
    const agent = createAgent({ root })
    onTestFinished(agent.record())
    const choosing = (name: string) =>
      agent.act({ steps: [{ ref: "Fruit", action: "choose", args: [name] }] })

    const refused = await choosing("Mango")
    expect(refused.error).toBe('Step 1 (Fruit): It has no choice "Mango"')
    expect(fruit.open.peek()).toBe(false)
    expect(find<HTMLInputElement>(".input").value).toBe("Apple")
    expect(fruit.value.peek()).toBe("Apple")
    await new Promise((done) => setTimeout(done, 80))
    expect(agent.history()).toEqual([])

    expect((await choosing("Banana")).error).toBe(undefined)
    expect(fruit.value.peek()).toBe("Banana")
  })

  it("takes back an agent's change after a step its list refused", async () => {
    const { agent, find, select } = page()
    onTestFinished(effect(() => void (find(".shown").textContent = select.value.get())))
    onTestFinished(agent.record())
    await agent.act({ steps: [{ ref: "Region", action: "setValue", args: ["Europe"] }] })
    const result = await agent.act({
      continueOnFailure: true,
      steps: [
        { ref: "Region", action: "setValue", args: ["Mars"] },
        { ref: "Volume", action: "setValue", args: [43] },
      ],
    })
    expect(result.ok).toBe(false)
    await new Promise((done) => setTimeout(done, 80))
    expect(await agent.undoSource("agent")).toMatchObject({ ok: true })
    expect(select.value.peek()).toBe("Asia")
  })

  it("turns a slider by its own keys, held to its range", async () => {
    const { agent, turned } = page()
    await agent.act({ steps: [{ ref: "Volume", action: "setValue", args: [43] }] })
    expect(turned.calls.at(-1)).toEqual({
      value: 43,
      reason: turned.calls.at(-1)!.reason,
      source: "agent",
    })
    const far = await agent.act({ steps: [{ ref: "Volume", action: "setValue", args: [500] }] })
    expect(far.steps[0]!.now?.value).toBe(100)
  })

  it("needs a person where the page says so, whatever the policy allows", async () => {
    const { agent, root, pressed } = page()
    const alone = await agent.act({ steps: [{ ref: "Delete", action: "press" }] })
    expect(alone.error).toBe("Step 1 (Delete): Needs a person: Deletes the project")
    // A policy that allows everything is not a person's answer.
    const open = createAgent({ root, allow: () => true })
    const still = await open.act({ steps: [{ ref: "Delete", action: "press" }] })
    expect(still.error).toBe("Step 1 (Delete): Needs a person: Deletes the project")
    expect(pressed).toEqual([])
    const asked: string[] = []
    const answers = [false, true]
    const guarded = createAgent({
      root,
      allow(action) {
        asked.push(`allow ${action.component} ${action.label} ${action.action}`)
        return action.label === "Delete"
      },
      confirm(action) {
        asked.push(`confirm ${action.label}: ${action.confirm}`)
        return answers.shift()!
      },
    })
    const declined = await guarded.act({ steps: [{ ref: "Delete", action: "press" }] })
    expect(declined.error).toBe("Step 1 (Delete): Declined: Deletes the project")
    expect(pressed).toEqual([])
    expect((await guarded.act({ steps: [{ ref: "Delete", action: "press" }] })).ok).toBe(true)
    expect(pressed).toEqual(["delete"])
    // The policy is asked first, and what it refuses never reaches a person.
    const refused = await guarded.act({ steps: [{ ref: "Details", action: "open" }] })
    expect(refused.error).toBe("Step 1 (Details): Refused")
    expect(asked).toEqual([
      "allow button Delete press",
      "confirm Delete: Deletes the project",
      "allow button Delete press",
      "confirm Delete: Deletes the project",
      "allow disclosure Details open",
    ])
  })

  it("says what it cannot do, and stops at the step that failed", async () => {
    const { agent, find } = page()
    const result = await agent.act({
      steps: [
        { ref: "Details", action: "open" },
        { ref: "Nowhere", action: "press" },
        { ref: "Notifications", action: "toggle" },
      ],
    })
    expect(result.ok).toBe(false)
    expect(result.steps.length).toBe(1)
    expect(result.error).toBe('Step 2 (Nowhere): Nothing is called "Nowhere"')
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    const wrong = await agent.act({ steps: [{ ref: "Volume", action: "press" }] })
    expect(wrong.error).toBe('Step 1 (Volume): A slider has no action "press" now: setValue')
    const typed = await agent.act({ steps: [{ ref: "Project name", action: "press" }] })
    expect(typed.error).toBe(
      'Step 1 (Project name): An input has no action "press" now: setValue, clear'
    )
  })

  it("names a control by its label when making a change again fails", async () => {
    const { root } = page()
    let refuse = false
    const agent = createAgent({ root, allow: () => !refuse })
    await agent.act({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect((await agent.undo()).ok).toBe(true)
    refuse = true
    expect((await agent.redo()).error).toBe("Step 1 (Notifications): Refused")
  })

  it("keeps what it changed, and takes it back through the same handlers", async () => {
    const { agent, toggled, typed, find, pressed, root } = page()
    await agent.act({
      steps: [
        { ref: "Notifications", action: "toggle" },
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
      ],
    })
    // A person's change is not the agent's to take back.
    find(".more").click()
    expect(
      agent.history().map((each) => `${each.before.label} ${each.action} ${each.undone}`)
    ).toEqual(["Notifications toggle false", "Project name setValue false"])
    expect((await agent.undo()).ok).toBe(true)
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
    expect(typed.calls.at(-1)).toEqual({ value: "Apollo", reason: "input-change", source: "agent" })
    await agent.undo()
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    expect(toggled.calls.map((each) => each.source)).toEqual(["agent", "agent"])
    expect((await agent.undo()).error).toBe("Nothing to take back")
    expect(agent.history().every((each) => each.undone)).toBe(true)
    // Again, and a new change forgets what was taken back after it.
    await agent.redo()
    expect(find(".switch").getAttribute("aria-checked")).toBe("true")
    await agent.act({ steps: [{ ref: "Volume", action: "setValue", args: [45] }] })
    expect(agent.history().map((each) => each.before.label)).toEqual(["Notifications", "Volume"])
    expect((await agent.redo()).error).toBe("Nothing to do again")
    // A press is not a state to go back to.
    const guarded = createAgent({ root, confirm: () => true })
    await guarded.act({ steps: [{ ref: "Delete", action: "press" }] })
    expect(pressed).toEqual(["delete"])
    expect(guarded.history()).toEqual([])
  })

  it("does not keep a change a callback refused", async () => {
    const { agent, toggled } = page()
    toggled.refuse()
    await agent.act({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect(agent.history()).toEqual([])
  })

  it("hears what changed, whoever changed it", async () => {
    const { agent, find } = page()
    const heard: string[] = []
    onTestFinished(
      agent.subscribe((changed) =>
        heard.push(...changed.map((each) => `${each.label} ${String(each.checked ?? each.open)}`))
      )
    )
    find(".switch").click()
    await expect.poll(() => heard).toEqual(["Notifications true"])
  })

  it("offers nothing a read-only control refuses, and says why not when asked", async () => {
    const root = mount(`
      <span class="box" aria-label="Terms"><input class="box-input" /></span>
      <button class="region" aria-label="Region"><span class="shown">Asia</span></button>
      <div class="positioner"><div class="popup"><div class="option">Europe</div></div></div>
      <div class="control"><div class="thumb" aria-label="Volume"></div></div>
      <input aria-label="Code" value="A1" readonly />`)
    const find = (name: string) => root.querySelector<HTMLElement>(name)!
    const picked = recorder<string | null>()
    const turned = recorder<number | number[]>()
    const box = createSwitch(signal({ id: "b", readOnly: true }))
    onTestFinished(bind(find(".box"), box.root))
    onTestFinished(bind(find(".box-input"), box.input))
    const select = createSelect(
      signal<SelectProps<string>>({
        id: "se",
        defaultValue: "Asia",
        readOnly: true,
        onValueChange: picked.listen,
      })
    )
    onTestFinished(select.mount())
    onTestFinished(bind(find(".region"), select.trigger))
    onTestFinished(bind(find(".option"), select.item("Europe")))
    onTestFinished(bind(find(".positioner"), select.positioner))
    onTestFinished(bind(find(".popup"), select.popup))
    const slider = createSlider(
      signal({ id: "sl", defaultValue: 40, readOnly: true, onValueChange: turned.listen })
    )
    onTestFinished(bind(find(".control"), slider.control))
    onTestFinished(bind(find(".thumb"), slider.thumb(0)))
    const agent = createAgent({ root })
    expect(agent.snapshot().map((each) => `${each.label}: ${each.actions.join(" ")}`)).toEqual([
      "Terms: ",
      // Its list still opens to be read.
      "Region: open close",
      "Volume: ",
      "Code: ",
    ])
    const refused = await agent.act({
      steps: [{ ref: "Volume", action: "setValue", args: [60] }],
    })
    expect(refused.ok).toBe(false)
    expect(refused.error).toContain('has no action "setValue" now')
    const [region] = await agent.query({ within: "Region" })
    expect(region!.items).toEqual([{ value: "Europe", label: "Europe" }])
    expect(
      (await agent.act({ steps: [{ ref: "Region", action: "setValue", args: ["Europe"] }] })).ok
    ).toBe(false)
    expect(picked.calls).toEqual([])
    expect(turned.calls).toEqual([])
  })

  it("gives its tools to a browser's own agent, each step asked for", async () => {
    const { agent, toggled } = page()
    const tools = new Map<
      string,
      { execute(input: unknown): Promise<unknown>; annotations: object }
    >()
    const fake = {
      registerTool: (tool: { name: string }) => void tools.set(tool.name, tool as never),
    }
    Object.defineProperty(document, "modelContext", { value: fake, configurable: true })
    onTestFinished(() => void delete (document as { modelContext?: unknown }).modelContext)
    const asked: string[] = []
    const remove = registerTools(agent, {
      allow: (step) => {
        asked.push(step.action)
        return step.action !== "press"
      },
    })
    expect([...tools.keys()]).toEqual(agentTools.map((each) => each.name))
    expect(tools.get("snapshot")!.annotations).toEqual({
      readOnlyHint: true,
      untrustedContentHint: true,
    })
    // WebMCP's hint that a tool's actions may be significant or not taken back.
    expect(tools.get("act")!.annotations).toEqual({
      readOnlyHint: false,
      untrustedContentHint: true,
      consequentialHint: true,
    })
    await tools.get("act")!.execute({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect(toggled.calls.length).toBe(1)
    const refused = (await tools.get("act")!.execute({
      steps: [{ ref: "Delete", action: "press" }],
    })) as { error: string }
    expect(refused.error).toBe("Step 1 (Delete): Refused")
    expect(asked).toEqual(["toggle", "press"])
    // Its steps go on past one that fails when it asks them to.
    const past = (await tools.get("act")!.execute({
      steps: [
        { ref: "Region", action: "setValue", args: ["Mars"] },
        { ref: "Notifications", action: "toggle" },
      ],
      continueOnFailure: true,
    })) as { ok: boolean; error: string }
    expect(past).toMatchObject({ ok: false, error: 'Step 1 (Region): It has no choice "Mars"' })
    expect(toggled.calls.length).toBe(2)
    remove()
  })
})

describe("the agent bridge, past a step that fails", () => {
  const STEPS = [
    { ref: "Project name", action: "setValue", args: ["Atlas"] },
    { ref: "Region", action: "setValue", args: ["Mars"] },
    { ref: "Notifications", action: "setChecked", args: [true] },
    { ref: "Nowhere", action: "press" },
  ]

  it("stops at the first step that fails, unless asked to go on", async () => {
    const { agent, toggled } = page()
    const stopped = await agent.act({ steps: STEPS })
    expect(stopped.ok).toBe(false)
    expect(stopped.error).toBe('Step 2 (Region): It has no choice "Mars"')
    expect(stopped.steps.map((each) => each.now?.label)).toEqual(["Project name"])
    expect(toggled.calls).toEqual([])
  })

  it("goes on past each step that fails when asked, and says each that did", async () => {
    const { agent, toggled, typed } = page()
    const result = await agent.act({ steps: STEPS, continueOnFailure: true })
    expect(result.ok).toBe(false)
    expect(result.error).toBe(
      'Step 2 (Region): It has no choice "Mars"\nStep 4 (Nowhere): Nothing is called "Nowhere"'
    )
    // Every step is in the result, in order: what each did, or why it failed (by the name the
    // step gave, which may have found nothing).
    expect(
      result.steps.map((each) => [each.error ? each.ref : each.now?.label, each.error ?? "done"])
    ).toEqual([
      ["Project name", "done"],
      ["Region", 'It has no choice "Mars"'],
      ["Notifications", "done"],
      ["Nowhere", 'Nothing is called "Nowhere"'],
    ])
    expect(typed.calls.map((each) => each.value)).toEqual(["Atlas"])
    expect(toggled.calls.map((each) => each.value)).toEqual([true])
    // What took effect is kept, and only that.
    expect(agent.history().map((each) => each.ref)).toHaveLength(2)
    // Nothing failed: it is ok, as without the option.
    const fine = await agent.act({
      steps: [{ ref: "Notifications", action: "setChecked", args: [false] }],
      continueOnFailure: true,
    })
    expect(fine).toMatchObject({ ok: true })
    expect(fine.error).toBe(undefined)
  })

  it("goes on past a step its policy refuses, and never past a stop", async () => {
    const root = mount(PAGE)
    const stop = new AbortController()
    const asked: string[] = []
    const made = createSwitch(signal({ id: "sw" }))
    onTestFinished(bind(root.querySelector<HTMLElement>(".switch")!, made.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".switch-input")!, made.input))
    onTestFinished(made.mount())
    const input = createInput(signal({}))
    onTestFinished(bind(root.querySelector<HTMLElement>("#name")!, input.input))
    const agent = createAgent({
      root,
      allow: (action) => {
        asked.push(`${action.label} ${action.action}`)
        if (action.action === "clear") stop.abort()
        return action.action !== "toggle"
      },
    })
    const result = await agent.act({
      steps: [
        { ref: "Notifications", action: "toggle" },
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "Project name", action: "clear" },
        { ref: "Notifications", action: "setChecked", args: [true] },
      ],
      signal: stop.signal,
      continueOnFailure: true,
    })
    expect(result.ok).toBe(false)
    expect(result.error).toBe("Step 1 (Notifications): Refused\nStep 3 (Project name): Stopped")
    expect(result.steps.map((each) => each.error ?? "done")).toEqual(["Refused", "done"])
    // The step after the stop is never asked for.
    expect(asked).toEqual(["Notifications toggle", "Project name setValue", "Project name clear"])
    expect(made.checked.peek()).toBe(false)
  })
})

describe("the agent bridge, on what a page really writes", () => {
  it("names a switch by the label of its hidden input, and the switch says so itself", async () => {
    const root = mount(`
      <span class="switch"><input class="input" /></span>
      <label for="alerts">Alerts</label>`)
    const toggled = recorder<boolean>()
    const made = createSwitch(signal({ id: "alerts", onCheckedChange: toggled.listen }))
    const box = root.querySelector<HTMLElement>(".switch")!
    onTestFinished(bind(box, made.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".input")!, made.input))
    const agent = createAgent({ root })
    expect(agent.snapshot()[0]).toMatchObject({ component: "switch", label: "Alerts" })
    // For a screen reader too: the element with the role points at the label.
    const label = root.querySelector("label")!
    expect(label.id).toBe("alerts-label")
    expect(box.getAttribute("aria-labelledby")).toBe("alerts-label")
    const done = await agent.act({ steps: [{ ref: "Alerts", action: "toggle" }] })
    expect(done.ok).toBe(true)
    expect(toggled.calls.at(-1)).toMatchObject({ value: true, source: "agent" })
  })

  it("leaves a switch the page named itself as it is named", () => {
    const root = mount(`
      <span class="switch" aria-label="Mute"><input class="input" /></span>
      <label for="mute">Sound off</label>`)
    const made = createSwitch(signal({ id: "mute" }))
    const box = root.querySelector<HTMLElement>(".switch")!
    onTestFinished(bind(box, made.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".input")!, made.input))
    expect(box.hasAttribute("aria-labelledby")).toBe(false)
    expect(root.querySelector("label")!.id).toBe("")
    expect(createAgent({ root }).snapshot()[0]!.label).toBe("Mute")
  })

  it("reads a radio group's choices by their labels, and chooses one", async () => {
    const root = mount(`
      <div class="group" aria-label="Plan">
        <span class="radio" data-v="free"><input /></span><label for="plan-free">Free</label>
        <label><span class="radio" data-v="pro"><input /></span>Pro</label>
      </div>`)
    const chosen = recorder<string | null>()
    const group = createRadioGroup<string>(
      signal({ id: "plan", defaultValue: "free", onValueChange: chosen.listen })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".group")!, group.root))
    for (const each of root.querySelectorAll<HTMLElement>(".radio")) {
      const value = each.dataset.v!
      onTestFinished(bind(each, group.item(value)))
      onTestFinished(
        bind(
          each.querySelector("input")!,
          group.itemInput(value, () => ({ id: `plan-${value}` }))
        )
      )
    }
    const agent = createAgent({ root })
    expect(agent.snapshot()[0]).toMatchObject({
      component: "radio-group",
      label: "Plan",
      value: "Free",
      items: [
        { value: "Free", label: "Free" },
        { value: "Pro", label: "Pro" },
      ],
    })
    const radios = root.querySelectorAll(".radio")
    expect(radios[0]!.getAttribute("aria-labelledby")).toBe("plan-free-label")
    expect(radios[1]!.getAttribute("aria-labelledby")).toBe("plan-pro-label")
    const done = await agent.act({ steps: [{ ref: "Plan", action: "setValue", args: ["Pro"] }] })
    expect(done.steps[0]!.now?.value).toBe("Pro")
    expect(chosen.calls.at(-1)).toMatchObject({ value: "pro", source: "agent" })
  })

  it("reads a segmented control as the radio group it is, and chooses by an item's text", async () => {
    const root = mount(`
      <div class="control" aria-label="View">
        <span class="mark"></span>
        <span class="item" data-v="list">List<input /></span>
        <span class="item" data-v="grid">Grid<input /></span>
        <span class="item" data-v="board">Board<input /></span>
      </div>`)
    const chosen = recorder<string | null>()
    const control = createSegmentedControl<string>(
      signal({ id: "view", defaultValue: "list", onValueChange: chosen.listen })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".control")!, control.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".mark")!, control.indicator))
    for (const each of root.querySelectorAll<HTMLElement>(".item")) {
      const value = each.dataset.v!
      const options = () => ({ disabled: value === "board" })
      onTestFinished(bind(each, control.item(value, options)))
      onTestFinished(bind(each.querySelector("input")!, control.itemInput(value, options)))
    }
    const agent = createAgent({ root })
    const [read] = agent.snapshot()
    expect(agent.snapshot()).toHaveLength(1)
    expect(read).toMatchObject({
      component: "radio-group",
      label: "View",
      value: "List",
      items: [
        { value: "List", label: "List" },
        { value: "Grid", label: "Grid" },
        { value: "Board", label: "Board" },
      ],
      actions: ["setValue"],
    })
    const done = await agent.act({ steps: [{ ref: "View", action: "setValue", args: ["Grid"] }] })
    expect(done.steps[0]!.now?.value).toBe("Grid")
    expect(chosen.calls.at(-1)).toMatchObject({ value: "grid", source: "agent" })
    // A disabled item is not chosen for an agent, as it is not for a person.
    await agent.act({ steps: [{ ref: "View", action: "setValue", args: ["Board"] }] })
    expect(control.value.peek()).toBe("grid")
    expect(chosen.calls.map((each) => each.value)).toEqual(["grid"])
  })

  it("sets a slider at once through its thumb's input, and names the thumb as its slider", async () => {
    const root = mount(`
      <div class="slider" aria-label="Retention">
        <div class="control"><div class="thumb"><input class="input" /></div></div>
      </div>`)
    const turned = recorder<number | number[]>()
    const slider = createSlider(
      signal({
        id: "rt",
        defaultValue: 30,
        min: 7,
        max: 365,
        step: 5,
        onValueChange: turned.listen,
      })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".slider")!, slider.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".control")!, slider.control))
    onTestFinished(bind(root.querySelector<HTMLElement>(".thumb")!, slider.thumb(0)))
    onTestFinished(bind(root.querySelector<HTMLElement>(".input")!, slider.thumbInput(0)))
    const agent = createAgent({ root })
    expect(agent.snapshot()[0]).toMatchObject({ component: "slider", label: "Retention" })
    expect(root.querySelector(".thumb")!.getAttribute("aria-label")).toBe("Retention")
    const done = await agent.act({
      steps: [{ ref: "Retention", action: "setValue", args: [92] }],
    })
    expect(done.ok).toBe(true)
    expect(done.steps[0]!.now?.value).toBe(92)
    // One change, not sixty-two keys.
    expect(turned.calls).toHaveLength(1)
    expect(turned.calls[0]).toMatchObject({ value: 92, source: "agent" })
    // A value its step does not hold is said, with what it holds, and the change is kept.
    const off = await agent.act({ steps: [{ ref: "Retention", action: "setValue", args: [93] }] })
    expect(off.ok).toBe(false)
    expect(off.error).toContain("It holds")
    expect(off.steps[0]!.now?.value).not.toBe(93)
  })

  it("hides whatever is inside a secret mark, of any kind", async () => {
    const root = mount(`
      <div data-agent-secret>
        <button role="combobox" aria-label="Customer" aria-expanded="true" aria-controls="cust">Acme Ltd</button>
        <div id="cust" role="listbox"><div role="option">Acme Ltd</div></div>
        <button role="switch" aria-checked="true" aria-label="On probation"></button>
        <div role="slider" aria-label="Salary" aria-valuenow="70" aria-valuemin="0" aria-valuemax="100"></div>
        <input aria-label="Notes" value="private" />
      </div>
      <input aria-label="Open" value="public" />`)
    const read = Object.fromEntries(
      createAgent({ root })
        .snapshot()
        .map((each) => [each.label, each])
    )
    expect(read["Customer"]!.value).toBe("[redacted]")
    expect(read["Customer"]!.items).toBeUndefined()
    expect(read["On probation"]!.checked).toBeUndefined()
    expect(read["Salary"]!.value).toBe("[redacted]")
    expect(read["Notes"]!.value).toBe("[redacted]")
    expect(read["Open"]!.value).toBe("public")
    expect(JSON.stringify(read)).not.toContain("Acme")
    // And a change over what was not read is not put back as the word "redacted".
    const agent = createAgent({ root })
    await agent.act({ steps: [{ ref: "Notes", action: "setValue", args: ["new"] }] })
    expect((await agent.undo()).ok).toBe(false)
    expect(root.querySelector<HTMLInputElement>('[aria-label="Notes"]')!.value).toBe("new")
  })

  it("sets a secret field that holds a value, says it took, and returns neither value", async () => {
    const root = mount(`
      <div data-agent-secret><input aria-label="Token" value="old-token" /></div>
      <input type="password" aria-label="Password" value="old-password" />`)
    const agent = createAgent({ root })
    const result = await agent.act({
      steps: [
        { ref: "Token", action: "setValue", args: ["new-token"] },
        { ref: "Password", action: "setValue", args: ["new-password"] },
      ],
    })
    expect(result.error).toBeUndefined()
    expect(result.ok).toBe(true)
    expect(root.querySelector<HTMLInputElement>('[aria-label="Token"]')!.value).toBe("new-token")
    expect(root.querySelector<HTMLInputElement>('[aria-label="Password"]')!.value).toBe(
      "new-password"
    )
    expect(result.steps.map((each) => each.now?.value)).toEqual(["[redacted]", "[redacted]"])
    // What the page held is read nowhere; what was set is only in the step the agent wrote.
    const read = JSON.stringify([result, agent.snapshot()])
    for (const value of ["new-token", "new-password"]) expect(read).not.toContain(value)
    const all = JSON.stringify([result, agent.history(), agent.snapshot()])
    for (const value of ["old-token", "old-password"]) expect(all).not.toContain(value)
    // Each is a change, said without its value; undo cannot put back what it never read.
    expect(agent.history().map((each) => each.text)).toEqual([
      "The agent changed Token",
      "The agent changed Password",
    ])
    expect((await agent.undo()).ok).toBe(false)
    expect(root.querySelector<HTMLInputElement>('[aria-label="Password"]')!.value).toBe(
      "new-password"
    )
  })

  it("lists no choices of a secret control when asked for them, and opens nothing", async () => {
    const root = mount(`
      <div data-agent-secret>
        <button class="customer" aria-label="Secret customer"><span class="shown">Acme Ltd</span></button>
        <div role="radiogroup" aria-label="Tier">
          <button role="radio" aria-checked="true">Gold</button><button role="radio" aria-checked="false">Lead</button>
        </div>
        <div role="tablist" aria-label="Ledger">
          <button role="tab" aria-selected="true">Payroll</button><button role="tab" aria-selected="false">Bonuses</button>
        </div>
        <div role="listbox" aria-label="Debtors"><div role="option" aria-selected="true">Initech</div></div>
        <div role="tree" aria-label="Accounts"><div role="treeitem" aria-selected="true">Umbrella</div></div>
        <button role="combobox" aria-label="Partner" aria-expanded="true" aria-controls="partners">Hooli</button>
        <div id="partners" role="listbox"><div role="option">Hooli</div></div>
      </div>
      <div class="positioner"><div class="popup">
        <div class="option" data-v="acme">Acme Ltd</div><div class="option" data-v="globex">Globex</div>
      </div></div>`)
    const opened: boolean[] = []
    const select = createSelect(
      signal<SelectProps<string>>({
        id: "secret-select",
        defaultValue: "acme",
        onOpenChange: (open) => void opened.push(open),
      })
    )
    onTestFinished(select.mount())
    onTestFinished(bind(root.querySelector<HTMLElement>(".customer")!, select.trigger))
    onTestFinished(bind(root.querySelector<HTMLElement>(".shown")!, select.valuePart))
    for (const each of root.querySelectorAll<HTMLElement>(".option"))
      onTestFinished(bind(each, select.item(each.dataset.v!)))
    onTestFinished(bind(root.querySelector<HTMLElement>(".positioner")!, select.positioner))
    onTestFinished(bind(root.querySelector<HTMLElement>(".popup")!, select.popup))
    const agent = createAgent({ root })
    for (const name of ["Secret customer", "Tier", "Ledger", "Debtors", "Accounts", "Partner"]) {
      const [found] = await agent.query({ within: name })
      expect(found!.label).toBe(name)
      expect(found!.items).toBeUndefined()
      expect(found!.actions.length).toBeGreaterThan(0)
      const text = JSON.stringify(found)
      for (const word of [
        "Acme",
        "Globex",
        "Gold",
        "Lead",
        "Payroll",
        "Initech",
        "Umbrella",
        "Hooli",
      ])
        expect(text).not.toContain(word)
    }
    expect(opened).toEqual([])
    expect(select.open.peek()).toBe(false)
  })

  it("reads no name from what a secret or hidden mark holds", async () => {
    const root = mount(`
      <span id="who" data-agent-secret>Jane Doe</span>
      <div data-agent-hidden><span id="code">Internal code 7</span></div>
      <span id="for">Salary of</span>
      <span id="account">Account <span data-agent-secret>4242</span></span>
      <button role="switch" aria-checked="false" aria-labelledby="who"></button>
      <input class="internal" aria-labelledby="code" />
      <div role="slider" aria-labelledby="for who" aria-valuenow="5" aria-valuemin="0" aria-valuemax="9"></div>
      <button role="checkbox" aria-checked="false" aria-labelledby="account"></button>
      <div role="listbox" aria-labelledby="who"><div role="option">One</div></div>
      <label for="iban">IBAN of <span data-agent-secret>Jane Doe</span></label><input id="iban" />
      <label>Card <span data-agent-secret>4242 4242</span><input class="card" /></label>
      <button>Pay <span data-agent-secret>4,200 euros</span></button>
      <div class="row"><span data-agent-secret>Jane Doe</span><button aria-label="Approve"></button></div>
      <div data-agent-secret>
        <span id="tier">Tier</span>
        <div role="radiogroup" aria-labelledby="tier"><button role="radio" aria-checked="true">Gold</button></div>
        <button role="combobox" aria-expanded="false">Acme Ltd</button>
      </div>`)
    const agent = createAgent({ root })
    expect(agent.snapshot().map((each) => each.label)).toEqual([
      undefined,
      undefined,
      "Salary of",
      "Account",
      undefined,
      "IBAN of",
      "Card",
      "Pay",
      "Approve",
      // A control inside the mark keeps the name it is given there; what it shows is its value.
      "Tier",
      undefined,
    ])
    const text = JSON.stringify(agent.snapshot())
    for (const word of ["Jane", "Internal", "4242", "4,200", "Acme"])
      expect(text).not.toContain(word)
    // Nor is a control found by what a mark beside it or naming it says.
    for (const ref of ["Jane Doe", "4242", "Internal code 7"]) {
      const done = await agent.act({ steps: [{ ref, action: "press" }] })
      expect(done.ok).toBe(false)
      expect(done.error).toContain("Nothing is called")
    }
  })

  it("refuses a step that names nothing", async () => {
    const root = mount(`<button class="bare"></button><button>Save</button>`)
    let pressed = 0
    root.querySelector(".bare")!.addEventListener("click", () => pressed++)
    const agent = createAgent({ root })
    for (const ref of ["", "   "]) {
      const done = await agent.act({ steps: [{ ref, action: "press" }] })
      expect(done.ok).toBe(false)
      expect(done.error).toContain("by its ref or its label")
    }
    expect(pressed).toBe(0)
    // By its ref it is still reached.
    const bare = agent.snapshot().find((each) => each.label === undefined)!
    expect((await agent.act({ steps: [{ ref: bare.ref, action: "press" }] })).ok).toBe(true)
    expect(pressed).toBe(1)
  })

  it("sees what a narrowed root opened, drawn outside it and over it", async () => {
    const all = mount(`
      <div class="root" inert>
        <input aria-label="Project name" value="Apollo" />
        <button aria-haspopup="dialog" aria-expanded="true" aria-controls="confirm">Delete</button>
        <button aria-expanded="false" aria-controls="other">More</button>
      </div>
      <div id="confirm" role="dialog" aria-label="Delete the project?">
        <button>Cancel</button>
        <button aria-expanded="true" aria-controls="why">Reason</button>
      </div>
      <div id="why" role="menu"><div role="menuitem">Not needed</div></div>
      <div id="other" role="dialog" aria-label="Someone else's"><button>Theirs</button></div>
      <button>Outside</button>`)
    const agent = createAgent({ root: all.querySelector(".root")! })
    const seen = agent.snapshot().map((each) => each.label)
    // The form under the modal dialog is inert, as it is for a person.
    expect(seen).toEqual(["Delete the project?", "Cancel", "Reason", "Not needed"])
    const heard: string[] = []
    onTestFinished(
      agent.subscribe((changed) => heard.push(...changed.map((each) => String(each.label))))
    )
    all.querySelector("#confirm button")!.setAttribute("disabled", "")
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(heard).toContain("Cancel")
  })

  it("is not a fault to mark a page for an agent", () => {
    const root = mount(`
      <div data-agent-secret><button data-agent-confirm="Deletes it">Delete</button></div>
      <div data-agent-hidden></div><div data-mine></div>`)
    expect(faults(root)).toEqual([expect.stringContaining("data-mine")])
  })
})

const wait = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms))

describe("the agent bridge, beside a person", () => {
  it("says of each change which state, from what, to what, and who made it", async () => {
    const { agent, find, toggled } = page()
    const heard: AgentEvent[] = []
    onTestFinished(agent.subscribe((_changed, changes) => void heard.push(...changes)))
    await agent.act({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect(heard.at(-1)).toMatchObject({
      label: "Notifications",
      key: "checked",
      value: true,
      previous: false,
      source: "agent",
      reason: "press",
    })
    // A person's press on the same switch: the part says what made it.
    find(".switch").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" })
    )
    find(".switch").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
    await wait()
    expect(heard.at(-1)).toMatchObject({ key: "checked", value: false, source: "mouse" })
    // And the switch's own callback: the press, not the hidden input's change, made it.
    expect(toggled.calls.at(-1)).toMatchObject({ value: false, source: "mouse" })
    // A control of no library, changed by the page's own code.
    const plainBox = document.createElement("button")
    plainBox.setAttribute("aria-pressed", "false")
    plainBox.setAttribute("aria-label", "Bold")
    find(".more").after(plainBox)
    await wait()
    plainBox.setAttribute("aria-pressed", "true")
    await wait()
    expect(heard.at(-1)).toMatchObject({ label: "Bold", key: "checked", source: "programmatic" })
    // What is not read back is never told.
    expect(JSON.stringify(heard)).not.toContain("hunter2")
  })

  it("keeps a person's changes beside its own, each as a sentence, typing as one", async () => {
    const { agent, find } = page()
    onTestFinished(agent.record())
    await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] })
    const name = find<HTMLInputElement>("#name")
    for (const text of ["Atlas ", "Atlas V"]) {
      name.dispatchEvent(new KeyboardEvent("keydown", { key: "V", bubbles: true }))
      name.value = text
      name.dispatchEvent(new InputEvent("input", { bubbles: true }))
      await wait(50)
    }
    find(".switch").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
    await wait()
    expect(agent.history().map((each) => [each.source, each.text])).toEqual([
      ["agent", 'The agent set Project name to "Atlas"'],
      ["keyboard", 'A person set Project name to "Atlas V"'],
      ["mouse", "A person turned Notifications on"],
    ])
  })

  it("takes back what one source did and leaves what someone else changed since", async () => {
    const { agent, find } = page()
    onTestFinished(agent.record())
    await agent.act({
      steps: [
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "Notifications", action: "setChecked", args: [true] },
      ],
    })
    // A person goes on from the agent's name.
    const name = find<HTMLInputElement>("#name")
    name.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }))
    name.value = "Atlas 2"
    name.dispatchEvent(new InputEvent("input", { bubbles: true }))
    await wait()
    const back = await agent.undoSource("agent")
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    // The person's text is not undone with the agent's.
    expect(name.value).toBe("Atlas 2")
    expect(back.ok).toBe(false)
    expect(back.error).toContain("Project name")
    expect(agent.history().map((each) => each.undone)).toEqual([false, true, false])
  })

  it("asks the policy about a step that takes a change back, naming the change", async () => {
    const { root, find } = page()
    const asked: AgentAction[] = []
    // Deny by default: what the agent may do, by label and action.
    const listed = new Set(["Notifications: toggle"])
    const strict = createAgent({
      root,
      allow(action) {
        asked.push(action)
        return listed.has(`${action.label}: ${action.action}`)
      },
    })
    const toggle = { steps: [{ ref: "Notifications", action: "toggle" }] }
    expect((await strict.act(toggle)).ok).toBe(true)
    expect(asked[0]!.undoes).toBeUndefined()
    // The way back is the step that restores the old value, which the list does not hold.
    const refused = await strict.undo()
    expect(refused.ok).toBe(false)
    // Named as a person knows it, though the bridge asks by its ref.
    expect(refused.error).toBe("Step 1 (Notifications): Refused")
    expect(find(".switch").getAttribute("aria-checked")).toBe("true")
    const back = asked.at(-1)!
    expect(back.action).toBe("setChecked")
    expect(back.args).toEqual([false])
    expect(back.undoes).toMatchObject({
      ref: back.ref,
      action: "toggle",
      source: "agent",
      text: "The agent turned Notifications on",
    })
    expect((await strict.undoSource("agent")).ok).toBe(false)

    // A policy that judges a step taking a change back by the change it reverses.
    const judged = createAgent({
      root,
      allow: (action) => listed.has(`${action.label}: ${(action.undoes ?? action).action}`),
    })
    expect((await judged.act(toggle)).ok).toBe(true)
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    expect((await judged.undo()).ok).toBe(true)
    expect(find(".switch").getAttribute("aria-checked")).toBe("true")
    await judged.redo()
    expect((await judged.undoSource("agent")).ok).toBe(true)
    expect(find(".switch").getAttribute("aria-checked")).toBe("true")
  })

  it("goes to any point of what was done, back and forward", async () => {
    const { agent, find } = page()
    await agent.act({
      steps: [
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "Notifications", action: "setChecked", args: [true] },
        { ref: "Project name", action: "setValue", args: ["Borealis"] },
      ],
    })
    const name = find<HTMLInputElement>("#name")
    expect((await agent.seek(1)).ok).toBe(true)
    expect(name.value).toBe("Atlas")
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    expect((await agent.seek(0)).ok).toBe(true)
    expect(name.value).toBe("Apollo")
    expect((await agent.seek(3)).ok).toBe(true)
    expect(name.value).toBe("Borealis")
    expect(find(".switch").getAttribute("aria-checked")).toBe("true")
    expect(agent.history().every((each) => !each.undone)).toBe(true)
  })

  it("keeps a step that takes many events once while recording, and takes it back", async () => {
    const root = mount(`<div class="control"><div class="thumb" aria-label="Volume"></div></div>`)
    // A caller who holds the value and hands it back a moment later, as a framework does: the
    // slider has no input in its thumb, so the step moves it by its keys, waiting for each.
    const props = signal({
      id: "held",
      step: 10,
      value: 20,
      onValueChange: (value: number | number[]) =>
        void setTimeout(() => props.set({ ...props.peek(), value: value as number }), 40),
    })
    const slider = createSlider(props)
    onTestFinished(bind(root.querySelector<HTMLElement>(".control")!, slider.control))
    onTestFinished(bind(root.querySelector<HTMLElement>(".thumb")!, slider.thumb(0)))
    const agent = createAgent({ root })
    onTestFinished(agent.record())
    const volume = () => root.querySelector(".thumb")!.getAttribute("aria-valuenow")
    await agent.act({ steps: [{ ref: "Volume", action: "setValue", args: [50] }] })
    await agent.act({ steps: [{ ref: "Volume", action: "setValue", args: [80] }] })
    await wait()
    expect(volume()).toBe("80")
    expect(agent.history().map((each) => [each.source, each.text])).toEqual([
      ["agent", "The agent set Volume to 50"],
      ["agent", "The agent set Volume to 80"],
    ])
    expect((await agent.undo()).ok).toBe(true)
    await wait()
    expect(volume()).toBe("50")
    expect(agent.history().map((each) => each.undone)).toEqual([false, true])
    expect((await agent.seek(0)).ok).toBe(true)
    await wait()
    expect(volume()).toBe("20")
    expect(agent.history()).toHaveLength(2)
    expect(agent.history().every((each) => each.undone)).toBe(true)
  })

  it("shows a suggestion in the controls, and takes it back or keeps it", async () => {
    const { agent, find } = page()
    const steps = [
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
      { ref: "Notifications", action: "toggle" },
    ]
    const shown = await agent.stage({ steps })
    expect(shown.ok).toBe(true)
    expect(shown.applied.map((each) => each.text)).toEqual([
      'The agent set Project name to "Atlas"',
      "The agent turned Notifications on",
    ])
    expect(find<HTMLInputElement>("#name").value).toBe("Atlas")
    expect(agent.history()).toHaveLength(0)
    expect((await shown.revert()).ok).toBe(true)
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
    expect(find(".switch").getAttribute("aria-checked")).toBe("false")
    expect((await shown.revert()).ok).toBe(false)
    const kept = await agent.stage({ steps })
    kept.keep()
    expect(agent.history()).toHaveLength(2)
  })

  it("finds a control by a word of its label, by the text of its row, by a choice, by its kind", async () => {
    const root = mount(`
      <label for="pn">Project name</label><input id="pn" value="Apollo" />
      <div class="row"><span>Weekly digest</span><button role="switch" aria-checked="false"></button></div>
      <div role="radiogroup" aria-label="Plan">
        <button role="radio" aria-checked="true" aria-label="Free"></button>
        <button role="radio" aria-checked="false" aria-label="Pro"></button>
      </div>
      <button>Save changes</button><button>Save draft</button>`)
    const radios = root.querySelectorAll('[role="radio"]')
    for (const each of radios) {
      each.addEventListener("click", () => {
        for (const other of radios) other.setAttribute("aria-checked", String(other === each))
      })
    }
    const toggle = root.querySelector('[role="switch"]')!
    toggle.addEventListener("click", () => toggle.setAttribute("aria-checked", "true"))
    const agent = createAgent({ root })
    const run = (ref: string, action: string, args?: unknown[]) =>
      agent.act({ steps: [{ ref, action, ...(args ? { args } : {}) }] })
    expect((await run("name", "setValue", ["Atlas"])).ok).toBe(true)
    expect(root.querySelector<HTMLInputElement>("#pn")!.value).toBe("Atlas")
    expect((await run("Weekly digest", "toggle")).steps[0]!.now?.checked).toBe(true)
    expect((await run("Pro", "press")).steps[0]!.now?.value).toBe("Pro")
    expect((await run("the input", "clear")).ok).toBe(true)
    // A word two controls share is said with both, never guessed.
    const both = await run("Save", "press")
    expect(both.ok).toBe(false)
    expect(both.error).toMatch(
      /names 2 components: c\d+ \(button "Save changes"\), c\d+ \(button "Save draft"\)/
    )
  })

  it("opens a closed menu to press an item of it, and closes the ones it is not in", async () => {
    const root = mount(`
      <button id="file" aria-haspopup="menu" aria-expanded="false" aria-controls="file-menu">File</button>
      <div id="file-menu" role="menu" hidden><div role="menuitem">Open</div></div>
      <button id="edit" aria-haspopup="menu" aria-expanded="false" aria-controls="edit-menu">Edit</button>
      <div id="edit-menu" role="menu" hidden><div role="menuitem">Rename</div></div>`)
    const pressed: string[] = []
    for (const name of ["file", "edit"]) {
      const trigger = root.querySelector(`#${name}`)!
      const menu = root.querySelector<HTMLElement>(`#${name}-menu`)!
      const set = (open: boolean) => {
        trigger.setAttribute("aria-expanded", String(open))
        menu.hidden = !open
      }
      trigger.addEventListener("click", () => set(menu.hidden === true))
      root.addEventListener("keydown", (event) => {
        if ((event as KeyboardEvent).key === "Escape") set(false)
      })
      menu.addEventListener("click", (event) => {
        pressed.push(textOfItem(event.target))
        set(false)
      })
    }
    const opened: string[] = []
    const agent = createAgent({
      root,
      allow: (action) => {
        if (action.action === "open") opened.push(String(action.label))
        return true
      },
    })
    const done = await agent.act({ steps: [{ ref: "Rename", action: "press" }] })
    expect(done.ok).toBe(true)
    expect(pressed).toEqual(["Rename"])
    expect(opened).toEqual(["File", "Edit"])
    expect(root.querySelector("#file")!.getAttribute("aria-expanded")).toBe("false")
    expect((await agent.act({ steps: [{ ref: "Delete", action: "press" }] })).error).toContain(
      'Nothing is called "Delete"'
    )
  })

  it("says what a step opened, what came and what went, and keeps a ref through a redraw", async () => {
    const root = mount(`
      <button class="opener" aria-expanded="false" aria-controls="dlg">Settings</button>
      <span class="place"></span>`)
    const opener = root.querySelector(".opener")!
    const place = root.querySelector(".place")!
    opener.addEventListener("click", () => {
      const open = opener.getAttribute("aria-expanded") !== "true"
      opener.setAttribute("aria-expanded", String(open))
      place.innerHTML = open
        ? '<div id="dlg" role="dialog" aria-label="Settings panel"><input aria-label="Name" /></div>'
        : ""
    })
    const agent = createAgent({ root })
    const first = await agent.act({ steps: [{ ref: "Settings", action: "open" }] })
    expect(first.steps[0]!.opened).toEqual([
      { ref: expect.any(String), component: "dialog", label: "Settings panel" },
    ])
    expect(first.steps[0]!.appeared).toEqual([
      { ref: expect.any(String), component: "input", label: "Name" },
    ])
    const ref = first.steps[0]!.appeared![0]!.ref
    const closed = await agent.act({ steps: [{ ref: "Settings", action: "close" }] })
    expect(closed.steps[0]!.gone?.map((each) => each.label)).toEqual(["Settings panel", "Name"])
    // Drawn again on new elements: the input is asked for by the ref it had.
    await agent.act({ steps: [{ ref: "Settings", action: "open" }] })
    expect((await agent.act({ steps: [{ ref, action: "setValue", args: ["x"] }] })).ok).toBe(true)
    expect(root.querySelector<HTMLInputElement>("#dlg input")!.value).toBe("x")
  })

  it("stops at a signal, gives up on an answer that does not come, and checks what it is given", async () => {
    const root = mount(`
      <button role="switch" aria-checked="false" aria-label="Alerts"></button>
      <input type="number" aria-label="Seats" value="3" />`)
    const stopper = new AbortController()
    const slow = createAgent({ root, allow: () => new Promise<boolean>(() => {}), timeout: 60 })
    const late = await slow.act({ steps: [{ ref: "Alerts", action: "toggle" }] })
    expect(late.error).toContain("No answer")
    const waiting = createAgent({ root, allow: () => new Promise<boolean>(() => {}) })
    setTimeout(() => stopper.abort(), 30)
    const stopped = await waiting.act({
      steps: [{ ref: "Alerts", action: "toggle" }],
      signal: stopper.signal,
    })
    expect(stopped.error).toContain("Stopped")
    const agent = createAgent({ root })
    const wrong = await agent.act({
      steps: [{ ref: "Alerts", action: "setChecked", args: ["yes"] }],
    })
    expect(wrong.error).toContain("true or false")
    const text = await agent.act({ steps: [{ ref: "Seats", action: "setValue", args: ["many"] }] })
    expect(text.error).toContain("is not a number")
    expect(root.querySelector<HTMLInputElement>("input")!.value).toBe("3")
  })

  it("stops at a signal aborted before the wait for an answer begins", async () => {
    const root = mount(`
      <div data-agent-confirm="Resets every setting"><button>Reset settings</button></div>`)
    let pressed = 0
    root.querySelector("button")!.addEventListener("click", () => pressed++)
    const step = { ref: "Reset settings", action: "press" }
    // Stop pressed as the question opened, the page's own dialog still open.
    const asking = new AbortController()
    const asked = createAgent({
      root,
      confirm: () => {
        asking.abort()
        return new Promise<boolean>(() => {})
      },
    })
    const inConfirm = await asked.act({ steps: [step], signal: asking.signal })
    expect(inConfirm.error).toBe("Step 1 (Reset settings): Stopped")
    // A policy that stops the turn itself.
    const policy = new AbortController()
    const allowing = createAgent({
      root,
      allow: () => {
        policy.abort()
        return new Promise<boolean>(() => {})
      },
      confirm: () => true,
    })
    const inAllow = await allowing.act({ steps: [step], signal: policy.signal })
    expect(inAllow.error).toBe("Step 1 (Reset settings): Stopped")
    // An answer given at once after Stop is not taken either.
    const late = new AbortController()
    const answered = createAgent({
      root,
      confirm: () => {
        late.abort()
        return true
      },
    })
    const atOnce = await answered.act({ steps: [step], signal: late.signal })
    expect(atOnce.error).toBe("Step 1 (Reset settings): Stopped")
    expect(pressed).toBe(0)
  })

  it("caps a snapshot and says how many more there are", () => {
    const root = mount(
      Array.from({ length: 12 }, (_each, at) => `<button>B${at}</button>`).join("")
    )
    const list = createAgent({ root, limit: 5 }).snapshot()
    expect(list).toHaveLength(6)
    expect(list.at(-1)).toMatchObject({ ref: "more", component: "more", actions: [] })
    expect(list.at(-1)!.label).toContain("7 more")
  })

  it("reads a list of several choices, and sets them", async () => {
    const root = mount(`
      <div role="listbox" aria-label="Toppings" aria-multiselectable="true">
        <div role="option" aria-selected="true">Basil</div>
        <div role="option" aria-selected="false">Olives</div>
        <div role="option" aria-selected="false">Capers</div>
      </div>`)
    for (const each of root.querySelectorAll('[role="option"]')) {
      each.addEventListener("click", () =>
        each.setAttribute("aria-selected", String(each.getAttribute("aria-selected") !== "true"))
      )
    }
    const agent = createAgent({ root })
    expect(agent.snapshot()).toEqual([
      expect.objectContaining({ component: "listbox", label: "Toppings", values: ["Basil"] }),
    ])
    const done = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Olives", "Capers"]] }],
    })
    expect(done.steps[0]!.now?.values).toEqual(["Olives", "Capers"])
    expect((await agent.undo()).steps[0]!.now?.values).toEqual(["Basil"])
    // A choice it does not have is said, beside one it has, and nothing is pressed.
    const none = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Olives", "Anchovies"]] }],
    })
    expect(none.error).toBe('Step 1 (Toppings): It has no choice "Anchovies"')
    expect(agent.snapshot()[0]!.values).toEqual(["Basil"])
  })

  it("reads and uses a kind of component of your own", async () => {
    const root = mount(`
      <div class="rating" aria-label="Stars" data-value="2">
        <button>1</button><button>2</button><button>3</button>
      </div>`)
    const rating = root.querySelector<HTMLElement>(".rating")!
    for (const each of rating.querySelectorAll("button"))
      each.addEventListener("click", () => (rating.dataset.value = each.textContent))
    const kind: AgentKind = {
      component: "rating",
      selector: ".rating",
      read: (element) => ({
        value: Number((element as HTMLElement).dataset.value),
        min: 1,
        max: 3,
        actions: ["setValue"],
      }),
      perform(element, _action, [value]) {
        const star = [...element.querySelectorAll("button")].find(
          (each) => each.textContent === String(value)
        )
        if (!star) return `It has no ${String(value)}`
        star.click()
      },
    }
    const agent = createAgent({ root, kinds: [kind] })
    // Its own buttons are its own: one component, not four.
    expect(agent.snapshot()).toEqual([
      expect.objectContaining({ component: "rating", label: "Stars", value: 2 }),
    ])
    const done = await agent.act({ steps: [{ ref: "Stars", action: "setValue", args: [3] }] })
    expect(done.steps[0]!.now?.value).toBe(3)
    expect(
      (await agent.act({ steps: [{ ref: "Stars", action: "setValue", args: [9] }] })).error
    ).toContain("It has no 9")
    expect((await agent.undo()).steps[0]!.now?.value).toBe(2)
  })
})

/** A select of several values drawn in plain DOM, as the select's own tests draw one. */
function toppings() {
  const root = mount(`
    <button class="trigger" aria-label="Toppings"><span class="shown"></span></button>
    <div class="positioner"><div class="popup">
      <div class="option" data-v="Basil">Basil</div>
      <div class="option" data-v="Olives">Olives</div>
      <div class="option" data-v="Capers">Capers</div>
    </div></div>
    <button>Order</button>`)
  const find = (name: string) => root.querySelector<HTMLElement>(name)!
  const heard = recorder<string[]>()
  const made = createSelect(
    signal<SelectProps<string>>({
      id: "tp",
      multiple: true,
      defaultValues: ["Basil"],
      onValuesChange: heard.listen,
    })
  )
  const shown = find(".shown")
  onTestFinished(made.mount())
  onTestFinished(bind(find(".trigger"), made.trigger))
  onTestFinished(bind(shown, made.valuePart))
  onTestFinished(effect(() => void (shown.textContent = made.label.get() ?? "")))
  for (const each of root.querySelectorAll<HTMLElement>(".option"))
    onTestFinished(bind(each, made.item(each.dataset.v!)))
  onTestFinished(bind(find(".positioner"), made.positioner))
  onTestFinished(bind(find(".popup"), made.popup))
  return { root, made, heard }
}

/**
 * A data grid of wood: a header's row (Name and Price, both sortable unless told), and Ash, Elm
 * (disabled) and Oak, each with a button in a cell of its own.
 */
function shelf(given: Partial<DataGridProps<string>> = {}, sorting = true) {
  const root = mount(`
    <table class="grid" aria-label="Wood">
      <thead class="head"><tr class="head-row"><th class="h-name">Name</th><th class="h-price">Price</th><th class="h-buy"></th></tr></thead>
      <tbody class="body">
        <tr data-v="ash"><td>Ash</td><td>3</td><td><button aria-label="Order ash">Buy</button></td></tr>
        <tr data-v="elm"><td>Elm</td><td>5</td><td><button aria-label="Order elm">Buy</button></td></tr>
        <tr data-v="oak"><td>Oak</td><td>8</td><td><button aria-label="Order oak">Buy</button></td></tr>
      </tbody>
    </table>`)
  const find = (name: string) => root.querySelector<HTMLElement>(name)!
  const selected = recorder<string[]>()
  const sorted = recorder<DataGridSort>()
  const made = createDataGrid(
    signal<DataGridProps<string>>({
      id: "wood",
      onSelectedChange: selected.listen,
      onSortChange: sorted.listen,
      ...given,
    })
  )
  const stops = [
    bind(find(".grid"), made.root),
    bind(find(".head"), made.header),
    bind(find(".body"), made.body),
    bind(find(".head-row"), made.row().root),
    bind(
      find(".h-name"),
      made.columnHeader(() => ({ column: "name", sortable: sorting }))
    ),
    bind(
      find(".h-price"),
      made.columnHeader(() => ({ column: "price", sortable: sorting }))
    ),
    bind(find(".h-buy"), made.columnHeader()),
  ]
  for (const row of root.querySelectorAll<HTMLElement>("[data-v]")) {
    const value = row.dataset.v!
    stops.push(bind(row, made.row(value, () => ({ disabled: value === "elm" })).root))
    for (const cell of row.querySelectorAll<HTMLElement>("td")) stops.push(bind(cell, made.cell()))
  }
  onTestFinished(() => stops.forEach((stop) => stop()))
  return { root, made, selected, sorted }
}

/** A tree of files: Documents holds Work (which holds Report) and Letter; Notes is a leaf. */
function files(given: Partial<TreeProps<string>> = {}) {
  const root = mount(`
    <ul class="tree" aria-label="Files">
      <li data-v="docs"><span data-text>Documents</span>
        <ul data-group>
          <li data-v="work"><span data-text>Work</span>
            <ul data-group><li data-v="report"><span data-text>Report</span></li></ul>
          </li>
          <li data-v="letter"><span data-text>Letter</span></li>
        </ul>
      </li>
      <li data-v="notes"><span data-text>Notes</span></li>
    </ul>
    <button>Upload</button>`)
  const expanded = recorder<string[]>()
  const selected = recorder<string[]>()
  const made = createTree(
    signal<TreeProps<string>>({
      id: "files",
      onExpandedChange: expanded.listen,
      onSelectedChange: selected.listen,
      ...given,
    })
  )
  const branches = new Set(["docs", "work"])
  onTestFinished(bind(root.querySelector<HTMLElement>(".tree")!, made.root))
  for (const node of root.querySelectorAll<HTMLElement>("[data-v]")) {
    const value = node.dataset.v!
    const item = made.item(value, () => ({ branch: branches.has(value) }))
    onTestFinished(bind(node, item.root))
    onTestFinished(bind(node.querySelector<HTMLElement>(":scope > [data-text]")!, item.text))
    const group = node.querySelector<HTMLElement>(":scope > [data-group]")
    if (group) onTestFinished(bind(group, item.group))
    onTestFinished(item.mount())
  }
  onTestFinished(made.mount())
  return { root, made, expanded, selected }
}

/**
 * A sortable list of fruit, each item dragged by its handle, and its caller: it holds the order,
 * and moves an element where it is told a moment later, as a framework does.
 */
function orchard({ across = false, rtl = false }: { across?: boolean; rtl?: boolean } = {}) {
  const root = mount(`
    <div${rtl ? ' dir="rtl"' : ""}>
      <ul class="sortable" aria-label="Fruit">
        <li data-v="apple"><button aria-label="Move apple">=</button> Apple <button>Remove</button></li>
        <li data-v="banana"><button aria-label="Move banana">=</button> Banana <button>Remove</button></li>
        <li data-v="cherry"><button aria-label="Move cherry">=</button> Cherry <button>Remove</button></li>
      </ul>
      <div class="status"></div>
    </div>`)
  const list = root.querySelector<HTMLElement>(".sortable")!
  const moves: { move: SortableListMove; source: string }[] = []
  const made = createSortableList(
    signal({
      handle: true,
      orientation: across ? ("horizontal" as const) : ("vertical" as const),
      onMove(move: SortableListMove, details: { source: string }) {
        moves.push({ move, source: details.source })
        queueMicrotask(() => {
          const element = list.querySelector<HTMLElement>(`[data-v="${String(move.value)}"]`)!
          const rest = [...list.children].filter((each) => each !== element)
          list.insertBefore(element, rest[move.to] ?? null)
        })
      },
    })
  )
  onTestFinished(bind(list, made.list))
  onTestFinished(bind(root.querySelector<HTMLElement>(".status")!, made.status))
  for (const each of list.querySelectorAll<HTMLElement>("[data-v]")) {
    const item = made.item(() => ({ value: each.dataset.v }))
    onTestFinished(bind(each, item))
    onTestFinished(bind(each.querySelector<HTMLElement>("button")!, item.handle))
  }
  const order = () => [...list.children].map((each) => (each as HTMLElement).dataset.v)
  return { root, made, moves, order }
}

/** A date or a time field drawn in plain DOM: a span for each piece, its text as it changes. */
function pieces(made: DateField | TimeField, label: string) {
  const root = mount(
    `<div class="group" aria-label="${label}"></div><input class="hidden" /><button>Save</button>`
  )
  const group = root.querySelector<HTMLElement>(".group")!
  onTestFinished(bind(group, made.root))
  onTestFinished(bind(root.querySelector<HTMLElement>(".hidden")!, made.input))
  onTestFinished(made.mount())
  for (const segment of made.segments.peek()) {
    const span = document.createElement("span")
    group.append(span)
    const { part, text } = (
      made.segment as (each: typeof segment) => ReturnType<DateField["segment"]>
    )(segment)
    onTestFinished(bind(span, part))
    onTestFinished(effect(() => void (span.textContent = text.get())))
  }
  return root
}

/** A page with a modal dialog over it, which is in the page while it is mounted. */
function modal(html: string) {
  const root = mount(
    `<div class="under"><button class="opener">Settings</button>${html}</div><div class="over"></div>`
  )
  const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(name)!
  const made = createDialog(signal<DialogProps>({ id: "md" }))
  onTestFinished(bind(find(".opener"), made.trigger))
  let undo = () => {}
  const stop = effect(() => {
    const mounted = made.mounted.get()
    untracked(() => {
      undo()
      find(".over").innerHTML = mounted
        ? `<div class="popup" aria-label="Settings"><button class="done">Done</button></div>`
        : ""
      const undone = mounted
        ? [bind(find(".popup"), made.popup), bind(find(".done"), made.close)]
        : []
      undo = () => undone.forEach((each) => each())
    })
  })
  onTestFinished(() => {
    stop()
    undo()
  })
  onTestFinished(made.mount())
  const press = (name: string) =>
    find(name).dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
  /** The dialog opened by a person, and the page behind it hidden. */
  const open = async () => {
    press(".opener")
    await wait()
    expect(find(".under").hasAttribute("inert")).toBe(true)
  }
  const type = (name: string, text: string) => {
    const input = find<HTMLInputElement>(name)
    input.dispatchEvent(new KeyboardEvent("keydown", { key: text.at(-1)!, bubbles: true }))
    input.value = text
    input.dispatchEvent(new InputEvent("input", { bubbles: true }))
  }
  const agent = createAgent({ root })
  const said = () => agent.history().map((each) => [each.source, each.text])
  return { root, find, agent, press, open, type, said }
}

describe("the agent bridge, behind a modal", () => {
  const NAME = `<input id="name" aria-label="Project name" value="Apollo" />`
  const BOLD = `<button class="bold" aria-label="Bold" aria-pressed="false"></button>`
  const TREE = `<div class="tree" role="tree" aria-label="Files">
      <div role="treeitem" aria-level="1" aria-selected="true" aria-expanded="false">src
        <div role="group" hidden><div role="treeitem" aria-level="2" aria-selected="false">a.ts</div></div>
      </div>
      <div class="docs" role="treeitem" aria-level="1" aria-selected="false">docs</div>
    </div>`
  const GRID = `<div class="grid" role="grid" aria-label="Runs">
      <div role="row"><div role="columnheader" aria-sort="ascending">Name</div></div>
      <div role="row" aria-selected="true"><div role="gridcell">Build</div></div>
      <div role="row" aria-selected="false"><div role="gridcell">Test</div></div>
    </div>`

  it("keeps what a person changes as a modal closes, and leaves it as they left it", async () => {
    const { agent, find, open, press, type, said } = modal(NAME)
    onTestFinished(
      bind(find("#name"), createInput(signal({ onValueChange: recorder<string>().listen })).input)
    )
    onTestFinished(agent.record())
    await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] })
    await open()
    press(".done")
    // At once: the page was last compared with the dialog open over the field.
    type("#name", "Orion")
    await wait()
    expect(find(".under").hasAttribute("inert")).toBe(false)
    expect(said().at(-1)).toEqual(["keyboard", 'A person set Project name to "Orion"'])
    const back = await agent.undoSource("agent")
    expect(find<HTMLInputElement>("#name").value).toBe("Orion")
    expect(back.error).toContain("left: Project name")
  })

  it("leaves what a person changed when recording began with the modal open", async () => {
    const { agent, find, open, press, type } = modal(NAME)
    await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] })
    await open()
    onTestFinished(agent.record())
    press(".done")
    type("#name", "Orion")
    await wait()
    await agent.undoSource("agent")
    expect(find<HTMLInputElement>("#name").value).toBe("Orion")
  })

  it("keeps what the page changes behind a modal, once and as the page's", async () => {
    const { agent, find, open, press, said } = modal(BOLD)
    const heard: AgentEvent[] = []
    onTestFinished(agent.subscribe((_changed, changes) => void heard.push(...changes)))
    onTestFinished(agent.record())
    await open()
    find(".bold").setAttribute("aria-pressed", "true")
    await wait()
    // The page is compared again and again while the dialog is open, and as it closes.
    for (const at of ["1", "2"]) {
      find(".under").dataset.at = at
      await wait()
    }
    press(".done")
    await wait()
    expect(said()).toEqual([
      ["mouse", "A person opened Settings"],
      ["programmatic", "The page turned Bold on"],
      ["mouse", "A person closed Settings"],
    ])
    expect(heard.filter((each) => each.label === "Bold")).toEqual([
      expect.objectContaining({ key: "checked", value: true, source: "programmatic" }),
    ])
  })

  it("keeps the agent's own step once when what it opened hides the control", async () => {
    const { agent, find, press, said } = modal(BOLD)
    const bold = find(".bold")
    bold.addEventListener("click", () =>
      bold.setAttribute("aria-pressed", String(bold.getAttribute("aria-pressed") !== "true"))
    )
    onTestFinished(agent.record())
    await agent.act({
      steps: [
        { ref: "Bold", action: "setChecked", args: [true] },
        { ref: "Settings", action: "open" },
      ],
    })
    await wait()
    expect(find(".under").hasAttribute("inert")).toBe(true)
    expect(said()).toEqual([
      ["agent", "The agent turned Bold on"],
      ["agent", "The agent opened Settings"],
    ])
    press(".done")
    await wait()
    expect(said().slice(2)).toEqual([["mouse", "A person closed Settings"]])
    // The dialog a person closed since is left closed, and what came before it is taken back.
    const back = await agent.undoSource("agent")
    expect(back.error).toContain("left: Settings")
    expect(bold.getAttribute("aria-pressed")).toBe("false")
  })

  it("lists nothing a modal hides, though it keeps what changes there", async () => {
    const { agent, find, open, said } = modal(BOLD + GRID)
    onTestFinished(agent.record())
    const runs = agent.snapshot().find((each) => each.label === "Runs")!
    expect(runs.items).toHaveLength(2)
    await open()
    find(".bold").setAttribute("aria-pressed", "true")
    await wait()
    expect(said().at(-1)).toEqual(["programmatic", "The page turned Bold on"])
    expect(agent.snapshot().map((each) => each.label)).toEqual(["Settings", "Done"])
    expect(await agent.query({ text: "Bold" })).toEqual([])
    await expect(agent.query({ within: runs.ref })).rejects.toThrow("Runs is hidden now")
    const asked = await agent.act({ steps: [{ ref: "Bold", action: "toggle" }] })
    expect(asked.error).toContain('Nothing is called "Bold"')
    expect(find(".bold").getAttribute("aria-pressed")).toBe("true")
  })

  it("refuses a step on what a modal hides, though the agent held its ref", async () => {
    const { agent, find, open, press } = modal(NAME + BOLD + TREE)
    const heard = recorder<string>()
    onTestFinished(bind(find("#name"), createInput(signal({ onValueChange: heard.listen })).input))
    const ref = (label: string) => agent.snapshot().find((each) => each.label === label)!.ref
    const [name, tree] = [ref("Project name"), ref("Files")]
    await open()
    const result = await agent.act({
      steps: [
        { ref: name, action: "setValue", args: ["Atlas"] },
        { ref: tree, action: "setValue", args: ["docs"] },
        { ref: "Done", action: "press" },
      ],
      continueOnFailure: true,
    })
    expect(result.error).toBe(
      `Step 1 (${name}): Project name is hidden now: snapshot lists what is shown\n` +
        `Step 2 (${tree}): Files is hidden now: snapshot lists what is shown`
    )
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
    // A suggestion is an agent's step too.
    press(".opener")
    await wait()
    const staged = await agent.stage({
      steps: [{ ref: name, action: "setValue", args: ["Atlas"] }],
    })
    expect(staged.ok).toBe(false)
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
  })

  it("takes a step on what a modal hid once an earlier one has closed it", async () => {
    const { agent, find, open } = modal(BOLD)
    const bold = find(".bold")
    bold.addEventListener("click", () => bold.setAttribute("aria-pressed", "true"))
    const { ref } = agent.snapshot().find((each) => each.label === "Bold")!
    await open()
    const result = await agent.act({
      steps: [
        { ref: "Done", action: "press" },
        { ref, action: "toggle" },
      ],
    })
    expect(result.error).toBeUndefined()
    expect(bold.getAttribute("aria-pressed")).toBe("true")
  })

  it("closes a modal by what opened it, and not from under another", async () => {
    const { root, agent, find } = modal("")
    const { ref } = agent.snapshot().find((each) => each.label === "Settings")!
    await agent.act({ steps: [{ ref, action: "open" }] })
    expect(find(".under").hasAttribute("inert")).toBe(true)
    // Another one over it hides the dialog this one opened.
    find(".over").setAttribute("inert", "")
    const under = await agent.act({ steps: [{ ref, action: "close" }] })
    expect(under.error).toContain("Settings is hidden now")
    expect(root.querySelector(".popup")).not.toBeNull()
    find(".over").removeAttribute("inert")
    expect((await agent.act({ steps: [{ ref, action: "close" }] })).error).toBeUndefined()
    await wait()
    expect(find(".under").hasAttribute("inert")).toBe(false)
  })

  it("takes back a change to what a modal hides, for the page's own code", async () => {
    const { agent, find, open } = modal(BOLD)
    const bold = find(".bold")
    bold.addEventListener("click", () =>
      bold.setAttribute("aria-pressed", String(bold.getAttribute("aria-pressed") !== "true"))
    )
    await agent.act({ steps: [{ ref: "Bold", action: "setChecked", args: [true] }] })
    await open()
    expect((await agent.undo()).error).toBeUndefined()
    expect(bold.getAttribute("aria-pressed")).toBe("false")
    expect((await agent.redo()).error).toBeUndefined()
    expect(bold.getAttribute("aria-pressed")).toBe("true")
  })

  it("leaves alone what the page has marked since as not to be seen", async () => {
    const root = mount(`
      <div class="stop"><button aria-label="Stop">Stop</button></div>
      <div class="pick">
        <button aria-label="City" role="combobox" aria-haspopup="listbox"
          aria-expanded="true" aria-controls="cities">Oslo</button>
      </div>
      <div id="cities" role="listbox"><div role="option" aria-selected="true">Oslo</div></div>`)
    let pressed = 0
    for (const each of root.querySelectorAll("button"))
      each.addEventListener("click", () => pressed++)
    const agent = createAgent({ root })
    const refs = agent.snapshot().map((each) => each.ref)
    for (const each of root.querySelectorAll(".stop, .pick"))
      each.setAttribute("data-agent-hidden", "")
    for (const ref of refs) {
      expect((await agent.act({ steps: [{ ref, action: "press" }] })).error).toContain("is hidden")
      await expect(agent.query({ within: ref })).rejects.toThrow("is hidden now")
    }
    expect(refs).toHaveLength(2)
    expect(pressed).toBe(0)
  })

  it("says nothing of a control that a modal hid and that did not change", async () => {
    const { agent, find, open, press, said } = modal(NAME + BOLD + TREE + GRID)
    const heard: string[] = []
    const again = new Set<string | undefined>()
    onTestFinished(
      agent.subscribe((changed, changes) => {
        heard.push(...changes.map((each) => `${each.label} ${each.key}`))
        for (const each of changed) again.add(each.label)
      })
    )
    onTestFinished(agent.record())
    await open()
    find(".under").dataset.at = "1"
    await wait()
    again.clear()
    press(".done")
    await wait()
    expect(said().map(([, text]) => text)).toEqual([
      "A person opened Settings",
      "A person closed Settings",
    ])
    expect(heard).toEqual(["Settings open", "Settings open"])
    // Shown again, each is told, with no change of its own.
    expect([...again]).toEqual(["Settings", "Project name", "Bold", "Files", "Runs"])
    // A tree and a grid are read there as they are read shown: by their nodes and rows.
    await open()
    find(".docs").setAttribute("aria-selected", "true")
    find(".tree [aria-selected]").setAttribute("aria-selected", "false")
    const [build, test] = find(".grid").querySelectorAll("[aria-selected]")
    build!.setAttribute("aria-selected", "false")
    test!.setAttribute("aria-selected", "true")
    await wait()
    expect(said().slice(3)).toEqual([
      ["programmatic", 'The page set Files to "docs"'],
      ["programmatic", 'The page set Runs to "Test"'],
    ])
  })

  it("lets go of a control that leaves the page behind a modal", async () => {
    const STARS = `<div class="stars" data-stars="3" aria-label="Rating"></div>`
    const { root, find, open, press } = modal(BOLD + STARS)
    let reads: Element[] = []
    const agent = createAgent({
      root,
      kinds: [
        {
          component: "stars",
          selector: "[data-stars]",
          read(element) {
            reads.push(element)
            return { value: Number(element.getAttribute("data-stars")), actions: ["setValue"] }
          },
          perform: () => undefined,
        },
      ],
    })
    onTestFinished(agent.record())
    await open()
    const stars = find(".stars")
    /** Whether the bridge still reads an element when the page is compared. */
    const followed = async (element: Element, at: string) => {
      reads = []
      find(".under").dataset.at = at
      await wait()
      return reads.includes(element)
    }
    expect(await followed(stars, "1")).toBe(true)
    stars.remove()
    expect(await followed(stars, "2")).toBe(false)
    // One drawn anew by the same name, holding something else: it did not change.
    find(".under").insertAdjacentHTML("beforeend", STARS.replace("3", "5"))
    await wait()
    press(".done")
    await wait()
    expect(agent.snapshot().find((each) => each.label === "Rating")?.value).toBe(5)
    expect(agent.history().map((each) => each.text)).toEqual([
      "A person opened Settings",
      "A person closed Settings",
    ])
  })

  it("follows a control in a closed panel, and none the page has marked as not to be seen", async () => {
    const { agent, find, said } = modal(
      `<div class="panel">${BOLD}</div><div class="mine">${NAME}</div>`
    )
    onTestFinished(agent.record())
    find(".panel").hidden = true
    find(".mine").setAttribute("data-agent-hidden", "")
    await wait()
    find(".bold").setAttribute("aria-pressed", "true")
    find<HTMLInputElement>("#name").value = "Secret plan"
    await wait()
    find(".panel").hidden = false
    await wait()
    expect(said()).toEqual([["programmatic", "The page turned Bold on"]])
  })
})

describe("the agent bridge, on more kinds", () => {
  it("reads a select of several values once its list is read, and sets them", async () => {
    const { root, made, heard } = toppings()
    const agent = createAgent({ root })
    // Closed and never opened, its list is not in the page: what it holds is not known yet.
    const first = agent.snapshot().find((each) => each.label === "Toppings")!
    expect(first).toMatchObject({ component: "select", value: "Basil", open: false })
    expect(first.values).toBeUndefined()
    const done = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Olives", "Capers"]] }],
    })
    expect(done.error).toBe(undefined)
    expect(made.values.peek()).toEqual(["Olives", "Capers"])
    // Opened to be set, and closed again.
    expect(made.open.peek()).toBe(false)
    expect(done.steps[0]!.now).toMatchObject({ values: ["Olives", "Capers"], open: false })
    expect(heard.calls.map((each) => each.source)).toEqual(["agent", "agent", "agent"])
    // What it held as the step opened it is what is put back.
    expect(agent.history()[0]!.before.values).toEqual(["Basil"])
    expect((await agent.undo()).ok).toBe(true)
    expect(made.values.peek()).toEqual(["Basil"])
    expect(made.open.peek()).toBe(false)
    // Read by opening it, for an agent that never set it.
    const other = createAgent({ root })
    const [read] = await other.query({ within: "Toppings" })
    expect(read).toMatchObject({ values: ["Basil"], open: false })
    expect(read!.items!.map((each) => each.value)).toEqual(["Basil", "Olives", "Capers"])
    expect(other.snapshot().find((each) => each.label === "Toppings")!.values).toEqual(["Basil"])
    const none = await other.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Basil", "Mars"]] }],
    })
    expect(none.error).toBe('Step 1 (Toppings): It has no choice "Mars"')
    expect(made.open.peek()).toBe(false)
    expect(made.values.peek()).toEqual(["Basil"])
  })

  it("reads and sets a select of several values in plain markup, its list kept in the page", async () => {
    const root = mount(`
      <button role="combobox" aria-label="Days" aria-expanded="false" aria-controls="days">Mon</button>
      <div id="days" role="listbox" aria-multiselectable="true" hidden>
        <div role="option" aria-selected="true">Mon</div>
        <div role="option" aria-selected="false">Tue</div>
        <div role="option" aria-selected="false">Wed</div>
      </div>`)
    const trigger = root.querySelector<HTMLElement>('[role="combobox"]')!
    const list = root.querySelector<HTMLElement>("#days")!
    trigger.addEventListener("click", () => {
      list.hidden = !list.hidden
      trigger.setAttribute("aria-expanded", String(!list.hidden))
    })
    for (const each of list.querySelectorAll('[role="option"]')) {
      each.addEventListener("click", () => {
        each.setAttribute("aria-selected", String(each.getAttribute("aria-selected") !== "true"))
        trigger.textContent = [...list.querySelectorAll('[aria-selected="true"]')]
          .map((option) => option.textContent)
          .join(", ")
      })
    }
    const agent = createAgent({ root })
    expect(agent.snapshot()).toEqual([
      expect.objectContaining({ component: "select", label: "Days", values: ["Mon"] }),
    ])
    const done = await agent.act({
      steps: [{ ref: "Days", action: "setValue", args: [["Tue", "Wed"]] }],
    })
    expect(done.steps[0]!.now).toMatchObject({ value: "Tue, Wed", values: ["Tue", "Wed"] })
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect((await agent.undo()).steps[0]!.now?.values).toEqual(["Mon"])
  })

  it("keeps a select of one value as it was, and says it holds one", async () => {
    const { agent, picked } = page()
    const many = await agent.act({
      steps: [{ ref: "Region", action: "setValue", args: [["Asia", "Europe"]] }],
    })
    expect(many.error).toBe("Step 1 (Region): It holds one choice")
    const one = await agent.act({
      steps: [{ ref: "Region", action: "setValue", args: [["Europe"]] }],
    })
    expect(one.ok).toBe(true)
    expect(picked.calls.at(-1)).toMatchObject({ value: "Europe", source: "agent" })
    expect(agent.snapshot().find((each) => each.label === "Region")!.values).toBeUndefined()
  })

  it("tells the thumbs of a range apart, and asks which when named by the range", async () => {
    const root = mount(`
      <div class="slider" aria-label="Price">
        <div class="control">
          <div class="thumb"><input /></div><div class="thumb"><input /></div>
        </div>
      </div>
      <div role="group" aria-label="Hours">
        <div role="slider" aria-label="From" aria-valuenow="9" aria-valuemin="0" aria-valuemax="24"></div>
        <div role="slider" aria-label="To" aria-valuenow="17" aria-valuemin="0" aria-valuemax="24"></div>
      </div>`)
    const turned = recorder<number | number[]>()
    const slider = createSlider(
      signal({ id: "pr", defaultValue: [20, 80], onValueChange: turned.listen })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".slider")!, slider.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".control")!, slider.control))
    const thumbs = root.querySelectorAll<HTMLElement>(".thumb")
    for (const [at, thumb] of [...thumbs].entries()) {
      onTestFinished(bind(thumb, slider.thumb(at)))
      onTestFinished(bind(thumb.querySelector("input")!, slider.thumbInput(at)))
    }
    const agent = createAgent({ root })
    expect(agent.snapshot().map((each) => `${each.label} ${each.value}`)).toEqual([
      "Price, 1 of 2 20",
      "Price, 2 of 2 80",
      // A thumb the page named itself keeps its name.
      "From 9",
      "To 17",
    ])
    const both = await agent.act({ steps: [{ ref: "Price", action: "setValue", args: [50] }] })
    expect(both.error).toMatch(/"Price" names 2 components: .*"Price, 1 of 2".*"Price, 2 of 2"/)
    const done = await agent.act({
      steps: [{ ref: "Price, 2 of 2", action: "setValue", args: [60] }],
    })
    expect(done.ok).toBe(true)
    expect(slider.values.peek()).toEqual([20, 60])
    expect(turned.calls.at(-1)).toMatchObject({ value: [20, 60], source: "agent" })
    expect((await agent.undo()).ok).toBe(true)
    expect(slider.values.peek()).toEqual([20, 80])
  })

  it("types a date part by part, and says a value a part does not take", async () => {
    const heard = recorder<string | null>()
    const made = createDateField(signal({ id: "df", locale: "en-US", onValueChange: heard.listen }))
    const root = pieces(made, "Start")
    const agent = createAgent({ root })
    expect(agent.snapshot().filter((each) => each.component === "spinbutton")).toEqual([
      expect.objectContaining({ label: "month", min: 1, max: 12, actions: ["setValue"] }),
      expect.objectContaining({ label: "day", min: 1, max: 31 }),
      expect.objectContaining({ label: "year", min: 1, max: 9999 }),
    ])
    // Empty, a part says nothing: its placeholder is not a value.
    expect(agent.snapshot()[0]!.value).toBeUndefined()
    const done = await agent.act({
      steps: [
        { ref: "month", action: "setValue", args: [3] },
        { ref: "day", action: "setValue", args: ["14"] },
        { ref: "year", action: "setValue", args: [2025] },
      ],
    })
    expect(done.error).toBe(undefined)
    expect(done.steps.map((each) => each.now?.value)).toEqual([3, 14, 2025])
    expect(made.value.peek()).toBe("2025-03-14")
    expect(heard.calls).toEqual([{ value: "2025-03-14", reason: "typed", source: "agent" }])
    // Beyond what the part takes: said with what it holds, and nothing typed.
    const far = await agent.act({ steps: [{ ref: "day", action: "setValue", args: [40] }] })
    expect(far.error).toBe("Step 1 (day): It holds 14, not 40")
    expect(made.value.peek()).toBe("2025-03-14")
    await agent.act({ steps: [{ ref: "month", action: "setValue", args: [11] }] })
    expect(made.value.peek()).toBe("2025-11-14")
    expect((await agent.undo()).ok).toBe(true)
    expect(made.value.peek()).toBe("2025-03-14")
  })

  it("types a time, its day period by its word, and a native spin button through its input", async () => {
    const heard = recorder<string | null>()
    const made = createTimeField(
      signal({ id: "tf", locale: "en-US", hourCycle: 12 as const, onValueChange: heard.listen })
    )
    const root = pieces(made, "Alarm")
    root.insertAdjacentHTML(
      "beforeend",
      '<input type="number" role="spinbutton" aria-label="Guests" min="1" max="8" value="2" />'
    )
    const guests = root.querySelector<HTMLInputElement>('[aria-label="Guests"]')!
    const typed: string[] = []
    guests.addEventListener("input", () => typed.push(guests.value))
    const agent = createAgent({ root })
    // Named as the locale names each part: asked for here by their refs.
    const parts = agent.snapshot().filter((each) => each.component === "spinbutton")
    expect(parts.map((each) => [each.min, each.max])).toEqual([
      [1, 12],
      [0, 59],
      [0, 1],
      [1, 8],
    ])
    const [hour, minute, period] = parts.map((each) => each.ref)
    const done = await agent.act({
      steps: [
        { ref: hour!, action: "setValue", args: [9] },
        { ref: minute!, action: "setValue", args: [30] },
        { ref: period!, action: "setValue", args: ["PM"] },
      ],
    })
    expect(done.error).toBe(undefined)
    expect(made.value.peek()).toBe("21:30")
    expect(heard.calls.every((each) => each.source === "agent")).toBe(true)
    // Asked for by its number, which typing does not take: its arrow keys then.
    await agent.act({ steps: [{ ref: period!, action: "setValue", args: [0] }] })
    expect(made.value.peek()).toBe("09:30")
    expect(agent.snapshot().find((each) => each.label === "Guests")).toMatchObject({
      component: "spinbutton",
      value: 2,
      min: 1,
      max: 8,
    })
    expect(
      (await agent.act({ steps: [{ ref: "Guests", action: "setValue", args: [5] }] })).ok
    ).toBe(true)
    expect(guests.value).toBe("5")
    expect(typed).toEqual(["5"])
    const many = await agent.act({ steps: [{ ref: "Guests", action: "setValue", args: [9] }] })
    expect(many.error).toBe("Step 1 (Guests): It holds 5, not 9")
  })

  it("reads a number field as one whatever words describe its role", async () => {
    const root = mount(
      `<div class="a"><input aria-label="Amount" /></div><div class="b"><input aria-label="Montant" /></div>`
    )
    const fields = [
      createNumberField(signal<NumberFieldProps>({ id: "na", defaultValue: 2 })),
      createNumberField(
        signal<NumberFieldProps>({
          id: "nb",
          defaultValue: 2,
          labels: { roleDescription: "Champ numérique" },
        })
      ),
    ]
    for (const [at, made] of fields.entries()) {
      const part = root.querySelector<HTMLElement>(at ? ".b" : ".a")!
      onTestFinished(made.mount())
      onTestFinished(bind(part, made.root))
      onTestFinished(bind(part.querySelector("input")!, made.input))
    }
    expect(root.querySelector(".b input")!.getAttribute("aria-roledescription")).toBe(
      "Champ numérique"
    )
    const agent = createAgent({ root })
    const read = agent.snapshot().filter((each) => each.component === "number-field")
    expect(read.map((each) => each.label)).toEqual(["Amount", "Montant"])
    // A number field takes a number: asked for anything else, it is refused before a key is typed.
    const words = await agent.act({
      steps: [{ ref: "Montant", action: "setValue", args: ["many"] }],
    })
    expect(words.error).toBe('Step 1 (Montant): "many" is not a number')
    expect(fields[1]!.value.peek()).toBe(2)
  })

  it("reads a number field as one when its input has a role description of its own", async () => {
    const root = mount(`<div><input aria-label="Seats" aria-roledescription="Seat count" /></div>`)
    const made = createNumberField(signal<NumberFieldProps>({ id: "nc", defaultValue: 2 }))
    const input = root.querySelector("input")!
    onTestFinished(made.mount())
    onTestFinished(bind(root.querySelector("div")!, made.root))
    onTestFinished(bind(input, made.input))
    expect(input.getAttribute("aria-roledescription")).toBe("Seat count")
    const agent = createAgent({ root })
    expect(agent.snapshot()).toMatchObject([{ component: "number-field", label: "Seats" }])
    const done = await agent.act({ steps: [{ ref: "Seats", action: "setValue", args: [4] }] })
    expect(done.error).toBe(undefined)
    expect(made.value.peek()).toBe(4)
  })

  it("reads a sortable list as one component, and puts its items in another order", async () => {
    const { root, moves, order } = orchard()
    const agent = createAgent({ root })
    // Its handles are its own; the items' other buttons are components of their own.
    expect(agent.snapshot().map(({ ref: _ref, ...rest }) => rest)).toEqual([
      {
        component: "sortable-list",
        label: "Fruit",
        values: ["Apple", "Banana", "Cherry"],
        actions: ["setValue"],
      },
      { component: "button", label: "Remove", actions: ["press"] },
      { component: "button", label: "Remove", actions: ["press"] },
      { component: "button", label: "Remove", actions: ["press"] },
    ])
    const done = await agent.act({
      steps: [{ ref: "Fruit", action: "setValue", args: [["Cherry", "Apple", "Banana"]] }],
    })
    expect(done.error).toBe(undefined)
    expect(order()).toEqual(["cherry", "apple", "banana"])
    // By the keys a person moves an item with, told as the agent's.
    expect(moves).toEqual([{ move: { value: "cherry", from: 2, to: 0 }, source: "agent" }])
    expect(done.steps[0]!.now?.values).toEqual(["Cherry", "Apple", "Banana"])
    expect(agent.history().map((each) => each.text)).toEqual([
      'The agent set Fruit to ["Cherry","Apple","Banana"]',
    ])
    // Its undo puts the order back the same way.
    expect((await agent.undo()).ok).toBe(true)
    expect(order()).toEqual(["apple", "banana", "cherry"])
    const wrong = await agent.act({
      steps: [{ ref: "Fruit", action: "setValue", args: [["Apple", "Banana"]] }],
    })
    expect(wrong.error).toContain("give each of them once, in a new order")
    expect(order()).toEqual(["apple", "banana", "cherry"])
  })

  it("moves the items of a sortable list side by side, right to left, by the arrow the text reads", async () => {
    const { root, order } = orchard({ across: true, rtl: true })
    const agent = createAgent({ root })
    const done = await agent.act({
      steps: [{ ref: "Fruit", action: "setValue", args: [["Banana", "Cherry", "Apple"]] }],
    })
    expect(done.error).toBe(undefined)
    expect(order()).toEqual(["banana", "cherry", "apple"])
  })

  it("reads a tree as one component, and chooses, opens and closes its nodes", async () => {
    const { root, made, expanded, selected } = files({ defaultExpandedValue: ["docs"] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    const agent = createAgent({ root })
    // Its nodes are its own, not components of their own.
    expect(agent.snapshot().map(({ ref: _ref, ...rest }) => rest)).toEqual([
      {
        component: "tree",
        label: "Files",
        items: [
          { value: "Documents", label: "Documents", open: true },
          { value: "Work", label: "Work", level: 2, open: false },
          { value: "Letter", label: "Letter", level: 2 },
          { value: "Notes", label: "Notes" },
        ],
        actions: ["setValue", "open", "close"],
      },
      { component: "button", label: "Upload", actions: ["press"] },
    ])
    const hidden = await agent.act({
      steps: [{ ref: "Files", action: "setValue", args: ["Report"] }],
    })
    expect(hidden.error).toBe('Step 1 (Files): "Report" is in a closed branch: open it first')
    const done = await agent.act({
      steps: [
        { ref: "Files", action: "open", args: ["Work"] },
        { ref: "Files", action: "setValue", args: ["Report"] },
        // Named by a node alone: that node is chosen.
        { ref: "Letter", action: "press" },
      ],
    })
    expect(done.error).toBe(undefined)
    expect(made.expandedValue.peek()).toEqual(["docs", "work"])
    expect(made.selectedValue.peek()).toEqual(["letter"])
    expect(done.steps[2]!.now?.value).toBe("Letter")
    expect(done.steps[2]!.now?.items).toContainEqual({ value: "Report", label: "Report", level: 3 })
    expect([...expanded.calls, ...selected.calls].every((each) => each.source === "agent")).toBe(
      true
    )
    expect(agent.history().map((each) => each.text)).toEqual([
      "The agent opened Work in Files",
      'The agent set Files to "Report"',
      'The agent set Files to "Letter"',
    ])
    // Choosing a branch does not open or close it.
    await agent.act({ steps: [{ ref: "Files", action: "setValue", args: ["Documents"] }] })
    expect(made.expandedValue.peek()).toEqual(["docs", "work"])
    await agent.undo()
    await agent.undo()
    expect(made.selectedValue.peek()).toEqual(["report"])
    // Nothing was chosen before: that is not a value to put back.
    expect((await agent.undo()).ok).toBe(false)
    // A branch closed is opened again by its undo.
    await agent.act({ steps: [{ ref: "Files", action: "close", args: ["Documents"] }] })
    expect(made.expandedValue.peek()).toEqual(["work"])
    expect((await agent.undo()).ok).toBe(true)
    expect([...made.expandedValue.peek()].sort()).toEqual(["docs", "work"])
    expect((await agent.act({ steps: [{ ref: "Files", action: "close" }] })).error).toContain(
      "close takes the name of a node"
    )
    expect(
      (await agent.act({ steps: [{ ref: "Files", action: "open", args: ["Notes"] }] })).error
    ).toContain('"Notes" is not a branch')
  })

  it("chooses several nodes of a tree", async () => {
    const { root, made } = files({ selectionMode: "multiple", defaultExpandedValue: ["docs"] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    const agent = createAgent({ root })
    expect(agent.snapshot()[0]).toMatchObject({ component: "tree", values: [] })
    const done = await agent.act({
      steps: [{ ref: "Files", action: "setValue", args: [["Notes", "Letter"]] }],
    })
    expect(done.steps[0]!.now?.values).toEqual(["Letter", "Notes"])
    expect(made.selectedValue.peek()).toEqual(["letter", "notes"])
    await agent.act({ steps: [{ ref: "Files", action: "setValue", args: [["Documents"]] }] })
    expect(made.selectedValue.peek()).toEqual(["docs"])
    expect((await agent.undo()).steps[0]!.now?.values).toEqual(["Letter", "Notes"])
  })

  it("reads a data grid as one component: its rows, their cells, its columns and its choice", async () => {
    const { root, made, selected, sorted } = shelf({
      selectionMode: "multiple",
      defaultSelectedValue: ["oak"],
      defaultSort: { column: "name", direction: "ascending" },
    })
    await new Promise((resolve) => setTimeout(resolve, 0))
    const agent = createAgent({ root })
    const read = agent.snapshot().find((each) => each.component === "grid")!
    expect({ ...read, ref: undefined }).toEqual({
      ref: undefined,
      component: "grid",
      label: "Wood",
      values: ["Oak"],
      items: [
        { value: "Ash", label: "Ash", cells: ["Ash", "3", "Buy"] },
        { value: "Elm", label: "Elm", cells: ["Elm", "5", "Buy"], disabled: true },
        { value: "Oak", label: "Oak", cells: ["Oak", "8", "Buy"] },
      ],
      columns: [
        { label: "Name", sortable: true, sort: "ascending" },
        { label: "Price", sortable: true },
        { label: "" },
      ],
      actions: ["setValue", "sort"],
    })
    // A control a cell holds is a component of its own, named by the page.
    expect(agent.snapshot().map((each) => each.label)).toContain("Order oak")
    const done = await agent.act({
      steps: [
        { ref: "Wood", action: "setValue", args: [["Ash", "Oak"]] },
        { ref: "Wood", action: "sort", args: ["Price", "descending"] },
      ],
    })
    expect(done.error).toBe(undefined)
    expect(made.selectedValue.peek()).toEqual(["oak", "ash"])
    expect(made.sort.peek()).toEqual({ column: "price", direction: "descending" })
    expect([...selected.calls, ...sorted.calls].every((each) => each.source === "agent")).toBe(true)
    expect(done.steps[1]!.now?.columns).toEqual([
      { label: "Name", sortable: true },
      { label: "Price", sortable: true, sort: "descending" },
      { label: "" },
    ])
    expect(agent.history().map((each) => each.text)).toEqual([
      'The agent set Wood to ["Ash","Oak"]',
      "The agent sorted Wood by Price, descending",
    ])
    // The sort is taken back by sorting as it was.
    expect((await agent.undo()).ok).toBe(true)
    expect(made.sort.peek()).toEqual({ column: "name", direction: "ascending" })
    const refused = await agent.act({
      steps: [{ ref: "Wood", action: "setValue", args: [["Elm"]] }],
    })
    expect(refused.error).toBe('Step 1 (Wood): "Elm" cannot be chosen')
    const unknown = await agent.act({ steps: [{ ref: "Wood", action: "sort", args: ["Kind"] }] })
    expect(unknown.error).toBe('Step 1 (Wood): It has no column "Kind"')
    expect(
      (await agent.act({ steps: [{ ref: "Wood", action: "sort", args: ["Price", "up"] }] })).error
    ).toContain('sort takes "ascending" or "descending"')
  })

  it("chooses one row of a data grid at a time, and says a sort its caller keeps", async () => {
    const { root, made, sorted } = shelf({
      selectionMode: "single",
      sort: { column: "price", direction: "ascending" },
    })
    await new Promise((resolve) => setTimeout(resolve, 0))
    const agent = createAgent({ root })
    expect(agent.snapshot()[0]).toMatchObject({ component: "grid" })
    expect(agent.snapshot()[0]!.value).toBeUndefined()
    await agent.act({ steps: [{ ref: "Wood", action: "setValue", args: ["Oak"] }] })
    expect(made.selectedValue.peek()).toEqual(["oak"])
    await agent.act({ steps: [{ ref: "Wood", action: "setValue", args: ["Ash"] }] })
    expect(made.selectedValue.peek()).toEqual(["ash"])
    expect(agent.snapshot()[0]!.value).toBe("Ash")
    expect(
      (await agent.act({ steps: [{ ref: "Wood", action: "setValue", args: [["Ash", "Oak"]] }] }))
        .error
    ).toBe("Step 1 (Wood): It holds one choice")
    // Its caller holds the sort and keeps it: the step says what it is sorted by.
    const kept = await agent.act({
      steps: [{ ref: "Wood", action: "sort", args: ["Price", "descending"] }],
    })
    expect(kept.error).toBe("Step 1 (Wood): It is sorted by Price, ascending, not descending")
    expect(sorted.calls.length).toBeGreaterThan(0)
  })

  it("offers nothing a data grid whose rows are not chosen and whose columns do not sort", () => {
    const { root } = shelf({}, false)
    const read = createAgent({ root }).snapshot()[0]!
    expect(read).toMatchObject({ component: "grid", actions: [] })
    expect(read.values).toBeUndefined()
    expect(read.value).toBeUndefined()
  })

  it("reads a password's toggle as a button its name tells the state of", async () => {
    const root = mount(
      `<div class="root"><input class="input" value="hunter2" /><button class="toggle"></button></div>`
    )
    const made = createPasswordInput(signal({}))
    onTestFinished(bind(root.querySelector<HTMLElement>(".root")!, made.root))
    onTestFinished(bind(root.querySelector<HTMLElement>(".input")!, made.input))
    onTestFinished(bind(root.querySelector<HTMLElement>(".toggle")!, made.toggle))
    const agent = createAgent({ root })
    const toggle = () => agent.snapshot().find((each) => each.component === "button")
    expect(toggle()).toMatchObject({ label: "Show password", actions: ["press"] })
    expect(toggle()!.checked).toBeUndefined()
    const done = await agent.act({ steps: [{ ref: "Show password", action: "press" }] })
    expect(done.ok).toBe(true)
    expect(made.visible.peek()).toBe(true)
    expect(toggle()).toMatchObject({ label: "Hide password", actions: ["press"] })
  })

  it("hides what a secret mark holds of the new kinds", () => {
    const root = mount(`
      <div data-agent-secret>
        <button role="combobox" aria-label="Clients" aria-expanded="false" aria-controls="clients">Acme</button>
        <div id="clients" role="listbox" aria-multiselectable="true" hidden>
          <div role="option" aria-selected="true">Acme</div>
        </div>
        <div role="spinbutton" aria-label="Salary" aria-valuenow="90" aria-valuemin="0" aria-valuemax="999"></div>
        <div role="tree" aria-label="Accounts" aria-multiselectable="true">
          <div role="treeitem" aria-selected="true">Acme</div>
        </div>
      </div>`)
    const read = Object.fromEntries(
      createAgent({ root })
        .snapshot()
        .map((each) => [each.label, each])
    )
    expect(read["Clients"]!.values).toBeUndefined()
    expect(read["Salary"]!.value).toBe("[redacted]")
    expect(read["Accounts"]!.values).toBeUndefined()
    expect(read["Accounts"]!.items).toBeUndefined()
    expect(JSON.stringify(read)).not.toContain("Acme")
    expect(JSON.stringify(read)).not.toContain("90")
  })
})

/**
 * What another library's bridge asks of a bridge it composes with its own: `ComposableAgent`
 * and the types it names, copied from bits-ui 2.24.0 (`bits-ui/experimental/agent`), whose
 * `composeAgents` takes it. Copied rather than imported, so the test needs no such library.
 */
interface ComposableItem {
  value: string
  label: string
  disabled?: boolean
}
interface ComposableComponent {
  ref: string
  component: string
  label?: string
  row?: string
  section?: string
  items?: ComposableItem[]
  more?: number
  text?: string[]
  buttons?: string[]
  confirm?: string
  disabled?: boolean
  reveals?: boolean
  secret?: boolean
  actions: string[]
  [state: string]: unknown
}
interface ComposableStep {
  ref: string
  action: string
  args?: unknown[]
}
interface ComposableStepResult {
  ref: string
  component: string
  label?: string
  action: string
  ok: boolean
  value?: unknown
  note?: string
  error?: string
}
interface ComposableActResult {
  ok: boolean
  results: ComposableStepResult[]
  error?: string
  state: Record<string, unknown>
}
interface ComposableQueryInput {
  text?: string
  within?: string
  kind?: string
  closed?: boolean
  from?: number
}
interface ComposableQueryResult {
  components?: ComposableComponent[]
  within?: {
    ref: string
    component: string
    label?: string
    items: ComposableItem[]
    total: number
    from: number
    more: number
    note?: string
  }
  error?: string
}
type ComposableOtherResult = {
  ok: boolean
  steps?: unknown[]
  results?: ComposableStepResult[]
  error?: string | { step?: number; message?: string }
}
interface ComposableAgent {
  snapshot: () => ComposableComponent[]
  query?: (
    input?: ComposableQueryInput
  ) =>
    | Promise<ComposableQueryResult | ComposableComponent[]>
    | ComposableQueryResult
    | ComposableComponent[]
  act: (
    input: { steps: ComposableStep[] },
    options?: { signal?: AbortSignal }
  ) =>
    | Promise<ComposableActResult | ComposableOtherResult>
    | ComposableActResult
    | ComposableOtherResult
}

describe("the agent bridge, beside another library's bridge", () => {
  it("gives the browser the tools asked for, under a prefix", async () => {
    const { root, agent, toggled } = page()
    const tools = new Map<string, { execute(input: unknown): Promise<unknown> }>()
    const fake = {
      registerTool: (tool: { name: string }) => void tools.set(tool.name, tool as never),
    }
    Object.defineProperty(document, "modelContext", { value: fake, configurable: true })
    onTestFinished(() => void delete (document as { modelContext?: unknown }).modelContext)
    onTestFinished(
      registerTools(agent, { allow: () => true, prefix: "form_", tools: ["snapshot", "act"] })
    )
    // A second bridge on the same page, for a part of it, beside the first.
    const other = createAgent({ root: root.querySelector(".positioner")! })
    onTestFinished(registerTools(other, { allow: () => false, prefix: "list_" }))
    expect([...tools.keys()]).toEqual([
      "form_snapshot",
      "form_act",
      "list_snapshot",
      "list_act",
      "list_query",
    ])
    expect(await tools.get("form_snapshot")!.execute({})).toEqual(agent.snapshot())
    await tools.get("form_act")!.execute({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect(toggled.calls.length).toBe(1)
  })

  it("fits the shape another library composes bridges by", async () => {
    const { root, toggled } = page()
    const composed: ComposableAgent = createAgent({ root })
    expect(composed.snapshot().map((each) => each.label)).toContain("Notifications")
    // Asked with no input, it lists everything.
    expect(await composed.query!()).toEqual(composed.snapshot())
    // The signal it is given beside the steps stops it.
    const stop = new AbortController()
    stop.abort()
    const steps = [{ ref: "Notifications", action: "toggle" }]
    const stopped = await composed.act({ steps }, { signal: stop.signal })
    expect(stopped).toEqual({ ok: false, steps: [], error: "Step 1 (Notifications): Stopped" })
    expect(toggled.calls).toEqual([])
    expect((await composed.act({ steps })).ok).toBe(true)
    expect(toggled.calls.length).toBe(1)
  })
})

describe("the agent bridge, telling each call of its tools", () => {
  const said = (call: AgentToolCall) =>
    `${call.phase} ${call.tool} ${call.source}${call.error ? `: ${call.error}` : ""}`

  it("tells each call as it starts and as it ends or fails, with what it was given", async () => {
    const { root, toggled } = page()
    const calls: AgentToolCall[] = []
    const agent = createAgent({ root, onToolCall: (call) => void calls.push(call) })
    agent.snapshot()
    await agent.query({ within: "Region" })
    await agent.act({ steps: [{ ref: "Notifications", action: "toggle" }] })
    await expect(agent.query({ within: "Mars" })).rejects.toThrow('Nothing is called "Mars"')
    expect(calls.map(said)).toEqual([
      "start snapshot agent",
      "end snapshot agent",
      "start query agent",
      "end query agent",
      "start act agent",
      "end act agent",
      "start query agent",
      'error query agent: Nothing is called "Mars"',
    ])
    expect(calls[0]!.input).toBeUndefined()
    expect(calls[2]!.input).toEqual({ within: "Region" })
    expect(calls[4]!.input).toEqual({ steps: [{ ref: "Notifications", action: "toggle" }] })
    expect(toggled.calls.length).toBe(1)
  })

  it("tells what else runs steps the same: a suggestion, its way back, and each undo", async () => {
    const { root } = page()
    const calls: AgentToolCall[] = []
    const agent = createAgent({ root, onToolCall: (call) => void calls.push(call) })
    const steps = [{ ref: "Notifications", action: "toggle" }]
    await (await agent.stage({ steps })).revert()
    ;(await agent.stage({ steps })).keep()
    await agent.undo()
    await agent.redo()
    await agent.undoSource("agent")
    await agent.seek(1)
    expect(calls.map(said)).toEqual(
      ["stage", "revert", "stage", "undo", "redo", "undoSource", "seek"].flatMap((tool) => [
        `start ${tool} agent`,
        `end ${tool} agent`,
      ])
    )
    const given = (tool: string) => calls.find((each) => each.tool === tool)!.input
    expect(given("stage")).toEqual({ steps })
    expect(given("undo")).toBeUndefined()
    expect(given("undoSource")).toEqual({ source: "agent" })
    expect(given("seek")).toEqual({ count: 1 })
  })

  it("stops an undo that waits for a person, the changes it took back staying back", async () => {
    const { root, find, toggled } = page()
    let started: AgentToolCall | undefined
    let asking = false
    const agent = createAgent({
      root,
      onToolCall: (call) => void (call.phase === "start" && (started = call)),
      // A person who does not answer once a change of the switch is to be taken back.
      allow: (action) =>
        asking && action.label === "Notifications" ? new Promise<boolean>(() => {}) : true,
    })
    await agent.act({
      steps: [
        { ref: "Notifications", action: "toggle" },
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
      ],
    })
    asking = true
    const undoing = agent.undoSource("agent")
    await wait(60)
    expect(started!.tool).toBe("undoSource")
    started!.abort()
    const stopped = await undoing
    expect(stopped.ok).toBe(false)
    expect(stopped.error).toBe("Step 1 (Notifications): Stopped")
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
    expect(toggled.calls.length).toBe(1)
    expect(agent.history().map((each) => each.undone)).toEqual([false, true])
    // Asked again, it goes on with what is left.
    asking = false
    expect((await agent.undoSource("agent")).ok).toBe(true)
    expect(agent.history().map((each) => each.undone)).toEqual([true, true])
  })

  it("stops a suggestion and its way back, what is left still the page's to decide", async () => {
    const { root, find } = page()
    let started: AgentToolCall | undefined
    let held = ""
    const agent = createAgent({
      root,
      onToolCall: (call) => void (call.phase === "start" && (started = call)),
      allow: (action) => (action.label === held ? new Promise<boolean>(() => {}) : true),
    })
    const steps = [
      { ref: "Notifications", action: "toggle" },
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
    ]
    held = "Project name"
    const staging = agent.stage({ steps })
    await wait(60)
    started!.abort()
    const part = await staging
    expect(part.error).toBe("Step 2 (Project name): Stopped")
    expect(part.applied.length).toBe(1)
    held = ""
    expect((await part.revert()).ok).toBe(true)

    const whole = await agent.stage({ steps })
    held = "Notifications"
    const reverting = whole.revert()
    await wait(60)
    expect(started!.tool).toBe("revert")
    started!.abort()
    expect((await reverting).error).toBe("Step 1 (Notifications): Stopped")
    expect(find<HTMLInputElement>("#name").value).toBe("Apollo")
    // The name is back already: only the switch is left, to take back or to keep.
    whole.keep()
    expect(agent.history().map((each) => each.before.label)).toEqual(["Notifications"])
    held = ""
    expect((await whole.revert()).error).toBe("Nothing is staged")
    expect((await agent.undo()).ok).toBe(true)
  })

  it("stops a call: an act waiting for a person, a query before it opens a list", async () => {
    const { root, picked, select } = page()
    let started: AgentToolCall | undefined
    const agent = createAgent({
      root,
      onToolCall: (call) => void (call.phase === "start" && (started = call)),
      // A person who has not answered yet.
      allow: () => new Promise<boolean>(() => {}),
    })
    const acting = agent.act({ steps: [{ ref: "Region", action: "setValue", args: ["Europe"] }] })
    await wait(20)
    started!.abort()
    expect(await acting).toEqual({ ok: false, steps: [], error: "Step 1 (Region): Stopped" })
    expect(picked.calls).toEqual([])
    const ended: string[] = []
    const stopping = createAgent({
      root,
      onToolCall: (call) => {
        ended.push(said(call))
        if (call.phase === "start") call.abort()
      },
    })
    await expect(stopping.query({ within: "Region" })).rejects.toThrow("Stopped")
    expect(select.open.peek()).toBe(false)
    expect(ended).toEqual(["start query agent", "error query agent: Stopped"])
  })

  it("tells the browser's agent's calls to both hooks, and stops one its policy holds", async () => {
    const { root, toggled } = page()
    const tools = new Map<string, { execute(input: unknown): Promise<unknown> }>()
    const fake = {
      registerTool: (tool: { name: string }) => void tools.set(tool.name, tool as never),
    }
    Object.defineProperty(document, "modelContext", { value: fake, configurable: true })
    onTestFinished(() => void delete (document as { modelContext?: unknown }).modelContext)
    const bridge: string[] = []
    const agent = createAgent({ root, onToolCall: (call) => void bridge.push(said(call)) })
    const calls: AgentToolCall[] = []
    let answer: (yes: boolean) => void = () => {}
    onTestFinished(
      registerTools(agent, {
        allow: () => new Promise<boolean>((resolve) => (answer = resolve)),
        onToolCall: (call) => void calls.push(call),
      })
    )
    await tools.get("snapshot")!.execute({})
    const steps = [{ ref: "Notifications", action: "toggle" }]
    const held = tools.get("act")!.execute({ steps }) as Promise<AgentResult>
    await wait(20)
    calls.at(-1)!.abort()
    expect(await held).toEqual({ ok: false, steps: [], error: "Step 1 (Notifications): Stopped" })
    expect(toggled.calls).toEqual([])
    const allowed = tools.get("act")!.execute({ steps }) as Promise<AgentResult>
    await wait(20)
    answer(true)
    expect((await allowed).ok).toBe(true)
    expect(toggled.calls.length).toBe(1)
    const told = [
      "start snapshot webmcp",
      "end snapshot webmcp",
      "start act webmcp",
      "end act webmcp",
      "start act webmcp",
      "end act webmcp",
    ]
    expect(calls.map(said)).toEqual(told)
    expect(bridge).toEqual(told)
  })
})

describe("the agent bridge, held to what a person can do", () => {
  /** Choices that a press chooses or takes away, unless they are disabled. */
  function pressable(root: HTMLElement, selector: string) {
    for (const each of root.querySelectorAll(selector)) {
      each.addEventListener("click", () => {
        if (each.getAttribute("aria-disabled") === "true") return
        each.setAttribute("aria-selected", String(each.getAttribute("aria-selected") !== "true"))
      })
    }
  }

  it("refuses a choice of several that a person cannot make or take away", async () => {
    const root = mount(`
      <div role="listbox" aria-label="Toppings" aria-multiselectable="true">
        <div role="option" aria-selected="true" aria-disabled="true">Basil</div>
        <div role="option" aria-selected="false">Olives</div>
        <div role="option" aria-selected="false" aria-disabled="true">Capers</div>
      </div>
      <div role="tree" aria-label="Files" aria-multiselectable="true">
        <div role="treeitem" aria-selected="true" aria-disabled="true">Archive</div>
        <div role="treeitem" aria-selected="false">Notes</div>
      </div>`)
    pressable(root, '[role="option"], [role="treeitem"]')
    const agent = createAgent({ root })
    const values = (label: string) => agent.snapshot().find((each) => each.label === label)!.values
    // A disabled choice it holds stays: the step is refused, and nothing is pressed.
    const kept = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Olives"]] }],
    })
    expect(kept.error).toBe('Step 1 (Toppings): "Basil" cannot be taken away')
    expect(values("Toppings")).toEqual(["Basil"])
    const chosen = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Basil", "Capers"]] }],
    })
    expect(chosen.error).toBe('Step 1 (Toppings): "Capers" cannot be chosen')
    expect(values("Toppings")).toEqual(["Basil"])
    // Asked to stay as it is, a disabled choice is no reason to refuse.
    const both = await agent.act({
      steps: [{ ref: "Toppings", action: "setValue", args: [["Basil", "Olives"]] }],
    })
    expect(both.error).toBe(undefined)
    expect(values("Toppings")).toEqual(["Basil", "Olives"])
    // A tree's nodes alike.
    const node = await agent.act({
      steps: [{ ref: "Files", action: "setValue", args: [["Notes"]] }],
    })
    expect(node.error).toBe('Step 1 (Files): "Archive" cannot be taken away')
    expect(values("Files")).toEqual(["Archive"])
    const nodes = await agent.act({
      steps: [{ ref: "Files", action: "setValue", args: [["Archive", "Notes"]] }],
    })
    expect(nodes.error).toBe(undefined)
    expect(values("Files")).toEqual(["Archive", "Notes"])
  })

  it("says which choices of a list, a group, tabs and a tree cannot be chosen", async () => {
    const root = mount(`
      <div role="listbox" aria-label="Toppings">
        <div role="option" aria-selected="true">Olives</div>
        <div role="option" aria-selected="false" aria-disabled="true">Capers</div>
      </div>
      <div role="radiogroup" aria-label="Tier">
        <button role="radio" aria-checked="true">Gold</button>
        <button role="radio" aria-checked="false" data-disabled="">Lead</button>
      </div>
      <div role="tablist" aria-label="Ledger">
        <button role="tab" aria-selected="true">Payroll</button>
        <button role="tab" aria-selected="false" disabled>Bonuses</button>
      </div>
      <div role="tree" aria-label="Files">
        <div role="treeitem" aria-selected="false" aria-level="1">Notes</div>
        <div role="treeitem" aria-selected="false" aria-level="1" aria-disabled="true">Archive</div>
      </div>`)
    const agent = createAgent({ root })
    expect(agent.snapshot().map((each) => each.items)).toEqual([
      [
        { value: "Olives", label: "Olives" },
        { value: "Capers", label: "Capers", disabled: true },
      ],
      [
        { value: "Gold", label: "Gold" },
        { value: "Lead", label: "Lead", disabled: true },
      ],
      [
        { value: "Payroll", label: "Payroll" },
        { value: "Bonuses", label: "Bonuses", disabled: true },
      ],
      [
        { value: "Notes", label: "Notes" },
        { value: "Archive", label: "Archive", disabled: true },
      ],
    ])
    // It is in the page as it stands: let through, the choice no longer says so, and is heard.
    const heard: string[] = []
    onTestFinished(
      agent.subscribe((changed) => void heard.push(...changed.map((each) => each.label!)))
    )
    root.querySelector("[data-disabled]")!.removeAttribute("data-disabled")
    await expect.poll(() => heard).toEqual(["Tier"])
    expect(agent.snapshot()[1]!.items![1]).toEqual({ value: "Lead", label: "Lead" })
  })

  it("says which options of a closed select cannot be chosen, asked for its choices", async () => {
    const { agent, find } = page()
    find('[data-v="Europe"]').setAttribute("aria-disabled", "true")
    const [region] = await agent.query({ within: "Region" })
    expect(region!.items).toEqual([
      { value: "Asia", label: "Asia" },
      { value: "Europe", label: "Europe", disabled: true },
    ])
  })

  it("refuses a radio or a tab that a person cannot choose", async () => {
    const root = mount(`
      <div class="group" aria-label="Tier">
        <span class="radio" data-v="gold" aria-label="Gold"><input /></span>
        <span class="radio" data-v="lead" aria-label="Lead"><input /></span>
      </div>
      <div role="tablist" aria-label="Ledger">
        <button role="tab" aria-selected="true">Payroll</button>
        <button role="tab" aria-selected="false" aria-disabled="true">Bonuses</button>
      </div>`)
    const chosen = recorder<string | null>()
    const group = createRadioGroup<string>(
      signal({ id: "tier", defaultValue: "gold", onValueChange: chosen.listen })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".group")!, group.root))
    for (const each of root.querySelectorAll<HTMLElement>(".radio")) {
      const value = each.dataset.v!
      onTestFinished(
        bind(
          each,
          group.item(value, () => ({ disabled: value === "lead" }))
        )
      )
      onTestFinished(bind(each.querySelector("input")!, group.itemInput(value)))
    }
    pressable(root, '[role="tab"]')
    const agent = createAgent({ root })
    const radio = await agent.act({ steps: [{ ref: "Tier", action: "setValue", args: ["Lead"] }] })
    expect(radio.error).toBe('Step 1 (Tier): "Lead" cannot be chosen')
    // Named by the choice alone, the same.
    expect((await agent.act({ steps: [{ ref: "Lead", action: "press" }] })).error).toBe(
      'Step 1 (Lead): "Lead" cannot be chosen'
    )
    expect(chosen.calls).toEqual([])
    const tab = await agent.act({
      steps: [{ ref: "Ledger", action: "setValue", args: ["Bonuses"] }],
    })
    expect(tab.error).toBe('Step 1 (Ledger): "Bonuses" cannot be chosen')
    // The one it holds is no reason to refuse.
    expect(
      (await agent.act({ steps: [{ ref: "Tier", action: "setValue", args: ["Gold"] }] })).ok
    ).toBe(true)
  })

  it("fails a step a group's callback keeps from emptying it, and says what it holds", async () => {
    const root = mount(`
      <div class="toggles"><button class="toggle" data-v="left">Left</button><button class="toggle" data-v="right">Right</button></div>
      <div class="boxes"><span class="box" data-v="email" aria-label="Email"><input /></span><span class="box" data-v="post" aria-label="Post"><input /></span></div>`)
    const toggles = createToggleGroup(
      signal<ToggleGroupProps<string>>({
        defaultValue: ["left"],
        onValueChange: (next, by) => void (next.length === 0 && by.cancel()),
      })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".toggles")!, toggles.root))
    for (const each of root.querySelectorAll<HTMLElement>(".toggle"))
      onTestFinished(
        bind(each, createToggle(signal({ value: each.dataset.v }), { group: toggles }).root)
      )
    const boxes = createCheckboxGroup(
      signal<CheckboxGroupProps>({
        id: "contact",
        defaultValue: ["email"],
        onValueChange: (next, by) => void (next.length === 0 && by.cancel()),
      })
    )
    onTestFinished(bind(root.querySelector<HTMLElement>(".boxes")!, boxes.root))
    for (const each of root.querySelectorAll<HTMLElement>(".box")) {
      const box = createCheckbox(signal({ id: `box-${each.dataset.v}`, value: each.dataset.v }), {
        group: boxes,
      })
      onTestFinished(box.mount())
      onTestFinished(bind(each, box.root))
      onTestFinished(bind(each.querySelector("input")!, box.input))
    }
    const agent = createAgent({ root })
    const toggle = await agent.act({
      steps: [{ ref: "Left", action: "setChecked", args: [false] }],
    })
    expect(toggle.error).toBe("Step 1 (Left): The page refused it: checked is still true")
    expect(toggles.value.peek()).toEqual(["left"])
    const box = await agent.act({ steps: [{ ref: "Email", action: "toggle" }] })
    expect(box.error).toBe("Step 1 (Email): The page refused it: checked is still true")
    expect(boxes.value.peek()).toEqual(["email"])
    // Nothing that did not take is kept to be taken back.
    expect(agent.history()).toEqual([])
  })

  it("moves no resizable handle that is disabled", async () => {
    const root = mount(`
      <div class="group" style="display: flex; width: 400px; height: 40px">
        <div class="panel"></div><div class="handle" aria-label="Resize the sidebar" style="flex: 0 0 4px"></div><div class="panel"></div>
      </div>`)
    const made = createResizable(signal<ResizableProps>({ id: "split" }))
    onTestFinished(bind(root.querySelector<HTMLElement>(".group")!, made.group))
    for (const each of root.querySelectorAll<HTMLElement>(".panel"))
      onTestFinished(
        bind(
          each,
          made.panel(() => ({ defaultSize: 50 }))
        )
      )
    onTestFinished(
      bind(
        root.querySelector<HTMLElement>(".handle")!,
        made.handle(() => ({ disabled: true }))
      )
    )
    const agent = createAgent({ root })
    expect(agent.snapshot()).toEqual([])
    const sizes = [...made.sizes.peek()]
    const moved = await agent.act({
      steps: [{ ref: "Resize the sidebar", action: "setValue", args: [30] }],
    })
    expect(moved.ok).toBe(false)
    expect(made.sizes.peek()).toEqual(sizes)
  })

  it("opens no closed popup whose triggers are all disabled", async () => {
    const root = mount(`
      <button aria-haspopup="menu" aria-expanded="false" aria-controls="actions" aria-disabled="true">Actions</button>
      <button aria-haspopup="menu" aria-expanded="false" aria-controls="actions" disabled>More</button>
      <div id="actions" role="menu" hidden><div role="menuitem">Archive</div></div>
      <button class="region" aria-label="Region"><span class="shown">Asia</span></button>
      <div class="positioner"><div class="popup"><div class="option">Europe</div></div></div>`)
    let opened = 0
    for (const each of root.querySelectorAll("[aria-haspopup]")) {
      each.addEventListener("click", () => {
        opened++
        each.setAttribute("aria-expanded", "true")
        root.querySelector("#actions")!.removeAttribute("hidden")
      })
    }
    const openings = recorder<boolean>()
    const select = createSelect(
      signal<SelectProps<string>>({
        id: "region",
        defaultValue: "Asia",
        disabled: true,
        onOpenChange: openings.listen,
      })
    )
    onTestFinished(select.mount())
    onTestFinished(bind(root.querySelector<HTMLElement>(".region")!, select.trigger))
    onTestFinished(bind(root.querySelector<HTMLElement>(".option")!, select.item("Europe")))
    onTestFinished(bind(root.querySelector<HTMLElement>(".positioner")!, select.positioner))
    onTestFinished(bind(root.querySelector<HTMLElement>(".popup")!, select.popup))
    const agent = createAgent({ root })
    const archive = await agent.act({ steps: [{ ref: "Archive", action: "press" }] })
    expect(archive.error).toBe('Step 1 (Archive): Nothing is called "Archive"')
    for (const ref of ["Actions", "More", "Region"]) {
      const done = await agent.act({ steps: [{ ref, action: "open" }] })
      expect(done.error).toBe(`Step 1 (${ref}): ${ref} is disabled`)
    }
    // Its list is not opened to be read.
    const [region] = await agent.query({ within: "Region" })
    expect(region!.disabled).toBe(true)
    expect(opened).toBe(0)
    expect(openings.calls).toEqual([])
    expect(select.open.peek()).toBe(false)
  })
})

describe("the agent bridge, on a trigger menu", () => {
  /** A text area whose `@` lists people and `/` commands, its list drawn while it is mounted. */
  function mentions(given: Partial<TriggerMenuProps> = {}, around = "") {
    const root = mount(
      `<div ${around}><textarea class="field" aria-label="Message"></textarea></div>`
    )
    const chosen = recorder<string>()
    const made = createTriggerMenu(
      signal<TriggerMenuProps>({
        id: "tm",
        triggers: ["@", "/"],
        onSelect: chosen.listen,
        ...given,
      })
    )
    const field = root.querySelector<HTMLTextAreaElement>(".field")!
    const stops = [bind(field, made.textarea), made.mount()]
    let popup: HTMLElement | undefined
    let undo: (() => void)[] = []
    stops.push(
      effect(() => {
        if (made.mounted.get() && !popup) {
          popup = document.createElement("div")
          for (const [value, label, trigger] of [
            ["kofi", "Kofi Mensah", "@"],
            ["ines", "Inès Moreau", "@"],
            ["status", "status", "/"],
          ] as const) {
            const element = document.createElement("div")
            element.textContent = label
            popup.append(element)
            undo.push(
              bind(
                element,
                made.item(value, () => ({ id: `tm-${value}`, trigger }))
              )
            )
          }
          document.body.append(popup)
          undo.push(bind(popup, made.popup))
        } else if (!made.mounted.get() && popup) {
          for (const each of undo.reverse()) each()
          undo = []
          popup.remove()
          popup = undefined
        }
      })
    )
    onTestFinished(() => {
      for (const each of undo.reverse()) each()
      for (const stop of stops.reverse()) stop()
      popup?.remove()
    })
    return { root, field, made, chosen }
  }

  it("reads what opens its list, and inserts a suggestion as a person does, by the trigger", async () => {
    const { root, field, made, chosen } = mentions()
    const agent = createAgent({ root })
    const read = () => agent.snapshot().find((each) => each.label === "Message")!
    expect(read()).toMatchObject({
      component: "trigger-menu",
      value: "",
      triggers: ["@", "/"],
      open: false,
      actions: ["setValue", "clear", "insert"],
    })
    await agent.act({ steps: [{ ref: "Message", action: "setValue", args: ["Thanks"] }] })
    const done = await agent.act({
      steps: [{ ref: "Message", action: "insert", args: ["Kofi Mensah"] }],
    })
    expect(done.ok).toBe(true)
    expect(field.value).toBe("Thanks @Kofi Mensah ")
    expect(chosen.calls.at(-1)).toMatchObject({ value: "kofi" })
    expect(chosen.calls.at(-1)!.source).toBe("agent")
    expect(made.open.peek()).toBe(false)
    // By another trigger, given.
    const again = await agent.act({
      steps: [{ ref: "Message", action: "insert", args: ["status", "/"] }],
    })
    expect(again.ok).toBe(true)
    expect(field.value).toBe("Thanks @Kofi Mensah /status ")
    expect(agent.history().at(-1)!.text).toBe('The agent inserted "status" in Message')
  })

  it("reads its list while it is open, chooses from it, and takes back what found nothing", async () => {
    const { root, field } = mentions()
    const agent = createAgent({ root })
    // Typed by a person: the list opens for the trigger, which the agent then reads.
    field.focus()
    document.execCommand("insertText", false, "Hi @in")
    await new Promise((resolve) => setTimeout(resolve))
    const open = agent.snapshot().find((each) => each.label === "Message")!
    expect(open).toMatchObject({
      open: true,
      items: [{ value: "Inès Moreau", label: "Inès Moreau" }],
      actions: ["setValue", "clear", "insert", "choose"],
    })
    const done = await agent.act({
      steps: [{ ref: "Message", action: "choose", args: ["Inès Moreau"] }],
    })
    expect(done.ok).toBe(true)
    expect(field.value).toBe("Hi @Inès Moreau ")
    // A suggestion that is not there: the step fails, and the trigger it typed is taken back.
    const failed = await agent.act({
      steps: [{ ref: "Message", action: "insert", args: ["Nobody"] }],
    })
    expect(failed.ok).toBe(false)
    expect(failed.error).toContain("Nobody")
    expect(field.value).toBe("Hi @Inès Moreau ")
    const refused = await agent.act({
      steps: [{ ref: "Message", action: "insert", args: ["Kofi Mensah", "#"] }],
    })
    expect(refused.ok).toBe(false)
    expect(refused.error).toContain("@ /")
  })

  it("hides what a secret mark holds of it", async () => {
    const { root, field } = mentions({}, "data-agent-secret")
    field.value = "salary @kofi"
    const read = createAgent({ root })
      .snapshot()
      .find((each) => each.component === "trigger-menu")!
    expect(read.value).toBe("[redacted]")
    expect(read.items).toBeUndefined()
  })
})

function textOfItem(target: EventTarget | null): string {
  return (target as Element | null)?.textContent ?? ""
}
