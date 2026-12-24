import { renderToString } from "@solidjs/web"
import { itemId } from "./lib/add-command"
import BenchList from "./lib/bench-list"
import { getItem } from "./lib/catalog"
import { SiteChrome } from "./site-chrome"
import { BenchPage } from "./pages/bench-head"

export function firstPaint(path: string, name: string) {
  return renderToString(() => (
    <div class="shell" data-first-paint="">
      <SiteChrome path={path} />
      <div class="bench">
        <BenchList id={itemId(name)} preview />
        <main class="main" aria-busy="true">
          <BenchPage item={getItem(name)!} />
        </main>
      </div>
    </div>
  ))
}
