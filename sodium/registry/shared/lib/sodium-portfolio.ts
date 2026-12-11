export type PortfolioProfile = {
  name: string
  /** One line under the name, like "Product designer in Lisbon". */
  role: string
  avatar?: { src: string; alt?: string }
  /** Short paragraphs that introduce you. */
  bio: string[]
  email?: string
  links?: { label: string; href: string }[]
}
export type PortfolioRole = {
  id: string
  org: string
  role: string
  /** Display text, like "2023 — Now". */
  period: string
  /** Marks the role you hold now. */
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

/** The template's sections in page order, with ids and labels. */
export const portfolioSections = (prefix = "portfolio", labels: PortfolioSectionLabels = {}) =>
  (Object.keys(defaults) as PortfolioSectionKey[]).map((key) => ({
    key,
    id: `${prefix}-${key}`,
    label: labels[key] ?? defaults[key],
  }))
