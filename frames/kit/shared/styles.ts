import type { Motion } from "./frame.ts"

export type Direction = {style:string;piece:string;move:string}
export type Family = {id:string;name:string;pieces:string[];prompt:string;directions:Direction[]}

function terms(text:string){
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replaceAll("&"," and ")
    .replace(/[^\p{L}\p{N}]+/gu," ").trim().split(" ").filter(term=>term&&term!=="and")
}
function match(value:string,search:string[]){
  const source=terms(value).join(" ")
  return search.every(token=>source.includes(token))
}

/** A family match returns all its sources. A style match returns the
 * relevant starting pieces, each with an edit an agent can make in source. */
export function directions(groups:readonly Family[],query=""):Family[]{
  const search=terms(query)
  return groups.flatMap(group=>{
    if(!search.length||match(group.name+" "+group.id,search))return [group]
    const directions=group.directions.filter(frame=>{
      const alias=frame.style==="Symmetrical Cinema"?"Wes Anderson":""
      return match([group.name,frame.style,frame.piece,alias].join(" "),search)
    })
    return directions.length?[{...group,directions,pieces:directions.map(frame=>frame.piece)}]:[]
  })
}

export function directionPrompt(direction:Direction,piece:Motion&{path?:string}){
  const times=piece.samples.map(([t,label])=>label+" ("+Number((piece.duration*t).toFixed(3))+"s)")
  return [
    "Use Sodium Frames to direct an original "+direction.style+" film for my product.",
    "Begin with "+piece.name+" in "+(piece.path??piece.id)+". "+direction.move,
    "Study the source moments before changing its timing. "+times.join(" · ")+".",
    ...(piece.media?.length?["Keep these media inputs in order. "+piece.media.join(" / ")+"."]:[]),
    "Use my brand, product and copy. Tie one physical gesture to the product change and carry its result into the last shot.",
    "Write a JSON brief and show the cut as a board of six frames. Run sodium frames init on the brief to create the editable project with local media and a preview.",
  ].join("\n")
}
