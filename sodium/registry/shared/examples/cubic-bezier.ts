import { bezierCss, bezierProgress, parseBezier } from "@/lib/sodium-cubic-bezier"

const easing = parseBezier("cubic-bezier(0.32, 0.72, 0, 1)")!
export const transition = `transform 220ms ${bezierCss(easing)}`
export const samples = Array.from({ length: 61 }, (_, frame) => bezierProgress(easing, frame / 60))
