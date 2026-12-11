import { createSignal } from "solid-js"
import { FeedbackRoadmap, type FeedbackRequest } from "@/components/ui/feedback-roadmap"

const initialRequests: FeedbackRequest[] = [
  {
    id: "csv",
    title: "Export activity to CSV",
    description: "Export project activity and logs.",
    votes: 23,
    createdAt: 4,
    status: "open",
  },
  {
    id: "views",
    title: "Share saved views",
    description: "Share workspace filters with your team.",
    votes: 24,
    createdAt: 2,
    status: "in-progress",
  },
  {
    id: "shortcuts",
    title: "Custom keyboard shortcuts",
    description: "Remap frequently used actions.",
    votes: 18,
    createdAt: 3,
    status: "planned",
  },
  {
    id: "digest",
    title: "Weekly activity digest",
    description: "Get a summary of changes every week.",
    votes: 12,
    createdAt: 1,
    status: "shipped",
  },
]

export function Example() {
  const [feedback, setFeedback] = createSignal({ requests: initialRequests, votedIds: ["shortcuts"] })
  function vote(id: string, voted: boolean) {
    setFeedback((current) => {
      const previous = current.votedIds.includes(id)
      if (voted === previous) return current
      return {
        requests: current.requests.map((request) =>
          request.id === id ? { ...request, votes: Math.max(0, request.votes + (voted ? 1 : -1)) } : request,
        ),
        votedIds: voted ? [...current.votedIds, id] : current.votedIds.filter((value) => value !== id),
      }
    })
  }
  return (
    <div style={{ width: "min(100%, 34rem)" }}>
      <FeedbackRoadmap requests={feedback().requests} votedIds={feedback().votedIds} onVoteChange={vote} />
    </div>
  )
}
