import type { Motion, ObjectPose, ObjectSlot } from "./frame.ts"

export type ObjectFile = { file: string | Blob | ArrayBuffer } & ObjectPose

/** Every appearance of one product in a film shares one named placement. */
export function objectSlots(motion:Motion):Record<string,ObjectSlot>{
  return motion.model?.slot?{[motion.id]:motion.model.slot}:motion.objects??{}
}

async function buffer(file:ObjectFile["file"]){
  if(file instanceof ArrayBuffer)return file
  if(typeof file!=="string")return file.arrayBuffer()
  const response=await fetch(file)
  if(!response.ok)throw new Error("Could not open the GLB file ("+response.status+").")
  return response.arrayBuffer()
}

/** Replace the original product while retaining its mechanical supports,
 * lighting, timing and camera. Reset to restore the sample artwork. */
export async function loadObjects(motion:Motion,files:Record<string,ObjectFile>){
  const slots=objectSlots(motion)
  const active=new Set<ObjectSlot>()
  function reset(){for(const slot of active)slot.reset();active.clear()}
  try{
    for(const [id,config] of Object.entries(files)){
      if(!Object.hasOwn(slots,id))throw new Error("No replaceable object named "+id+" in "+motion.name+".")
      const slot=slots[id]
      await slot.load(await buffer(config.file),config)
      active.add(slot)
    }
    return reset
  }catch(error){reset();throw error}
}
