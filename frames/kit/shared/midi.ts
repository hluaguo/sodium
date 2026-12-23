import type { Arrangement } from "./music.ts"
import { clamp, type Cue, type Sound } from "./frame.ts"

// Zero-based General MIDI programs. Keep channel 10 for the percussion kit.
const programs:Partial<Record<Sound,number>> = {
  pluck:24,fuzz:29,keys:4,bass:33,sub:38,pad:89,arcade:80,marimba:12,reed:71,brass:61,
  strings:48,organ:16,flute:73,saw:81,bell:14,coin:10,glass:9,chord:5,
}
const kit:Partial<Record<Sound,number>> = {
  kick:36,snare:38,hat:42,shaker:70,conga:64,clap:39,switch:37,brush:46,tick:80,pop:76,gear:75,press:77,shutter:39,latch:74,
}
const division=960
const text=(s:string)=>Array.from(new TextEncoder().encode(s))
const int16=(v:number)=>[v>>>8&255,v&255]
const int32=(v:number)=>[...int16(v>>>16),...int16(v)]
const variable=(v:number)=>{
  const bytes=[v&127]
  while(v>>>=7)bytes.unshift((v&127)|128)
  return bytes
}
const chunk=(name:string,data:number[])=>[...text(name),...int32(data.length),...data]
function name(title:string){
  const value=text(title)
  return [0,255,3,...variable(value.length),...value]
}

type Note = {
  start:number
  stop:number
  span:number
  key:number
  velocity:number
  offset:number
  bend:number
  pan:number
  endPan:number
  reverse:boolean
}
type Lane = { notes:Note[]; release:number; held:Map<number,number> }
type Part = { program:number; lanes:Lane[] }
type Event = { tick:number; data:number[] }

function strike(cue:Cue,drum:number|undefined,durationSeconds:number,rate:number,length:number):Note|undefined{
  const pitch=drum??(cue.note===undefined?undefined:clamp(cue.note+(cue.pitch??0),0,127))
  const duration=cue.length??.12
  const gain=cue.gain??.78
  if(pitch===undefined||!(gain>0&&duration>0&&cue.at>=0&&cue.at<1))return
  // Round both ends on the absolute grid so adjacent pickups land on the cut.
  const at=cue.at*durationSeconds*rate
  const start=Math.min(length-1,Math.round(at))
  const span=Math.max(1,Math.round(at+duration*rate)-start)
  const key=Math.round(pitch)
  return {
    start,span,key,stop:Math.min(length,start+span),
    velocity:clamp(Math.round(128*Math.sqrt(gain)),1,127),
    pan:clamp(cue.pan??0,-1,1),endPan:clamp(cue.endPan??cue.pan??0,-1,1),
    offset:pitch-key,bend:drum===undefined?clamp(cue.bend??0,-36,36):0,
    reverse:drum===undefined&&!!cue.reverse,
  }
}

// A MIDI wheel, expression pedal and pan knob act on the entire channel.
// Chords can share a lane only while all three controls agree. Even a
// repeated unison needs its own note-off if the previous key is still down.
function steady(n:Note){
  return !n.offset&&!n.bend&&!n.reverse&&n.pan===n.endPan
}
function place(part:Part,n:Note){
  let lane=steady(n)?part.lanes.find(line=>{
    const last=line.notes[line.notes.length-1]
    return line.release>n.start&&steady(last)&&last.pan===n.pan&&(line.held.get(n.key)??0)<=n.start
  }):undefined
  lane??=part.lanes.find(line=>line.release<=n.start)
  if(!lane){
    lane={notes:[],release:0,held:new Map()}
    part.lanes.push(lane)
  }
  lane.notes.push(n)
  lane.held.set(n.key,n.stop)
  lane.release=Math.max(lane.release,n.stop)
}

// The kit has a single stereo position. Keep an isolated hit's pan, but
// give overlapping strokes one shared position so held drums never jump.
function percussion(hits:Note[]){
  const last=new Map<number,Note>()
  const notes:Note[]=[]
  for(const n of hits){
    const prior=last.get(n.key)
    if(prior&&prior.start===n.start){
      prior.velocity=Math.max(prior.velocity,n.velocity)
      prior.stop=Math.max(prior.stop,n.stop)
      continue
    }
    if(prior&&prior.stop>n.start)prior.stop=n.start
    notes.push(n)
    last.set(n.key,n)
  }
  for(let i=0;i<notes.length;){
    let j=i,end=notes[i].stop,balance=0,weight=0
    while(j<notes.length&&notes[j].start<end){
      const n=notes[j++]
      end=Math.max(end,n.stop)
      balance+=n.pan*n.velocity
      weight+=n.velocity
    }
    if(j-i>1)for(let k=i;k<j;k++)notes[k].pan=notes[k].endPan=balance/weight
    i=j
  }
  return notes
}

function track(title:string,notes:Note[],channel:number,port:number,rate:number,length:number,program?:number){
  const bytes=name(title)
  if(port>0)bytes.push(0,255,33,1,port)
  if(program!==undefined)bytes.push(0,192+channel,program)
  const events:Event[]=[]
  const send=(tick:number,...data:number[])=>events.push({tick,data})
  const cc=(tick:number,id:number,value:number)=>send(tick,176+channel,id,value)

  // RPN 0,0 is pitch bend sensitivity in semitones and cents. Select
  // once per lane, null the RPN immediately and restore ±2 on release.
  function sensitivity(tick:number,semitones:number){
    cc(tick,101,0)
    cc(tick,100,0)
    cc(tick,6,semitones)
    cc(tick,38,0)
    cc(tick,101,127)
    cc(tick,100,127)
  }
  let range=0
  for(const n of notes)range=Math.max(range,Math.abs(n.offset),Math.abs(n.offset+n.bend))
  if(range){
    range=Math.max(2,Math.ceil(range))
    sensitivity(0,range)
  }
  let pan=64,expression=127,wheel=8192
  function controls(tick:number,position:number,volume:number,semitones:number){
    const balance=Math.round(63.5*(1+position))
    const value=range?8192+Math.round(semitones/range*(semitones<0?8192:8191)):8192
    if(pan!==balance)cc(tick,10,pan=balance)
    if(expression!==volume)cc(tick,11,expression=volume)
    if(wheel!==value){
      wheel=value
      send(tick,224+channel,value&127,value>>>7)
    }
  }
  let release=0
  for(const [index,n]of notes.entries()){
    const ticks=n.stop-n.start
    // Place the target on the last sounding tick. A truncated note travels
    // only the part of its original curve that fits before the file ends.
    const steps=steady(n)?0:Math.min(ticks-1,Math.ceil(ticks*96/rate))
    for(let i=0;i<=steps;i++){
      const u=(steps?i/steps:n.reverse?1:0)*ticks/n.span
      const tick=n.start+Math.round((ticks-1)*i/(steps||1))
      // GM cannot reverse a sample. Swell into the written contact, run
      // the pitch backwards and leave stereo motion in picture time.
      const volume=n.reverse?Math.round(1+126*u**2.4):127
      controls(tick,n.pan+(n.endPan-n.pan)*u,volume,n.offset+n.bend*(n.reverse?1-u:u))
    }
    send(n.start,144+channel,n.key,n.velocity)
    send(n.stop,128+channel,n.key,0)
    release=Math.max(release,n.stop)
    if(!notes[index+1]||notes[index+1].start>=release)controls(release,0,127,0)
  }
  if(range>2)sensitivity(release,2)
  // Stable ordering preserves the authored sequence at a shared tick:
  // previous key up, reset, new controls, then key down.
  events.sort((a,b)=>a.tick-b.tick)
  let time=0
  for(const event of events){
    bytes.push(...variable(event.tick-time),...event.data)
    time=event.tick
  }
  bytes.push(...variable(length-time),255,47,0)
  return chunk("MTrk",bytes)
}

/** A type-1 Standard MIDI File. Each named part owns its channels for the
 * entire file so a DAW can mute, loop or replace any track independently. */
export function midi(piece:Arrangement,label="Arrangement") {
  const {bpm,meter}=piece
  const rate=bpm*division/60
  const length=Math.max(1,Math.round(piece.duration*rate))
  const tempo=Math.round(60000000/bpm)
  const tracks=[chunk("MTrk",[
    ...name(label),0,255,81,3,...int32(tempo).slice(1),0,255,88,4,meter,2,24,8,
    ...variable(length),255,47,0,
  ])]
  const drums:Note[]=[]
  const parts=new Map<string,Part>()
  for(const cue of [...piece.cues].sort((a,b)=>a.at-b.at)){
    let drum=cue.stem==="drums"?kit[cue.sound]:undefined
    if(drum===64&&(cue.pitch??0)>0)drum=63 // open high conga on the other hand
    const note=strike(cue,drum,piece.duration,rate,length)
    if(!note)continue
    if(drum!==undefined){
      drums.push(note)
      continue
    }
    const title=cue.stem?cue.stem+" / "+cue.sound:cue.sound
    let part=parts.get(title)
    if(!part){
      part={program:programs[cue.sound]??0,lanes:[]}
      parts.set(title,part)
    }
    place(part,note)
  }
  if(drums.length)tracks.push(track("drums",percussion(drums),9,0,rate,length))
  let index=0
  for(const [title,{lanes,program}] of parts){
    for(const [i,lane] of lanes.entries()){
      const port=Math.floor(index/15)
      if(port>127)throw new Error("Too many simultaneous MIDI lanes. Export the stems separately.")
      const channel=index++%15
      const name=lanes.length===1?title:title+" "+(i+1)
      tracks.push(track(name,lane.notes,channel>=9?channel+1:channel,port,rate,length,program))
    }
  }
  return new Uint8Array([...chunk("MThd",[0,1,...int16(tracks.length),...int16(division)]),...tracks.flat()])
}
