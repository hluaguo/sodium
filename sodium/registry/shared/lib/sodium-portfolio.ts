import type { WorkGridProject } from "./sodium-work-grid"

export type PortfolioProfile = {
  name: string
  role: string
  avatar?: { src: string; alt?: string }
  bio: string[]
  disciplines?: string[]
  email?: string
  links?: { label: string; href: string }[]
}
export type PortfolioRole = {
  id: string
  org: string
  role: string
  period: string
  current?: boolean
  summary?: string
}
export type PortfolioSectionKey = "intro" | "work" | "experience" | "contact"
export type PortfolioSectionLabels = Partial<Record<PortfolioSectionKey, string>>

export type PortfolioProject = WorkGridProject & {
  planes?: string[]
  caseStudy?: { role: string; year: string; notes: string; impact: string }
}

export type PortfolioMetric = { label: string; value: number; suffix?: string }
export type PortfolioEntry = { title: string; detail: string; year?: string }
export type PortfolioContent = {
  headingLevel?: 1 | 2 | 3
  profile: PortfolioProfile
  projects: PortfolioProject[]
  featured?: string[]
  metrics?: PortfolioMetric[]
  experience: PortfolioRole[]
  capabilities?: PortfolioEntry[]
  recognition?: PortfolioEntry[]
  labels?: PortfolioSectionLabels
  idPrefix?: string
}

export function portfolioFeatures(projects: PortfolioProject[], ids?: string[]) {
  const candidates = ids?.map((id) => projects.find((project) => project.id === id)) ?? projects
  return candidates
    .flatMap((project) => {
      if (!project) return []
      const image = project.media.kind === "image" ? project.media.src : project.media.poster
      const planes = project.planes?.length ? project.planes : image ? [image] : []
      return planes.length ? [{ ...project, planes }] : []
    })
    .slice(0, 3)
}

export function portfolioLedgers(capabilities?: PortfolioEntry[], recognition?: PortfolioEntry[]) {
  return [
    { label: "Capabilities", entries: capabilities ?? [] },
    { label: "Selected recognition", entries: recognition ?? [] },
  ].filter((group) => group.entries.length)
}

export function portfolioStudy(
  event: Pick<
    MouseEvent,
    "target" | "button" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "defaultPrevented" | "preventDefault"
  >,
  projects: PortfolioProject[],
) {
  if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const link = event.target instanceof Element && event.target.closest("a")
  if (!link) return
  const id = link.dataset.project ?? link.closest<HTMLElement>("[data-sd-work-card]")?.dataset.id
  const project = projects.find((item) => item.id === id)
  if (!project?.caseStudy) return
  event.preventDefault()
  return { link, project, study: project.caseStudy }
}

const defaults: Record<PortfolioSectionKey, string> = {
  intro: "About",
  work: "Selected work",
  experience: "Experience",
  contact: "Contact",
}

export const portfolioSections = (prefix = "portfolio", labels: PortfolioSectionLabels = {}) =>
  (Object.keys(defaults) as PortfolioSectionKey[]).map((key) => ({
    key,
    id: `${prefix}-${key}`,
    label: labels[key] ?? defaults[key],
  }))
