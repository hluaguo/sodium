import { downloadText } from "@/lib/sodium-download-text"

export function exportNotes(notes: string[]) {
  downloadText("notes.txt", notes.join("\n"), "text/plain;charset=utf-8")
}
