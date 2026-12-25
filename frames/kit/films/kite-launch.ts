import { film, shot } from "../index.ts"
import cutAccents from "../bgm/cut-accents.ts"
import euclideanPulse from "../bgm/euclidean-pulse.ts"
import oneWord from "../motions/one-word.ts"
import swissNumeral from "../motions/swiss-numeral.ts"
import instantSole from "../sculptures/instant-sole.ts"
import opFold from "../primitives/op-fold.ts"

export default film({
  name: "Kite Launch",
  description:
    "Seven words on the beat, a running shoe that comes apart in the air and its weight on a red poster.",
  bpm: 128,
  title: "Kite",
  subtitle: "142 grams",
  paper: "#e30a17",
  ink: "#ffffff",
  accent: "#161616",
  media: { "Tongue patch": shot(opFold, { frame: 0.5 }) },
  shots: {
    word: shot(oneWord, {
      name: "Say it in seven words",
      length: "8b",
      title: "A / running / shoe / that / weighs / almost / nothing.",
    }),
    shoe: shot(instantSole, {
      name: "Take the shoe apart",
      length: "9b",
      from: "Follow the lacing",
      to: 0.8,
      title: "$title",
      subtitle: "",
      media: { "Tongue patch": "@Tongue patch" },
      pins: { "Separate the stack": "apart", "Turn to the tread": "tread" },
    }),
    weight: shot(swissNumeral, {
      name: "Print the weight",
      length: "7b",
      from: 0.06,
      title: "142",
      subtitle: "Grams / Kite, size 42 / A running shoe / On the shelf 3 June",
      paper: "$paper",
      ink: "$ink",
      accent: "$accent",
      pins: { "Stop on twenty-four": "stop" },
    }),
  },
  marks: { apart: "shoe+4b", tread: "apart+3b", stop: "weight+4b" },
  poster: "apart",
  music: { rules: [cutAccents, euclideanPulse], level: 0.7 },
  samples: [
    ["2b", "Say it on the beat"],
    ["shoe+1b", "Pull the laces"],
    ["apart", "Separate the stack"],
    ["tread", "Turn to the tread"],
    ["weight+1b", "Roll the numeral"],
    ["stop", "Stop on the weight"],
  ],
  formats: {
    "9:16": {
      fit: "cover",
      camera: [
        { at: 0, zoom: 1 },
        { at: "shoe", zoom: 1 },
      ],
    },
    "4:5": { fit: "cover" },
    "1:1": { fit: "cover" },
  },
})
