import { film, shot } from "../index.ts"
import questionField from "../motions/question-field.ts"
import waterline from "../motions/waterline.ts"
import yearSheet from "../motions/year-sheet.ts"
import filmTitle from "../sequences/film-title.ts"

const card = {
  fit: "poster",
  type: "fell",
  size: 0.1,
  title: "$title",
  subtitle: "Saltby, 22 February",
  paper: "#000000",
  ink: "#fffaf2",
  camera: [
    { at: 0, zoom: 1, fill: 1 },
    { at: "rise-1f", zoom: 1, fill: 1 },
    { at: "rise", zoom: 1, fill: 1, focus: [0.7, 0.5] },
    { at: "year-1f", zoom: 1, fill: 1, focus: [0.7, 0.5] },
    { at: "year", zoom: 1, fill: 0 },
    { at: "sea-1f", zoom: 1, fill: 0 },
    { at: "sea", zoom: 1, fill: 0 },
  ],
} as const

export default film({
  name: "High Tide",
  description:
    "Somebody asks when the water will be highest. The answer fills the screen, turns up in a year of tides and gives the film its name.",
  bpm: 90,
  title: "High Tide",
  subtitle: "14:38",
  ink: "#17181b",
  paper: "#ffffff",
  accent: "#ff6a4d",
  shots: {
    question: shot(questionField, {
      name: "Ask about the tide",
      length: 4.4,
      to: "Leave it on screen",
      title: "High tide at Saltby?",
      subtitle: "14:38 / 5.3 m",
      pins: { 0.1: "ask", "Press send": "send" },
    }),
    rise: shot(waterline, {
      name: "Raise the water",
      length: 4.8,
      from: "Start low",
      title: "5.3 m",
      subtitle: "$subtitle",
      accent: "$accent",
      pins: { "Reach the crest": "crest" },
    }),
    year: shot(yearSheet, {
      name: "Find the day",
      length: 3.8,
      from: 0.12,
      title: "Saltby",
      subtitle: "5.3 m / 22 Feb",
      pins: { "Mark one day": "find" },
    }),
    sea: shot(filmTitle, {
      name: "Name the film",
      length: 5,
      from: "Bring the title in",
      to: 0.94,
      title: "$title",
      pins: { "Hold the horizon": "name" },
    }),
  },
  marks: { ask: 0.5, send: 2, crest: 8, find: "year+2.2s", name: "sea+2.4s" },
  poster: "crest",
  sounds: [{ at: "rise", sound: "dust", gain: 0.16, length: 3.4, pan: -0.5, endPan: 0.5 }],
  samples: [
    ["ask+20f", "Type the question"],
    ["send+1s", "Read the answer"],
    ["rise+2s", "Pass the middle"],
    ["crest", "Reach the crest"],
    ["find+15f", "Find the day"],
    ["name", "Hold the horizon"],
  ],
  formats: { "9:16": card, "4:5": card, "1:1": card },
})
