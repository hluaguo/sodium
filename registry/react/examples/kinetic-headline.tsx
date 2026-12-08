import { KineticHeadline, type KineticPhrase } from "@/components/ui/kinetic-headline"

const phrases: KineticPhrase[] = [
  { id: "space", text: "Space becomes\nstructure." },
  { id: "form", text: "Form follows\nattention." },
  { id: "motion", text: "Motion carries\nmeaning." },
  { id: "rhythm", text: "Rhythm creates\ncontinuity." },
]
export function Example() {
  return (
    <div style={{ width: "min(100%, 42rem)" }}>
      <KineticHeadline label="Editorial headline" phrases={phrases} showEffectControl align="start" />
    </div>
  )
}
