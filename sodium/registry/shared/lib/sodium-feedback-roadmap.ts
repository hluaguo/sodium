export type FeedbackStatus = "open" | "planned" | "in-progress" | "shipped"
export type FeedbackSort = "votes" | "recent"

export type FeedbackRequest = {
  /** Stable, unique identifier. */
  id: string
  title: string
  description?: string
  /** Total votes as supplied by the caller, including this person's vote if present. */
  votes: number
  /** Unix timestamp in milliseconds. If omitted, caller order is the tiebreaker. */
  createdAt?: number
  status?: FeedbackStatus
}

export type FeedbackRoadmapProps = {
  requests: readonly FeedbackRequest[]
  votedIds: readonly string[]
  onVoteChange: (id: string, voted: boolean) => void
  title?: string
  /** Controlled sort. Without onSortChange, this fixes the order and hides the switch. */
  sort?: FeedbackSort
  defaultSort?: FeedbackSort
  onSortChange?: (sort: FeedbackSort) => void
}

export const feedbackStatusLabels: Record<FeedbackStatus, string> = {
  open: "Open",
  planned: "Planned",
  "in-progress": "In progress",
  shipped: "Shipped",
}

export function feedbackVotes(votes: number) {
  return Number.isFinite(votes) ? Math.max(0, Math.trunc(votes)) : 0
}

const compactVotes = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })

export function feedbackVoteLabel(request: FeedbackRequest, requests: readonly FeedbackRequest[]) {
  const duplicate = requests.some((other) => other.id !== request.id && other.title === request.title)
  return `Vote for ${request.title}${duplicate ? ` (${request.id})` : ""}`
}

export function formatFeedbackVotes(votes: number) {
  const count = feedbackVotes(votes)
  return count >= 10_000 ? compactVotes.format(count) : String(count)
}

/** Never mutate caller data; ties preserve the supplied order. Undated requests follow dated ones. */
export function rankFeedback(requests: readonly FeedbackRequest[], sort: FeedbackSort) {
  const rank = (request: FeedbackRequest) =>
    sort === "votes"
      ? feedbackVotes(request.votes)
      : Number.isFinite(request.createdAt)
        ? request.createdAt!
        : -Infinity
  return requests
    .map((request, index) => ({ request, index, rank: rank(request) }))
    .sort((a, b) => (a.rank === b.rank ? a.index - b.index : b.rank - a.rank))
    .map(({ request }) => request)
}

/** Keyed components survive ranking. Restore a focused vote control if moving it blurs it. */
export function requestFeedbackUpdate(list: HTMLElement | null | undefined, update: () => void) {
  const doc = list?.ownerDocument
  const active = doc?.activeElement
  const focused = active instanceof HTMLElement && list?.contains(active) ? active : undefined
  update()
  if (!focused || !doc) return
  const restore = () => {
    if (focused.isConnected && (doc.activeElement === doc.body || doc.activeElement === null)) {
      focused.focus({ preventScroll: true })
    }
  }
  queueMicrotask(restore)
  doc.defaultView?.requestAnimationFrame(restore)
}
