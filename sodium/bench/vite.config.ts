import { fileURLToPath } from "node:url"
import { frameworkAppConfig } from "../scripts/framework-vite.ts"

/** Builds a production benchmark app: BENCH_APP=solid or react. */
const framework = process.env.BENCH_APP === "react" ? "react" : "solid"
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default frameworkAppConfig(framework, here(`./${framework}`), here(`./dist/${framework}`))
