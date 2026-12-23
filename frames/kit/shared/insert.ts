import * as T from "../vendor/three.mjs"
import type { ObjectPose, ObjectSlot } from "./frame.ts"

export type Holder = {slot:string;size:[number,number,number]}

function dispose(root:T.Object3D){
  const textures=new Set<T.Texture>()
  const materials=new Set<T.Material>()
  const shapes=new Set<T.BufferGeometry>()
  root.traverse(node=>{
    if(!(node instanceof T.Mesh||node instanceof T.Line||node instanceof T.Points))return
    shapes.add(node.geometry)
    for(const mat of Array.isArray(node.material)?node.material:[node.material]){
      materials.add(mat)
      for(const value of Object.values(mat))if(value instanceof T.Texture)textures.add(value)
    }
    if(node instanceof T.SkinnedMesh)node.skeleton.dispose()
  })
  for(const texture of textures){
    texture.dispose()
    texture.source.data?.close?.()
  }
  for(const mat of materials)mat.dispose()
  for(const shape of shapes)shape.dispose()
}

function align(node:T.Object3D,size:Holder["size"],{turn=0,scale=1}:ObjectPose){
  if(!Number.isFinite(turn)||!Number.isFinite(scale)||scale<=0)throw new Error("Use degrees for turn and a positive multiplier for scale.")
  node.scale.setScalar(1)
  node.position.set(0,0,0)
  node.rotation.y=T.MathUtils.degToRad(turn)
  // Placement must be independent of the current shot pose and parent rig.
  const parent=node.parent
  node.removeFromParent()
  node.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(node,true)
  if(parent)parent.add(node)
  const extent=bounds.getSize(new T.Vector3()).toArray()
  const fit=Math.min(...size.map((span,i)=>extent[i]>0?span/extent[i]:Infinity))
  if(!(fit>0&&Number.isFinite(fit)))throw new Error("Choose a GLB with visible geometry.")
  node.scale.setScalar(fit*scale)
  bounds.getCenter(node.position).multiplyScalar(-fit*scale)
  node.updateMatrixWorld(true)
}

async function decode(source:ArrayBuffer){
  if(source.byteLength<20||new DataView(source).getUint32(0,true)!==0x46546c67){
    throw new Error("Choose a glTF 2.0 binary file with embedded meshes and textures.")
  }
  const manager=new T.LoadingManager()
  manager.setURLModifier(url=>{
    if(url.startsWith("blob:")||url.startsWith("data:"))return url
    throw new Error("Embed the geometry and texture files inside your GLB.")
  })
  const {scene}=await new T.GLTFLoader(manager).parseAsync(source,"")
  const excluded:T.Object3D[]=[]
  scene.traverse(node=>{if(node instanceof T.Light||node instanceof T.Camera)excluded.push(node)})
  for(const node of excluded)node.removeFromParent()
  const wrapper=new T.Group()
  wrapper.name="Imported product"
  wrapper.add(scene)
  return wrapper
}

export function holder(config:Holder){
  let anchor:T.Object3D|undefined,content:T.Group|undefined
  let defaults:T.Object3D[]=[]
  let revision=0
  function swap(next?:T.Group){
    if(content){content.removeFromParent();dispose(content)}
    content=next
    if(!anchor)return
    for(const node of defaults)node.removeFromParent()
    if(content)anchor.add(content)
    else if(defaults.length)anchor.add(...defaults)
  }
  const slot:ObjectSlot={
    name:config.slot,size:config.size,
    async load(source,pose={}){
      const request=++revision
      const next=await decode(source)
      if(request!==revision){dispose(next);return}
      try{align(next,config.size,pose)}catch(error){dispose(next);throw error}
      swap(next)
    },
    pose(settings){if(content)align(content,config.size,settings)},
    reset(){revision++;swap()},
  }
  return {
    slot,
    // Borrow the posed scene graph only for the exposure. A local GLB
    // takes priority. The creator's grouping and coordinates are restored
    // before another preview or the other side of a transition draws.
    expose(target:T.Group,subject:T.Object3D,paint:()=>void){
      if(content||!anchor){paint();return}
      const parent=subject.parent
      const index=parent?.children.indexOf(subject)??-1
      target.add(subject)
      for(const node of defaults)node.removeFromParent()
      anchor.add(target)
      try{paint()}finally{
        target.removeFromParent()
        subject.removeFromParent()
        if(parent){
          parent.add(subject)
          if(index>=0)parent.children.splice(index,0,parent.children.pop()!)
        }
        if(defaults.length)anchor.add(...defaults)
      }
    },
    frame(target:T.Group,subject:T.Object3D,pose:ObjectPose){
      const snapshot=subject.clone(true)
      target.add(snapshot)
      try{align(target,config.size,pose)}finally{target.remove(snapshot)}
    },
    attach(root:T.Group){
      anchor=root.getObjectByName(config.slot)
      if(!anchor)throw new Error("Missing product group “"+config.slot+"”.")
      defaults=anchor.children.slice()
      if(content){
        for(const node of defaults)node.removeFromParent()
        anchor.add(content)
      }
    },
  }
}
