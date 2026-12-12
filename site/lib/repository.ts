import type { Framework } from "./catalog.ts"

const project = "hluaguo/sodium"
export const REPOSITORY = `https://github.com/${project}`

export function sourceHref(name: string, framework: Framework) {
  return `${REPOSITORY}/blob/main/sodium/registry/${framework}/ui/${name}.tsx`
}

const starCacheKey = "sodium:github-stars"
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0

export async function repositoryStars() {
  let stars: number | undefined
  try {
    const cached = JSON.parse(localStorage.getItem(starCacheKey) ?? "null")
    if (isCount(cached?.stars)) stars = cached.stars
    if (cached?.expires > Date.now()) return stars
  } catch {}

  try {
    const response = await fetch(`https://api.github.com/repos/${project}`, {
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(5000),
    })
    if (response.ok) {
      const { stargazers_count } = await response.json()
      if (isCount(stargazers_count)) stars = stargazers_count
    }
  } catch {}

  try {
    const expires = Date.now() + 15 * 60 * 1000
    localStorage.setItem(starCacheKey, JSON.stringify({ stars, expires }))
  } catch {}
  return stars
}
