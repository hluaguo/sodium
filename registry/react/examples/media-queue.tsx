"use client"
import { MediaQueue, type MediaTrack } from "@/components/ui/media-queue"

const tracks: MediaTrack[] = [
  {
    id: "tidal-shift",
    title: "Tidal Shift",
    artist: "North Window",
    album: "Coastal Studies",
    duration: 268,
    detail: "96 BPM",
  },
  {
    id: "paper-lantern",
    title: "Paper Lantern",
    artist: "Mira Sol",
    album: "Coastal Studies",
    duration: 214,
    detail: "112 BPM",
  },
  {
    id: "quiet-circuit",
    title: "Quiet Circuit",
    artist: "Field Notes",
    album: "Soft Signal",
    duration: 307,
    detail: "88 BPM",
  },
  {
    id: "after-hours",
    title: "After Hours",
    artist: "North Window",
    album: "Soft Signal",
    duration: 241,
    detail: "104 BPM",
  },
  {
    id: "open-horizon",
    title: "Open Horizon",
    artist: "Mira Sol",
    album: "Coastal Studies",
    duration: 329,
    detail: "92 BPM",
  },
]

export function Example() {
  return <MediaQueue label="Listening session" tracks={tracks} defaultCurrentTime={94} />
}
