import { render } from "@solidjs/web"
import "@registry/shared/styles/theme.css"
import "./site.css"
// Create the agent bridge before anything renders, so every component registers.
import "./agent"
import { App } from "./app"

const root = document.getElementById("app")!
// The static HTML written at build time is for crawlers and readers without JavaScript.
root.replaceChildren()
render(() => <App />, root)
