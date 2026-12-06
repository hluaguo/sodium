import { render } from "@solidjs/web"
import "@registry/shared/styles/theme.css"
import "./site.css"
// Create the agent bridge before anything renders, so every component registers.
import "./agent"
import { App } from "./app"

render(() => <App />, document.getElementById("app")!)
