import { loadFonts } from "../shared/fonts.ts"
import { collections } from "../collections.ts"
import { layerNames, registry, type Entry, type Layer } from "../registry.ts"
import { to } from "./route.ts"
import type { Motion } from "../shared/frame.ts"

const posters=import.meta.glob<string>("./posters/*.webp",{eager:true,query:"?url",import:"default"})
export function posterURL(id:string){return posters["./posters/"+id+".webp"]}

const modules = import.meta.glob<{default?:Motion}>(["../primitives/*.ts", "../sculptures/*.ts", "../motions/*.ts", "../transitions/*.ts", "../sequences/*.ts", "../bgm/*.ts"], {
  eager: true,
})
export const catalog = registry(Object.fromEntries(Object.entries(modules).flatMap(([path,part])=>part.default?[[path,part.default]]:[])))
export const byId = new Map(catalog.map((entry) => [entry.id, entry]))
export type Filter = "All" | Layer
export const categories: Filter[] = ["All", ...layerNames]
export const storage = {
  read(key: string, fallback = "") {
    try { return localStorage.getItem("sodium-frames/" + key) ?? fallback } catch { return fallback }
  },
  write(key: string, value: string) {
    try { localStorage.setItem("sodium-frames/" + key, value) } catch {}
  },
}
export const saved = new Set(storage.read("favorites").split(",").filter((key) => byId.has(key)))
export const link = (entry: Entry) => to(entry.id)
export const seconds = (duration: number) => Number(duration.toFixed(2)) + "s"
const byDirection = new Map(collections.flatMap(group=>group.directions.map(frame=>[frame.piece,frame.style+" "+group.name] as const)))
export const names = (item: Entry) => [item.id,byDirection.get(item.id)??"",item.model?"model three.js 3D GLB":"",item.model?.slot?"replaceable product bring your own object "+item.model.slot.name:"", item.name, item.layer, item.description, ...item.tags, ...item.media??[], ...item.samples.map(s=>s[1]), item.defaults.title, item.defaults.subtitle]
export const matches = (item: Entry, text: string) => {
  const search = names(item).join(" ").toLowerCase().replaceAll("-", " ")
  return text.trim().toLowerCase().split(/[\s-]+/).every((token) => search.includes(token))
}
export const typography = loadFonts()
