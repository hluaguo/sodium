import { defineConfig, type Plugin } from "vite"
import { execFile } from "node:child_process"
import { createReadStream } from "node:fs"
import { resolve } from "node:path"
import { promisify } from "node:util"

const exec = promisify(execFile)

function registry(): Plugin {
  return {
    name:"frames-catalog",
    configureServer(server) {
      const fresh = (path: string) => {
        if (/\/kit\/(primitives|sculptures|motions|transitions|sequences|bgm)\//.test(path)) server.environments.client.moduleGraph.invalidateAll()
      }
      server.watcher.on("add",fresh).on("unlink",fresh)
      let build = Promise.resolve()
      server.middlewares.use((req,res,next)=>{
        const file = (req.url ?? "").split("?")[0].replace(/^\//,"")
        const audio = /^audio\/([a-z0-9-]+)\.js$/.exec(file)
        if(!audio && file!=="registry.json")return next()
        const task = build.then(async()=>{
          await exec(process.execPath,["kit/scripts/build.ts",audio?"audio/"+audio[1]:file],{cwd:server.config.root})
          res.setHeader("Content-Type",audio?"application/javascript":"application/json")
          createReadStream(resolve(server.config.root,"dist",file)).on("error",next).pipe(res)
        })
        build=task.catch(error=>{next(error)})
      })
    },
  }
}

export default defineConfig(({mode})=>({

  base: "./",
  publicDir: false,
  plugins:[registry()],
  optimizeDeps: { entries: ["index.html"] },
  server: { host: "127.0.0.1", port: 4174, strictPort: true, hmr: false },
  preview: { host: "127.0.0.1", port: 4175 },
  build: {
    target: "es2023",
    outDir: mode==="offline"?"node_modules/.frames-offline":"dist",
    modulePreload:false,
    assetsInlineLimit: mode==="offline"?8_000_000:4096,
    cssCodeSplit:false,
    rolldownOptions: { output: { codeSplitting:mode!=="offline" } },
  },
}))
