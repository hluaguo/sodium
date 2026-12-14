import { ApprovalBatch, ApprovalRequest } from "@/components/ui/approval-request"
import { LocalTime } from "@/components/ui/local-time"
import { QuestionCard } from "@/components/ui/question-card"
import { ThemeSwitch } from "@/components/ui/theme-switch"

const actions = [
  { id: "a", title: "Edit A" },
  { id: "b", title: "Edit B" },
  { id: "c", title: "Edit C" },
  { id: "d", title: "Edit D" },
]

export function Updates(props: { updated: boolean; update: () => void; report: (message: string) => void }) {
  return (
    <>
      <button onClick={props.update}>Update props</button>
      <ApprovalRequest
        title="Change files"
        tier={props.updated ? "destructive" : "write"}
        allowAlways
        onDecision={(decision, { always }) => props.report(`${decision} always=${always}`)}
      />
      <ApprovalBatch
        title="Edits"
        items={actions.filter((action) => action.id !== (props.updated ? "c" : "d"))}
        onApprove={(ids) => props.report(ids.join(","))}
      />
      <QuestionCard question="Which?" options={[]} allowOther onAnswer={props.report} />
      <ThemeSwitch value={props.updated ? "dark" : "light"} onValueChange={props.report} />
      <LocalTime timeZone="UTC" seconds={props.updated} />
    </>
  )
}
