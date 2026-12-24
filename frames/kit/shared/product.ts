import { holder, type Holder } from "./insert.ts"
import * as T from "../vendor/three.mjs"
import { bake, type BakeOptions } from "./bake.ts"
import { clamp, TAU, mix, type FrameProps, type Motion, type ObjectPose } from "./frame.ts"

export { T }

type DrawLabel=(ctx:CanvasRenderingContext2D,width:number,height:number)=>void
export function label(width:number,height:number,draw:DrawLabel){
  const canvas=document.createElement("canvas")
  canvas.width=width
  canvas.height=height
  draw(canvas.getContext("2d")!,width,height)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

/** A soft occlusion patch in world coordinates. Keep it outside the product
 * group, so a GLB contains the object alone and can be lit in another room. */
export function contact(scene:T.Object3D,width:number,depth:number,opacity=.46){
  const map=label(256,256,c=>{
    const v=c.createRadialGradient(128,128,0,128,128,128)
    for(const [t,a]of [[0,1],[.22,.94],[.44,.58],[.67,.16],[.86,.038],[1,0]])v.addColorStop(t,"rgba(0,0,0,"+a+")")
    c.fillStyle=v
    c.fillRect(0,0,256,256)
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({
    map,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  }))
  mesh.rotation.x=-Math.PI/2
  scene.add(mesh)
  return mesh
}

// An equirectangular radiance map with bright strips and dark flags. White
// and amber cards occupy different sides of the room. The long reflection
// lines make a turned edge legible even on a dark, polished part.
let environment:T.DataTexture|undefined
const roomWidth=768,roomHeight=384
let roomData:Uint16Array<ArrayBuffer>|undefined
let roomRow=0
function castRow(){
  const w=roomWidth,h=roomHeight,data=(roomData??=new Uint16Array(w*h*4)),y=roomRow++
  const panels=[
    // longitude, latitude, width, height, radiance, color, angle
    [.125,.4,.7,1.22,4.3,1,.895,.80,-.18],
    [-1.39,.32,.33,1.73,8.6,.89,.95,1,.058],
    [-1.665,.275,.06,1.68,6.4,.84,.94,1,.058],
    [.97,.56,.29,1.37,5.2,1,.92,.835,.16],
    [1.31,-.39,.79,.28,1.7,.94,.99,1,0],
    [2.33,.54,.75,.57,4.2,.86,.94,1,-.05],
    [2.85,.02,.065,2.05,10.4,1,.86,.64,.02],
    [-2.59,.31,.53,1.58,3.1,1,1,1,.13],
    [-.39,1.28,3.84,.25,5.6,1,.98,.94,0],
    [-.52,-.73,1.64,.13,1.21,1,.88,.68,.05],
  ]
  for(let x=0;x<w;x++){
    const longitude=TAU*((x+.5)/w-.5)
    const latitude=Math.PI*((y+.5)/h-.5)
    const ambient=.04+.126*Math.max(0,Math.sin(latitude))+.04*Math.abs(Math.sin(latitude*3))
    let r=ambient*.95,g=ambient,b=ambient*1.07
    for(const [a,e,width,height,power,red,green,blue,tilt]of panels){
      const offset=latitude-e
      const u=longitude-a+tilt*offset
      const distance=Math.max(Math.abs(u)-width/2,Math.abs(offset)-height/2)
      if(distance>.035)continue
      const energy=power*clamp(.5-distance*17)*(.98-.57*Math.abs(offset)/height)
      r+=red*energy;g+=green*energy;b+=blue*energy
    }
    const i=(y*w+x)*4
    data[i]=T.DataUtils.toHalfFloat(r)
    data[i+1]=T.DataUtils.toHalfFloat(g)
    data[i+2]=T.DataUtils.toHalfFloat(b)
    data[i+3]=T.DataUtils.toHalfFloat(1)
  }
}
function lightRoom(){
  if(environment)return environment
  while(roomRow<roomHeight)castRow()
  const texture=new T.DataTexture(roomData!,roomWidth,roomHeight,T.RGBAFormat,T.HalfFloatType)
  texture.mapping=T.EquirectangularReflectionMapping
  texture.colorSpace=T.LinearSRGBColorSpace
  texture.needsUpdate=true
  environment=texture
  return texture
}

function stage(){
  const scene=new T.Scene()
  scene.environment=lightRoom()
  scene.environmentIntensity=.82
  const object=new T.Group()
  const camera=new T.PerspectiveCamera(32,16/9,.02,200)
  camera.position.set(0,.45,7)
  camera.lookAt(0,0,0)
  const key=new T.DirectionalLight(0xfff4df,1.75)
  key.position.set(-3.5,5.8,4.66)
  const rim=new T.DirectionalLight(0xcbe2ff,2.14)
  rim.position.set(3.68,2,-3.84)
  const fill=new T.HemisphereLight(0xe2efff,0xe2c8b7,.55)
  scene.add(object,key,rim,fill)
  return {object,camera,scene,key,rim,fill}
}
export type Rig=ReturnType<typeof stage>
type Pose=(progress:number,props:FrameProps)=>void
/** Hold the camera from one moment and place the object small in the frame. */
export type Still={at:number;zoom:number;x?:number;y?:number}
let renderer:T.WebGLRenderer|null|undefined
function screen(){
  if(renderer!==undefined)return renderer
  const canvas=document.createElement("canvas")
  const context=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"})
  if(!context)return renderer=null
  const output=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true})
  output.setClearColor(0,0)
  output.toneMapping=T.ACESFilmicToneMapping
  output.toneMappingExposure=1
  output.outputColorSpace=T.SRGBColorSpace
  renderer=output
  return renderer
}

const wholeRest=50
export const idle=()=>new Promise<number>(resolve=>{
  if(typeof requestIdleCallback==="function"){
    requestIdleCallback(deadline=>resolve(deadline.timeRemaining()),{timeout:500})
    return
  }
  const {port1,port2}=new MessageChannel()
  port1.onmessage=()=>{
    port1.close()
    resolve(wholeRest)
  }
  port2.postMessage(0)
})
export async function unhurried(job:Iterable<unknown>,slice=5){
  await idle()
  let since=performance.now()
  for(const _ of job){
    if(performance.now()-since<slice)continue
    await idle()
    since=performance.now()
  }
}
function*castRoom(){
  while(roomRow<roomHeight)yield castRow()
}
function patient(tries=120){
  return async()=>{
    while(await idle()<wholeRest/2&&tries-->0);
  }
}
async function drained(r:T.WebGLRenderer){
  const gl=r.getContext() as WebGL2RenderingContext
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  gl.flush()
  if(!fence)return
  do await idle()
  while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
  gl.deleteSync(fence)
}
const texturesOf=(material:T.Material)=>[
  ...Object.values(material),
  ...(material instanceof T.ShaderMaterial?Object.values(material.uniforms).map(({value})=>value):[]),
].filter((value):value is T.Texture=>value instanceof T.Texture)

/** Author a reusable Three.js object and a deterministic camera move. One
 * transparent WebGL context serves every thumbnail, transition and shot.
 * Calling binary() samples the same pose for an editable glTF 2.0 file. */
export function product(setup:(rig:Rig)=>Pose|Generator<unknown,Pose>,subject?:Holder){
  const input=subject&&holder(subject)
  let exposure:((paint:()=>void)=>void)|undefined
  function cast(guest:Motion,settings:ObjectPose&{from:number;to:number}){
    const source=guest.model?.geometry
    if(!input||!source)throw new Error("Pair a stage with a 3D sculpture.")
    const mount=input
    const frame=new T.Group()
    frame.name=guest.name
    let ready=false
    return (u:number,p:FrameProps,render:()=>void)=>{
      const previous=exposure
      exposure=paint=>{
        // Measure one fixed pose so a moving lid never shrinks the product.
        if(!ready){
          mount.frame(frame,source(settings.from,p) as T.Object3D,settings)
          ready=true
        }
        const geometry=source(mix(settings.from,settings.to,u),p) as T.Object3D
        mount.expose(frame,geometry,paint)
      }
      try{render()}finally{exposure=previous}
    }
  }
  let rig:Rig|undefined
  let pose:Pose|undefined
  let building:Generator|undefined
  function*build(){
    const next=stage()
    const made=setup(next)
    pose=typeof made==="function"?made:yield*made
    input?.attach(next.object)
    rig=next
  }
  const parts=()=>building??=build()
  function sample(t:number,p:FrameProps){
    if(!rig)for(const _ of parts());
    if(!rig||!pose)throw new Error("The 3D object could not be built.")
    pose(clamp(t),p)
    rig.camera.updateProjectionMatrix()
    rig.scene.updateMatrixWorld(true)
    return rig
  }
  return {
    format:"glb" as const,
    geometry:(t:number,p:FrameProps)=>sample(t,p).object,
    ...(input?{slot:input.slot,cast}:{}),
    sample,
    async warm(p:FrameProps){
      const quiet=patient()
      await unhurried(castRoom())
      await quiet()
      const r=screen()
      if(!r)return
      await unhurried(parts())
      await quiet()
      const {scene,camera}=sample(0,p)
      await quiet()
      const meshes:T.Mesh[]=[]
      scene.traverse(node=>{if(node instanceof T.Mesh&&node.visible)meshes.push(node)})
      const coats=new Set<unknown>()
      for(const part of meshes){
        if(coats.has(part.material))continue
        coats.add(part.material)
        await r.compileAsync(part,camera,scene)
        await drained(r)
      }
      const textures=new Set(meshes.flatMap(({material})=>[material].flat().flatMap(texturesOf)))
      for(const texture of textures){
        r.initTexture(texture)
        await drained(r)
      }
      const cast=meshes.map(part=>part.layers.mask)
      const only=(shown:(part:T.Mesh)=>boolean)=>meshes.forEach((part,i)=>part.layers.mask=shown(part)?cast[i]:0)
      if(r.domElement.width!==1600)r.setSize(1600,900,false)
      for(const part of meshes){
        only(other=>other===part)
        try{r.render(scene,camera)}finally{only(()=>true)}
        await drained(r)
      }
    },
    draw(c:CanvasRenderingContext2D,t:number,p:FrameProps,still?:Still){
      const r=screen()
      if(!r){
        c.save()
        c.fillStyle=p.ink
        c.font='550 42px "Geist Variable",sans-serif'
        c.textAlign="center"
        c.fillText("Enable WebGL 2 to view "+p.title,800,450,1360)
        c.restore()
        return
      }
      let held:T.PerspectiveCamera|undefined
      if(still){
        held=sample(still.at,p).camera.clone()
        held.zoom=still.zoom
        held.setViewOffset(1600,900,800-(still.x??800),450-(still.y??450),1600,900)
        held.updateProjectionMatrix()
        held.updateMatrixWorld(true)
      }
      const {scene,camera:moving}=sample(t,p)
      const camera=held??moving
      const m=c.getTransform()
      const width=clamp(Math.ceil(100*Math.hypot(m.a,m.b))*16,320,3840)
      if(r.domElement.width!==width)r.setSize(width,width*9/16,false)
      if(exposure)exposure(()=>r.render(scene,camera))
      else r.render(scene,camera)
      r.getContext().flush()
      c.drawImage(r.domElement,0,0,1600,900)
    },
    async binary(t:number,p:FrameProps,motion?:BakeOptions):Promise<ArrayBuffer>{
      if(motion)return bake(progress=>sample(progress,p),t,motion)
      const {object}=sample(t,p)
      const snapshot=object.clone()
      const file=await new T.GLTFExporter().parseAsync(snapshot,{binary:true,onlyVisible:true,trs:true})
      if(!(file instanceof ArrayBuffer))throw new Error("Three.js could not write a binary glTF file.")
      return file
    },
  }
}
