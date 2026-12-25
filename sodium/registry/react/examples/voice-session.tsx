"use client"
import { VoiceSession, type VoiceTurn } from "@/components/ui/voice-session"

function respond(utterance: string) {
  const text = utterance.toLowerCase()
  const time = text.match(/10:30|2:15/)?.[0]
  if (time) return `Done. Your cleaning is on Friday at ${time} with Dr. Okafor. I sent the details to your phone.`
  if (/friday|cleaning|move/.test(text)) return "Sure. I have Friday at 10:30 or 2:15. Which suits you?"
  if (/park/.test(text)) return "Yes. There are six free spaces behind the clinic. Can I help with anything else?"
  if (/open|saturday/.test(text)) return "We’re open Monday to Friday, 8 to 6. Would you like to book a visit?"
  if (/thank|bye|all/.test(text)) return "You’re welcome. Have a good day."
  return "I can move a visit, or tell you about parking and opening hours."
}

function suggestions(turns: readonly VoiceTurn[]) {
  const last = turns.findLast((turn) => turn.speaker === "agent")?.text ?? ""
  if (last.includes("Which suits you")) return ["10:30 works", "Can I have 2:15?"]
  if (last.startsWith("Done")) return ["Is there parking?", "That’s all, thanks"]
  return ["Move my cleaning to Friday", "Is there parking?", "Are you open on Saturday?"]
}

function summary(turns: readonly VoiceTurn[]) {
  const time = turns.findLast((turn) => turn.text.startsWith("Done"))?.text.match(/10:30|2:15/)?.[0]
  return time ? `Your cleaning is on Friday at ${time} with Dr. Okafor.` : undefined
}

export function Example() {
  return (
    <VoiceSession
      title="Dental clinic"
      description="Move a visit or ask a question. Pick a line below to start the call with it."
      greeting="Hello, this is the dental clinic. How can I help?"
      suggestions={suggestions}
      summary={summary}
      respond={respond}
    />
  )
}
