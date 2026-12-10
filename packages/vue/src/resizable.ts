import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, ChangeNotice, Orientation } from "@kirana-ui/core"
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
  ResizablePanelOptions,
  ResizableProps,
  ResizableSize,
} from "@kirana-ui/core/resizable"
import { defineComponent, h, useId } from "vue"
import type { PropType } from "vue"

import { useDirectionAround } from "./direction-context.ts"
import { context, controller, optional, partComponent, toSignal } from "./runtime.ts"
import type { PartComponent, PartComponentProps, StatesOf } from "./runtime.ts"

type State = StatesOf<"resizable">

const scope = context<Controller>("Resizable")

const GroupElement = partComponent("ResizableGroupElement", "div", () => scope.use().group)

export type GroupProps = Omit<ResizableProps, "id" | "onSizesChange" | "onLayoutChange"> & {
  id?: string | undefined
} & PartComponentProps

export type GroupEmits = {
  /**
   * The panels are about to be resized: each one's share, in order. `details.cancel()` keeps
   * them as they were.
   */
  sizesChange: (sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) => void
  /**
   * Next, the panels are about to be resized: each share by its panel's `id`. `details.cancel()`
   * keeps them as they were.
   */
  layoutChange: (
    layout: ResizableLayout,
    details: ChangeDetails<ResizableLayoutChangeReason>
  ) => void
}

/**
 * `@sizes-change="(sizes, details) => …"` and `@layout-change="(layout, details) => …"` as the
 * panels are resized.
 */
const Group = defineComponent({
  name: "ResizableGroup",
  inheritAttrs: false,
  props: {
    orientation: String as PropType<Orientation>,
    defaultLayout: {
      type: Object as PropType<Readonly<Record<string, ResizableSize>>>,
      default: undefined as unknown,
    },
    actionsRef: {
      type: Object as PropType<{ current: ResizableActions | null }>,
      default: undefined as unknown,
    },
    keyboardStep: Number,
    disabled: Boolean,
    id: String,
  },
  emits: ["sizesChange", "layoutChange"],
  setup(props, { attrs, slots, emit }) {
    const generated = useId()
    const direction = useDirectionAround()
    scope.provide(
      controller(within(createResizable, { direction }), () => ({
        id: props.id ?? generated,
        orientation: props.orientation,
        defaultLayout: props.defaultLayout as ResizableProps["defaultLayout"],
        actionsRef: props.actionsRef as ResizableProps["actionsRef"],
        keyboardStep: props.keyboardStep,
        disabled: props.disabled,
        onSizesChange: (sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) =>
          emit("sizesChange", sizes, details),
        onLayoutChange: (
          layout: ResizableLayout,
          details: ChangeDetails<ResizableLayoutChangeReason>
        ) => emit("layoutChange", layout, details),
      }))
    )
    return () => h(GroupElement, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["group"], GroupProps, GroupEmits>

export interface PanelProps extends Omit<ResizablePanelOptions, "onResize">, PartComponentProps {}

export type PanelEmits = {
  /** Its share changed, in hundredths of the group. */
  resize: (size: number, details: ChangeNotice<ResizablePanelResizeReason>) => void
}

const SIZE = [Number, String] as PropType<ResizableSize>

/** `@resize="(size, details) => …"` once its share has changed. */
const Panel = defineComponent({
  name: "ResizablePanel",
  inheritAttrs: false,
  props: {
    id: String,
    defaultSize: SIZE,
    minSize: SIZE,
    maxSize: SIZE,
    collapsible: Boolean,
    collapsedSize: SIZE,
  },
  emits: ["resize"],
  setup(props, { attrs, slots, emit }) {
    const options = toSignal(() => ({
      ...props,
      onResize: (size: number, details: ChangeNotice<ResizablePanelResizeReason>) =>
        emit("resize", size, details),
    }))
    const part = scope.use().panel(() => defined(options.get()))
    const Element = partComponent("ResizablePanelElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["panel"], PanelProps, PanelEmits>

export interface HandleProps extends PartComponentProps {
  disabled?: boolean | undefined
}

const Handle = defineComponent({
  name: "ResizableHandle",
  inheritAttrs: false,
  props: { disabled: optional(Boolean) },
  setup(props, { attrs, slots }) {
    const options = toSignal(() => ({ disabled: props.disabled }))
    const part = scope.use().handle(() => defined(options.get()))
    const Element = partComponent("ResizableHandleElement", "div", () => part)
    return () => h(Element, attrs, slots)
  },
}) as unknown as PartComponent<"div", State["handle"], HandleProps>

export const Resizable = { Group, Panel, Handle }
