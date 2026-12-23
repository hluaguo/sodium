import * as T from "../vendor/three.mjs"
import { frameCount } from "./cadence.ts"

/** glTF stores transforms and shape weights. Keep material animation, room
 * light, 2D graphics and sound in the rendered film. All rotation samples
 * are quaternions in the same hemisphere as the previous frame. */
export type BakeOptions = {duration:number;fps?:number;name?:string}

type Pose={object:T.Group;camera:T.PerspectiveCamera}
type Key="position"|"quaternion"|"scale"
type Track={node:T.Object3D;target:T.Object3D;key:Key;values:Float32Array;changes:boolean}
const attributes=["position","quaternion","scale"] as const

function channels(nodes:T.Object3D[],targets:T.Object3D[],count:number){
  const result:Track[]=[]
  nodes.forEach((node,i)=>{
    for(const key of attributes)result.push({node,key,target:targets[i],values:new Float32Array(count*(key==="quaternion"?4:3)),changes:false})
  })
  return result
}

function sampleChannel(row:Track,k:number){
  const {node,key,values}=row
  const width=key==="quaternion"?4:3
  const i=k*width
  if(key==="scale"&&!node.visible)values.fill(.0000001,i,i+3)
  else node[key].toArray(values,i)
  if(k&&width===4){
    let dot=0
    for(let j=0;j<4;j++)dot+=values[i+j]*values[i+j-4]
    if(dot<0)for(let j=0;j<4;j++)values[i+j]*=-1
  }
  if(!row.changes)for(let j=0;j<width;j++){
    if(Math.abs(values[i+j]-values[j])>1e-7){row.changes=true;break}
  }
}

function revision(g:T.BufferGeometry){
  const pos=g.getAttribute("position")
  return pos instanceof T.InterleavedBufferAttribute?pos.data.version:pos.version
}
type Surface={source:T.BufferGeometry;output:T.BufferGeometry;instances:T.Mesh[]}
function morphTargets(nodes:T.Object3D[],targets:T.Object3D[],versions:Map<T.BufferGeometry,number>){
  const changes=new Map<T.BufferGeometry,Surface>()
  nodes.forEach((node,i)=>{
    if(!(node instanceof T.Mesh))return
    const source=node.geometry as T.BufferGeometry
    if(revision(source)===versions.get(source))return
    let shape=changes.get(source)
    if(!shape){
      shape={source,output:source.clone(),instances:[]}
      shape.output.morphAttributes={position:[],normal:[]}
      shape.output.morphTargetsRelative=true
      changes.set(source,shape)
    }
    const mesh=targets[i] as T.Mesh
    mesh.geometry=shape.output
    shape.instances.push(mesh)
  })
  return [...changes.values()]
}

function addShape({source,output}:Surface){
  for(const attr of ["position","normal"] as const){
    const a=source.getAttribute(attr)
    const b=output.getAttribute(attr)
    if(!a||!b)continue
    const delta=new Float32Array(a.count*3)
    for(let i=0;i<delta.length;i++)delta[i]=a.array[i]-b.array[i]
    output.morphAttributes[attr]!.push(new T.BufferAttribute(delta,3))
  }
}

/** Export a complete mechanical take without duplicating a mesh for every
 * frame. Rigid parts get local keyframes. A changing vertex buffer instead
 * gets a bounded series of blend shapes shared by all copies of the mesh. */
export async function bake(sample:(t:number)=>Pose,at:number,options:BakeOptions):Promise<ArrayBuffer>{
  const {duration,fps=30,name="Product motion"}=options
  if(!(duration>0&&Number.isFinite(duration))||fps<1||fps>120||!Number.isFinite(fps))throw new Error("Choose a duration and a rate from 1 to 120 fps.")
  const count=frameCount(duration,fps)+1
  const times=Float32Array.from({length:count},(_,k)=>duration*k/(count-1))
  const {object,camera}=sample(0)
  const nodes:T.Object3D[]=[],targets:T.Object3D[]=[]
  const versions=new Map<T.BufferGeometry,number>()
  object.traverse(n=>{
    nodes.push(n)
    if(n instanceof T.Mesh)versions.set(n.geometry,revision(n.geometry))
  })
  const scene=new T.Scene()
  const clone=object.clone()
  const lens=camera.clone()
  lens.name="Delivery camera"
  scene.add(clone,lens)
  clone.traverse(node=>targets.push(node))
  nodes.push(camera)
  targets.push(lens)
  const tracks:T.KeyframeTrack[]=[]
  const rows=channels(nodes,targets,count)
  for(let k=0;k<count;k++){
    sample(k/(count-1))
    for(const row of rows)sampleChannel(row,k)
  }
  for(const {key,values,changes,target}of rows){
    if(!changes){
      if(key==="scale"&&!target.visible)target.scale.setScalar(.0000001)
      continue
    }
    const Track=key==="quaternion"?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
    const path=target.uuid+"."+key
    tracks.push(new Track(path,times,values).optimize())
  }
  sample(0)
  const shapes=morphTargets(nodes,targets,versions)
  if(shapes.length){
    const steps=16
    const shapeTimes=Float32Array.from({length:steps+1},(_,k)=>duration*k/steps)
    const weights=new Float32Array(steps*(steps+1))
    for(let k=1;k<=steps;k++){
      sample(k/steps)
      weights[k*steps+k-1]=1
      for(const shape of shapes)addShape(shape)
    }
    for(const shape of shapes)for(const instance of shape.instances){
      instance.updateMorphTargets()
      tracks.push(new T.NumberKeyframeTrack(instance.uuid+".morphTargetInfluences",shapeTimes,weights))
    }
  }
  sample(at)
  const animations=tracks.length?[new T.AnimationClip(name,duration,tracks)]:[]
  const result=await new T.GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:false,trs:true,animations})
  if(!(result instanceof ArrayBuffer))throw new Error("Could not export glTF motion.")
  return result
}
