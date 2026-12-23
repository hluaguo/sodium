import { byId, catalog } from "./catalog.ts"
import type { Product } from "../shared/direct.ts"
import { objectSlots } from "../shared/objects.ts"
import type { Motion } from "../shared/frame.ts"
import type { Player } from "../shared/playback.ts"
import { el, esc, icon } from "./ui.ts"
import { quote } from "./cli.ts"

/** The artwork stays in memory. The copied command contains a filename only. */
export function objectPicker(container:HTMLElement,motion:Motion,player:Player,onChange:()=>void,signal:AbortSignal,onCast?:(config?:Product)=>void){
  const slots=Object.entries(objectSlots(motion))
  const inputs=slots.map(([id,slot])=>{
    const panel=document.createElement("div")
    const unit=slot.name.toLowerCase()
    const label="Replace "+unit+" · GLB"
    panel.className="object-input"
    const guests=onCast?catalog.filter(item=>item.model?.geometry&&!item.model.slot&&item.id!==motion.id)
      .sort((a,b)=>a.name.localeCompare(b.name)):[]
    panel.innerHTML=(guests.length?'<label class="cast-choice"><span>Product</span><select aria-label="Product sculpture"><option value="">Original '+esc(unit)+'</option>'+
      guests.map(guest=>'<option value="'+guest.id+'">'+esc(guest.name)+'</option>').join("")+'</select></label>':"")+
      '<div class="media-row"><label class="media-picker">'+icon("cube")+'<span>'+esc(label)+'</span>'+
      '<input type="file" accept=".glb,model/gltf-binary" aria-label="'+esc(label)+'"></label>'+
      '<button class="clear-images" hidden>Restore</button></div>'+
      '<p role="status">Use a self-contained 3D model. The rig keeps its original lighting and camera.</p>'+
      '<div class="object-pose" hidden><label>Turn<input type="range" min="-180" max="180" step="1" value="0"><output>0°</output></label>'+
      '<label>Scale<input type="range" min="25" max="200" step="1" value="100"><output>100%</output></label></div>'
    container.append(panel)
    const guest=panel.querySelector("select")
    const input=el<HTMLInputElement>('[type="file"]',panel)
    const name=el(".media-picker span",panel),status=el("p",panel)
    const restore=el("button",panel),settings=el(".object-pose",panel)
    const [turn,scale]=settings.querySelectorAll("input")
    const [degrees,percent]=settings.querySelectorAll("output")
    const hint=status.textContent!
    let file="",request=0
    function refresh(){
      player.redraw()
      onChange()
    }
    function pose(){
      degrees.value=turn.value+"°"
      percent.value=scale.value+"%"
      const settings={turn:turn.valueAsNumber,scale:scale.valueAsNumber/100}
      if(guest?.value)onCast?.({use:guest.value,frame:"poster",...settings,props:{title:"$title"}})
      else slot.pose(settings)
      refresh()
    }
    turn.oninput=scale.oninput=pose
    function reset(){
      request++
      slot.reset()
      if(guest)guest.value=""
      if(!signal.aborted)onCast?.()
      name.textContent=label
      file=input.value=""
      restore.hidden=settings.hidden=true
      status.textContent=hint
      turn.value="0";scale.value="100"
    }
    function changeGuest(id:string,rotation="0",size="100"){
      if(!guest)return
      player.pause()
      reset()
      const item=guests.find(g=>g.id===id)
      if(!item){refresh();return}
      guest.value=item.id
      turn.value=rotation;scale.value=size
      status.textContent=item.name+" uses this stage’s camera, lights and motion. Adjust the angle or scale for a closer fit."
      restore.hidden=settings.hidden=false
      pose()
    }
    if(guest)guest.onchange=()=>changeGuest(guest.value)
    restore.onclick=()=>{reset();refresh()}
    input.onchange=async()=>{
      const source=input.files?.[0]
      if(!source)return
      const token=++request
      player.pause()
      status.textContent="Opening "+source.name+"…"
      input.value=""
      try{
        const bytes=await source.arrayBuffer()
        if(signal.aborted||token!==request)return
        await slot.load(bytes)
        if(signal.aborted||token!==request)return
        if(guest)guest.value=""
        onCast?.()
        name.textContent=file=source.name
        status.textContent="Fitted to "+slot.size.join(" × ")+" units. Adjust the angle or scale to fine-tune the placement."
        restore.hidden=settings.hidden=false
        turn.value="0";scale.value="100"
        pose()
      }catch(error){
        if(!signal.aborted&&token===request)status.textContent=error instanceof Error?error.message:"Choose a GLB with embedded geometry and textures."
      }
    }
    signal.addEventListener("abort",reset,{once:true})
    return {
      reset,changeGuest,
      flags:()=>file||guest?.value?[file?"--object "+quote((slots.length>1?id+"=":"")+file):"--cast "+guest!.value,
        ...(turn.valueAsNumber!==0?["--turn="+turn.value]:[]),
        ...(scale.valueAsNumber!==100?["--scale "+scale.valueAsNumber/100]:[])]:[],
    }
  })
  return {
    reset(){for(const input of inputs)input.reset()},
    restore(query:URLSearchParams){
      const id=query.get("cast")
      if(id&&byId.has(id))inputs[0]?.changeGuest(id,query.get("turn")??"0",String(Number(query.get("scale")??1)*100))
    },
    flags(){
      const active=inputs.map(input=>input.flags()).filter(row=>row.length)
      return active.length>1?active.map(row=>row[0]):active.flat()
    },
  }
}
