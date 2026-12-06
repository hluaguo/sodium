import { render } from "@solidjs/web"
import "@registry/styles/theme.css"
import "./site.css"
// Create the agent bridge before anything renders, so every component registers.
import "./agent"
import { App } from "./app"
import { installSpotlight } from "./lib/motion"

installSpotlight()

render(() => <App />, document.getElementById("app")!)
