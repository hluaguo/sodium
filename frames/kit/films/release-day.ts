import { film, shot } from "../index.ts"
import canaryRollout from "../motions/canary-rollout.ts"
import splitFlap from "../motions/split-flap.ts"
import terminalBuild from "../motions/terminal-build.ts"
import tileFlip from "../transitions/tile-flip.ts"

const card = {
  fit: "poster",
  type: "mono",
  size: 0.036,
  weight: 450,
  title: "$title",
  subtitle: "$subtitle",
  paper: "#000000",
  captions: false,
} as const
const caption = { size: 0.036, background: "#000000b8" }

export default film({
  name: "Release Day",
  description:
    "One command goes out on an amber terminal, a thousand servers change over dot by dot and the station board announces it.",
  fps: 60,
  title: "Version 4.2",
  subtitle: "1,000 servers",
  paper: "#0d1512",
  ink: "#dfe9e3",
  accent: "#7ee29a",
  shots: {
    terminal: shot(terminalBuild, {
      name: "Run the release",
      length: 4.6,
      to: "Report the time",
      title: "pnpm release 4.2",
      subtitle: "Released in 1.9 s",
      pins: { 0.057: "type", 0.33: "run", 0.8: "done" },
    }),
    deploy: shot(canaryRollout, {
      name: "Change the servers",
      from: "Start on the old version",
      title: "$title",
      subtitle: "$subtitle",
      paper: "$paper",
      ink: "$ink",
      accent: "$accent",
      pins: { "Reach ten": "ten", "Cross the half": "half", "Send it to everyone": "all" },
    }),
    board: shot(splitFlap, {
      name: "Announce it",
      at: "all+1.8s",
      length: 4.6,
      from: 0.3,
      enter: { use: tileFlip, length: "24f" },
      title: "$title",
      subtitle: "NOW ARRIVING",
      pins: { "Stop the last letter": "stop" },
    }),
  },
  marks: { type: 0.4, run: 2, done: 4, ten: "deploy+1s", half: "ten+1s", all: "half+1s", stop: "board+2.8s" },
  poster: "half+12f",
  sounds: [
    { at: "done", sound: "bell", note: 76, gain: 0.16, room: 0.4 },
    { at: "stop", sound: "bell", note: 64, gain: 0.2, room: 0.5 },
  ],
  captions: [
    { at: "ten", until: "half-6f", text: "Ten percent.", ...caption },
    { at: "half+6f", until: "all-6f", text: "Half.", ...caption },
    { at: "all+6f", until: "board-24f", text: "Everybody.", ...caption },
  ],
  samples: [
    ["type+30f", "Type the command"],
    ["done", "Report the time"],
    ["ten", "Reach ten percent"],
    ["half", "Cross the half"],
    ["board+18f", "Turn the tiles"],
    ["stop", "Stop the last letter"],
  ],
  formats: { "9:16": card, "4:5": card, "1:1": card },
})
