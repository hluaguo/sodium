import { chromium } from "playwright-core"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { graph, lookup, dataURL, typefaces, root } from "../kit/scripts/portable.mjs"
import { entries } from "../kit/scripts/frames.mjs"
import { setLabel, sets, setSlug } from "../kit/registry.ts"

const catalog=await entries()

export const setBoards=output=>boards(output,sets.map(name=>
  [setSlug(name),setLabel(name),catalog.filter(entry=>entry.tags.includes(name)).map(entry=>entry.id)]))

async function boards(output,groups){
  const all=groups.flatMap(row=>row[2].map(lookup))
  const files=graph([...all,"kit/shared/layout.ts"])
  const imports=Object.fromEntries([...files].map(([name,source])=>[name,dataURL("text/javascript",source.code)]))
  const executablePath=[process.env.CHROME_PATH,"/usr/bin/chromium","/usr/bin/google-chrome","/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p=>p&&existsSync(p))
  const browser=await chromium.launch({executablePath})
  mkdirSync(output,{recursive:true})
  try{
    const page=await browser.newPage({offline:true})
    await page.setContent('<style>'+typefaces().inline+'</style><script type="importmap">'+JSON.stringify({imports})+'</script>')
    for(const [slug,name,ids] of groups){
      const data=await page.evaluate(async({name,paths})=>{
        const {paint}=await import("kit/shared/frame.ts")
        const {loadFonts}=await import("kit/shared/fonts.ts")
        const {title,surfaceRect,line}=await import("kit/shared/layout.ts")
        const pieces=await Promise.all(paths.map(async file=>(await import(file)).default))
        await Promise.all([...pieces.map(p=>p.prepare?.()),loadFonts()])
        const canvas=document.createElement("canvas")
        canvas.width=2400;canvas.height=1880
        const c=canvas.getContext("2d")
        const ink="#141415",gray="#626266"
        surfaceRect(c,0,0,2400,1880,"#f6f6f4")
        c.fillStyle=ink
        c.save()
        c.translate(65,61)
        c.scale(1.4,1.4)
        c.fill(new Path2D("M1 9 8 7v18l-7-2zm10-3 8-2v24l-8-2zm11-3 11-3v32l-11-3z"))
        c.restore()
        title(c,"Sodium Frames",128,96,39,ink,{weight:620,tracking:-.046})
        const columns=Math.ceil(Math.sqrt(pieces.length))
        title(c,pieces.length+" pieces",2334,95,26,gray,{align:"right",font:"mono"})
        title(c,name,58,240,137,ink,{weight:610,tracking:-.071,font:"display"})
        const chip=document.createElement("canvas")
        chip.width=1152;chip.height=648
        const g=chip.getContext("2d")
        c.imageSmoothingQuality="high"
        const stride=2288/columns,w=stride-24,h=w*9/16
        for(const [i,piece] of pieces.entries()){
          paint(g,piece,piece.poster)
          const x=68+(i%columns)*stride,y=304+Math.floor(i/columns)*1464/columns
          c.save();c.beginPath();c.roundRect(x,y,w,h,13);c.clip()
          c.drawImage(chip,x,y,w,h);c.restore()
          title(c,piece.id,x+1,y+h+32,23,ink,{font:"mono",tracking:-.045,weight:510})
          title(c,piece.music?"BGM":Number(piece.duration.toFixed(2))+"s",x+w-1,y+h+32,22,gray,{font:"mono",align:"right"})
        }
        line(c,68,1780,2332,1780,"#c6c6c4",2)
        const command="sodium frames add "+pieces[0].id+" --to ./src"
        title(c,command,68,1842,29,ink,{font:"mono",tracking:-.035})
        return canvas.toDataURL().split(",")[1]
      },{name,paths:ids.map(lookup)})
      writeFileSync(join(output,slug+".png"),Buffer.from(data,"base64"))
    }
  }finally{await browser.close()}
  return groups.map(([slug,name])=>"["+name+"](./"+slug+".png)").join(" · ")
}

if(process.argv[1]===join(root,"launch/boards.mjs"))await setBoards(join(root,"dist/launch"))
