export type ScrollProgressSection = { title: string; paragraphs: readonly string[] }
export type ScrollProgressProps = { sections: readonly ScrollProgressSection[]; label?: string }

export function readPosition(viewport: HTMLDivElement) {
  const max = viewport.scrollHeight - viewport.clientHeight
  const percent = max > 0 ? Math.round((viewport.scrollTop / max) * 100) : 0
  const children = Array.from(viewport.children) as HTMLElement[]
  const line = viewport.scrollTop + viewport.clientHeight * 0.25
  const active = children.reduce((result, section, index) => (section.offsetTop <= line + 1 ? index : result), 0)
  return { percent, active: percent === 100 ? Math.max(0, children.length - 1) : active }
}
export function jump(viewport: HTMLDivElement, index: number) {
  const target = viewport.children[index] as HTMLElement | undefined
  if (target)
    viewport.scrollTo({
      top: target.offsetTop,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    })
}
