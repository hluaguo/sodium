import { fileURLToPath } from "node:url"
import { frameworkAppConfig } from "../../scripts/framework-vite.ts"

const framework = process.env.PARITY_FRAMEWORK === "react" ? "react" : "solid"
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default frameworkAppConfig(framework, here(`./${framework}`), here(`./dist/${framework}`))
