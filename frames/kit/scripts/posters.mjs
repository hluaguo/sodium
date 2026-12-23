import { chromium } from "playwright-core"
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { tmpdir } from "node:os"
import { entries } from "./frames.mjs"
import { pageFor, root, films, readProps } from "./portable.mjs"
import { loadFilm } from "./direct.mjs"

const catalog=await entries()
const ids=process.argv.slice(2)
const plates=catalog.filter(p=>!p.music).map(({id,path})=>({id,path}))
const dir=mkdtempSync(join(tmpdir(),"sodium-posters-"))
const executablePath=[process.env.CHROME_PATH,"/usr/bin/chromium","/usr/bin/google-chrome","/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath})
async function still(id,html,category,size) {
  const folder=join(root,"kit/library",category)
  mkdirSync(folder,{recursive:true})
  const file=join(dir,id+".html")
  writeFileSync(file,html)
  const page=await browser.newPage({offline:true})
  try{
    await page.goto(pathToFileURL(file).href)
    await page.waitForFunction(()=>!!window.framesPiece||!!window.framesError)
    const data=await page.evaluate(width=>{
      const {framesError,framesPiece}=window
      if(framesError)throw new Error(framesError)
      const {canvas,motion,player,paint,seekMedia}=framesPiece
      return seekMedia(player.props.images,motion.duration*motion.poster).then(()=>{
        canvas.width=width
        canvas.height=width*9/16
        paint(canvas.getContext("2d"),motion,motion.poster,player.props)
        return canvas.toDataURL("image/webp",.94).split(",")[1]
      })
    },size)
    writeFileSync(join(folder,id+".webp"),Buffer.from(data,"base64"))
    console.log(category+" · "+id)
  }finally{await page.close()}
}
try{
  for(const {id,path}of plates)if(!ids.length||ids.includes(id))await still(id,pageFor(path),"posters",960)
  for(const {id} of films())if(!ids.length||ids.includes(id)){
    const {entry,bundle,film}=await loadFilm(join(root,"kit/films",id+".json"))
    await still(id,pageFor(entry,readProps(film,{}),bundle(),{},{captions:false}),"covers",512)
  }
}finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
