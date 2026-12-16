import { render } from "@solidjs/web"
import "./fonts-preview.css"
import "@registry/shared/styles/theme.css"
import "./fonts.css"
import "./site.css"
import { registerTools } from "@ui-sdk/solid/agent"
import { agent } from "./agent"
import { App } from "./app"

registerTools(agent, { allow: () => true })

const root = document.getElementById("app")!
root.replaceChildren()
render(() => <App />, root)
