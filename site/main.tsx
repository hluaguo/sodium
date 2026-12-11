import { render } from "@solidjs/web"
import "@registry/shared/styles/theme.css"
import "./site.css"
import "./agent"
import { App } from "./app"

const root = document.getElementById("app")!
root.replaceChildren()
render(() => <App />, root)
