import { createSignal, lazy, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { groups } from "@registry/groups"
import { getItem } from "../lib/catalog"
import { previewDemos } from "../lib/examples"
import type { LibraryItem } from "../lib/library-index"
import { isShelf } from "../lib/shelf"
import { playgrounds } from "../playgrounds"
import { path } from "../router"
import { FitPreview } from "./home-showcase"

const PrimitiveDemo = lazy(() => import("./primitive-demo"))
const MotionScene = lazy(() => import("./motion-scene"))

function InterfacePreview(props: { item: LibraryItem; anchor: HTMLAnchorElement }) {
  const item = getItem(props.item.name)!
  if (props.item.group === "Motion") return <MotionScene name={item.name} trigger={() => props.anchor} />
  if (item.layer === "primitive") {
    if (groups.primitive.Controls.includes(item.name)) return <PrimitiveDemo name={item.name} title={item.title} />
    return (
      <div class="shelf-function">
        <code>{item.name}.ts</code>
        <p>{item.description}</p>
      </div>
    )
  }
  if (item.layer === "template") {
    return (
      <FitPreview item={item.name} layoutWidth={1280}>
        <div class="shelf-viewport">
          <Dynamic component={previewDemos[item.name]} />
        </div>
      </FitPreview>
    )
  }
  const block = item.layer === "block"
  const defaults = Object.fromEntries((item.controls ?? []).map((field) => [field.name, field.default]))
  return (
    <FitPreview block={block} item={item.name} layoutWidth={block ? 920 : item.showcase ? 640 : 360}>
      <Show when={item.layer === "component"} fallback={<Dynamic component={previewDemos[item.name]} />}>
        <Dynamic component={playgrounds[item.name]?.Demo} v={defaults} />
      </Show>
    </FitPreview>
  )
}

export default function DemoPreview(props: { item: LibraryItem; anchor: HTMLAnchorElement }) {
  const [loaded, setLoaded] = createSignal(false)
  onSettled(() => {
    const show = () => setLoaded(true)
    const demo = previewDemos[props.item.name]
    if (demo) void demo.preload().then(show, show)
    else show()
  })
  return (
    <Show when={loaded() && isShelf(path())}>
      <InterfacePreview item={props.item} anchor={props.anchor} />
    </Show>
  )
}
