import type { StateOf } from "@kirana-ui/core"
import { createQrCode } from "@kirana-ui/core/qr-code"
import type { QrCode as Controller, QrCorrection } from "@kirana-ui/core/qr-code"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, createUniqueId, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { Part, controller, split } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["qrCode"]

const Context = createContext<Controller | null>(null)

function useQrCode(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A QrCode part must be inside <QrCode.Root>")
  return made
}

export type RootProps = PartComponentProps<
  "div",
  StateOf<Parts["root"]>,
  { value: string; correction?: QrCorrection | undefined; id?: string | undefined }
>

function Root(props: RootProps): JSX.Element {
  const [local, rest] = split(props, ["value", "correction", "id"])
  const generated = createUniqueId()
  const made = controller(createQrCode, () => ({
    id: local.id ?? generated,
    value: local.value,
    correction: local.correction,
  }))
  return (
    <Context value={made}>
      <Part of={made.root} tag="div" {...rest} />
    </Context>
  )
}

export type FrameProps = PartComponentProps<"svg", StateOf<Parts["frame"]>>
export type PatternProps = PartComponentProps<"path", StateOf<Parts["pattern"]>>

const Frame = (props: FrameProps) => <Part of={useQrCode().frame} tag="svg" {...props} />
const Pattern = (props: PatternProps) => <Part of={useQrCode().pattern} tag="path" {...props} />

export const QrCode = { Root, Frame, Pattern }
