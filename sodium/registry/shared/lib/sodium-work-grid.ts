import type { MediaLinkSource, MediaLinkProps } from "./sodium-media-link"

export type WorkGridMedia = MediaLinkSource
export type WorkGridProject = MediaLinkProps & {
  id: string
  tags?: string[]
}

export const ALL_WORK = "all"

export const workTags = (projects: readonly WorkGridProject[]) => [
  ...new Set(projects.flatMap((project) => project.tags ?? [])),
]

export const visibleWork = (projects: readonly WorkGridProject[], tag: string) =>
  tag === ALL_WORK ? [...projects] : projects.filter((project) => project.tags?.includes(tag))
