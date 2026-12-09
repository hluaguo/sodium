import { VoiceSession } from "@/components/ui/voice-session"

// Demo agent: a dental front desk that reschedules a cleaning.
function respond(utterance: string) {
  const text = utterance.toLowerCase()
  if (text.includes("friday")) return "Sure. I have Friday at 10:30 or at 2:15. Which works for you?"
  if (text.includes("10:30") || text.includes("2:15")) {
    const time = text.includes("2:15") ? "2:15" : "10:30"
    return `Done. Your cleaning is now Friday at ${time} with Dr. Okafor, and I've texted you a confirmation.`
  }
  if (text.includes("thanks") || text.includes("all")) return "You're welcome. See you on Friday!"
  return "I can help you move your cleaning. Which day suits you better?"
}

export function Example() {
  return (
    <VoiceSession
      title="Harbor Dental"
      greeting="Hi, this is Harbor Dental. How can I help you today?"
      suggestions={["Move my cleaning to Friday", "10:30 works", "That's all, thanks"]}
      respond={respond}
    />
  )
}
