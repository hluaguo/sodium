import { render } from "@solidjs/web"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@registry/shared/styles/theme.css"
import "@fontsource-variable/archivo"
import "@fontsource-variable/inter"
import "@fontsource/ibm-plex-mono/400.css"
import "@fontsource/ibm-plex-mono/500.css"
import "@fontsource/ibm-plex-mono/600.css"
import "./site.css"
import { registerTools } from "@ui-sdk/solid/agent"
import { agent } from "./agent"
import { App } from "./app"

registerTools(agent, { allow: () => true })

const root = document.getElementById("app")!
root.replaceChildren()
render(() => <App />, root)
