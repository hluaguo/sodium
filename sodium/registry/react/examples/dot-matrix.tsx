import { DotMatrix, type DotMatrixPattern, type DotMatrixSize, type DotMatrixStatus } from "@/components/ui/dot-matrix"

export function Example(props: { pattern?: DotMatrixPattern; status?: DotMatrixStatus; size?: DotMatrixSize } = {}) {
  return <DotMatrix pattern={props.pattern ?? "spiral"} status={props.status ?? "loading"} size={props.size ?? "lg"} />
}
