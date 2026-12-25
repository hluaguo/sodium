import { film, shot } from "../index.ts"
import seaChart from "../motions/sea-chart.ts"
import waterline from "../motions/waterline.ts"
import diveTimer from "../sculptures/dive-timer.ts"
import kilnTurn from "../sculptures/kiln-turn.ts"

const dial: [number, number] = [0.47, 0.47]
const compass: [number, number] = [0.499, 0.655]

export default film({
  name: "Isobar",
  description:
    "An engraved chart, a diving watch on a turntable and the depth it is good for. The watch is a separate Three.js model, so yours can take its place.",
  bpm: 96,
  title: "Isobar",
  subtitle: "Dive timer, 300 m",
  paper: "#dfe6dc",
  ink: "#12332f",
  accent: "#e2562c",
  shots: {
    map: shot(seaChart, {
      name: "Follow the chart",
      length: 4.6,
      from: 0.2,
      to: 0.6,
      title: "Isobar Sound",
      subtitle: "with the Depths in Metres",
      camera: [
        { at: 0, zoom: 3.2, focus: compass },
        { at: 0.4, zoom: 3.2, focus: compass },
        { at: "chart+1.6s", zoom: 1 },
      ],
    }),
    watch: shot(kilnTurn, {
      name: "Turn the watch",
      length: 6,
      object: { use: diveTimer, frame: "Surface", turn: 4, scale: 1.2, title: "$title" },
      title: "$title",
      subtitle: "$subtitle",
      paper: "$paper",
      ink: "$ink",
      accent: "$accent",
      camera: [
        { at: 0, zoom: 1 },
        { at: "dial", zoom: 1.06 },
        { at: "turn", zoom: 1.35, focus: dial },
        { at: "water", zoom: 1.4, focus: dial },
      ],
    }),
    water: shot(waterline, {
      name: "Go down to three hundred",
      length: 5.4,
      from: 0.1,
      title: "300 m",
      subtitle: "and still ticking",
      paper: "$paper",
      ink: "$ink",
      accent: "$accent",
      pins: { "Reach the crest": "depth" },
    }),
  },
  marks: { chart: 1.6, dial: 7, turn: 9.2, depth: 14 },
  poster: "turn",
  sounds: [
    { at: "dial", sound: "tick", gain: 0.3, pitch: -2, room: 0.2 },
    { at: "dial+1s", sound: "tick", gain: 0.24, pitch: 1, room: 0.25 },
    { at: "dial+2s", sound: "tick", gain: 0.18, pitch: -2, room: 0.3 },
  ],
  samples: [
    ["0.4s", "Start at the compass"],
    ["watch-20f", "Read the whole chart"],
    ["watch+1s", "Meet the watch"],
    ["dial", "Measure it"],
    ["turn", "Read the dial"],
    ["depth", "Reach the depth"],
  ],
  formats: { "9:16": { fit: "cover" }, "4:5": { fit: "cover" }, "1:1": { fit: "cover" } },
})
