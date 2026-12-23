import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, ChangeNotice, Orientation, StateOf } from "@kirana-ui/core"
import type {
  ResizableLayoutChangeReason,
  ResizablePanelResizeReason,
  ResizableSizesChangeReason,
} from "@kirana-ui/core/reasons"
import { createResizable } from "@kirana-ui/core/resizable"
import type {
  Resizable as Controller,
  ResizableActions,
  ResizableLayout,
  ResizableSize,
} from "@kirana-ui/core/resizable"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { Part, controller, toSignal, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["resizable"]

const Context = createContext<Controller | null>(null)

function useResizable(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A Resizable part must be inside <Resizable.Group>")
  return made
}

export type GroupProps = PartComponentProps<
  "div",
  StateOf<Parts["group"]>,
  {
    orientation?: Orientation | undefined
    onSizesChange?:
      | ((sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) => void)
      | undefined
    onLayoutChange?:
      | ((layout: ResizableLayout, details: ChangeDetails<ResizableLayoutChangeReason>) => void)
      | undefined
    defaultLayout?: Readonly<Record<string, ResizableSize>> | undefined
    actionsRef?: { current: ResizableActions | null } | undefined
    keyboardStep?: number | undefined
    disabled?: boolean | undefined
    id?: string | undefined
  }
>

function Group(props: GroupProps): JSX.Element {
  const [local, rest] = split(props, [
    "orientation",
    "onSizesChange",
    "onLayoutChange",
    "defaultLayout",
    "actionsRef",
    "keyboardStep",
    "disabled",
    "id",
  ])
  const generated = createUniqueId()
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createResizable, { direction }), () => ({
    id: local.id ?? generated,
    orientation: local.orientation,
    keyboardStep: local.keyboardStep,
    disabled: local.disabled,
    defaultLayout: local.defaultLayout,
    actionsRef: local.actionsRef,
    onSizesChange: (sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) =>
      local.onSizesChange?.(sizes, details),
    onLayoutChange: (
      layout: ResizableLayout,
      details: ChangeDetails<ResizableLayoutChangeReason>
    ) => local.onLayoutChange?.(layout, details),
  }))
  return (
    <Context value={made}>
      <Part of={made.group} tag="div" {...rest} />
    </Context>
  )
}

export type PanelProps = PartComponentProps<
  "div",
  StateOf<Parts["panel"]>,
  {
    id?: string | undefined
    defaultSize?: ResizableSize | undefined
    minSize?: ResizableSize | undefined
    maxSize?: ResizableSize | undefined
    collapsible?: boolean | undefined
    collapsedSize?: ResizableSize | undefined
    onResize?:
      | ((size: number, details: ChangeNotice<ResizablePanelResizeReason>) => void)
      | undefined
  }
>

function Panel(props: PanelProps): JSX.Element {
  const [local, rest] = split(props, [
    "id",
    "defaultSize",
    "minSize",
    "maxSize",
    "collapsible",
    "collapsedSize",
    "onResize",
  ])
  const options = toSignal(() => ({
    id: local.id,
    defaultSize: local.defaultSize,
    minSize: local.minSize,
    maxSize: local.maxSize,
    collapsible: local.collapsible,
    collapsedSize: local.collapsedSize,
    onResize: (size: number, details: ChangeNotice<ResizablePanelResizeReason>) =>
      local.onResize?.(size, details),
  }))
  const part = useResizable().panel(() => defined(options.get()))
  return <Part of={part} tag="div" {...rest} />
}

export type HandleProps = PartComponentProps<
  "div",
  StateOf<Parts["handle"]>,
  { disabled?: boolean | undefined }
>

function Handle(props: HandleProps): JSX.Element {
  const [local, rest] = split(props, ["disabled"])
  const options = toSignal(() => ({ disabled: local.disabled }))
  const part = useResizable().handle(() => defined(options.get()))
  return <Part of={part} tag="div" {...rest} />
}

export const Resizable = { Group, Panel, Handle }
