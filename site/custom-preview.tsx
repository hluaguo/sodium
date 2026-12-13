import { onSettled } from "solid-js"
import { getItem } from "./lib/catalog"
import { fitPreview } from "./lib/fit-preview"
import { readControls } from "./lib/playground-settings"
import { playgrounds } from "./playgrounds"

export function configuredExample(id: string, hash: string) {
  const item = getItem(id)
  const Demo = playgrounds[id]?.Demo
  if (!item?.controls?.length || !Demo) return
  const values = readControls(item.controls, hash)
  return function CustomPreview() {
    let frame!: HTMLDivElement
    let content!: HTMLDivElement
    onSettled(() => fitPreview(frame, content, { layoutWidth: 34 * 16 }))
    return (
      <div class="fit-preview-frame" ref={frame}>
        <div class="fit-preview-content" ref={content}>
          <Demo v={values} />
        </div>
      </div>
    )
  }
}
