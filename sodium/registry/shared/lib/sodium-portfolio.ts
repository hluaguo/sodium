export type PortfolioProfile = {
  name: string
  role: string
  avatar?: { src: string; alt?: string }
  bio: string[]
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
