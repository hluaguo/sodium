import { film, shot } from "../index.ts"
import browserScroll from "../motions/browser-scroll.ts"
import pictureHeadline from "../motions/picture-headline.ts"
import paperTear from "../transitions/paper-tear.ts"
import slatTurn from "../transitions/slat-turn.ts"
import throughLetter from "../transitions/through-letter.ts"

const card = {
  fit: "poster",
  type: "swiss",
  size: 0.12,
  title: "$title",
  subtitle: "$subtitle",
  camera: [
    { at: 0, zoom: 1, fill: 1, focus: [0.75, 0.5] },
    { at: "word-1.3s", zoom: 1, fill: 0 },
    { at: "browse", zoom: 1, fill: 0 },
  ],
} as const

export default film({
  name: "Casa Tufo",
  description:
    "A house for hire, from the front steps to its web page. Put your own three photographs in and the same edit lets your place.",
  bpm: 100,
  title: "Casa Tufo",
  subtitle: "casatufo.example",
  paper: "#f2f1ed",
  ink: "#141414",
  accent: "#f2c230",
  media: {
    House: shot(throughLetter, { frame: 1 }),
    Roofs: shot(paperTear, { frame: 0 }),
    Room: shot(slatTurn, { frame: 0 }),
  },
  shots: {
    house: shot("@House", {
      name: "Arrive at the steps",
      length: 2.4,
      camera: [
        { at: 0, zoom: 1.12, focus: [0.56, 0.52] },
        { at: "word", zoom: 1 },
      ],
    }),
    word: shot("@Roofs", {
      name: "Stay for the evening",
      length: 2,
      enter: { use: throughLetter, length: 2.6, title: "TUFO", paper: "$accent" },
      camera: [
        { at: 0, zoom: 1 },
        { at: "browse", zoom: 1.05 },
      ],
    }),
    browse: shot(browserScroll, {
      name: "Read the page",
      length: 4.8,
      from: 0.06,
      title: "$subtitle",
      pins: { "Start to scroll": "scroll", "Reach the end": "end" },
    }),
    sentence: shot(pictureHeadline, {
      name: "Say it with pictures",
      length: 7.8,
      title: "Climb / the steps | count / the roofs | sleep late / in Tufo",
      paper: "$paper",
      ink: "$ink",
      media: { "First picture": "@House", "Second picture": "@Roofs", "Third picture": "@Room" },
      pins: { "Open the first gap": "first", "Open the third": "last" },
    }),
  },
  marks: { scroll: "browse+1s", end: 8.2, first: "sentence+1.4s", last: "first+2.2s" },
  poster: "last+1.5s",
  samples: [
    ["0.5s", "Arrive at the steps"],
    ["word-6f", "Close the card"],
    ["browse-12f", "Look over the roofs"],
    ["scroll+15f", "Read the page"],
    ["first+6f", "Open the first gap"],
    ["last+1.5s", "Read it whole"],
  ],
  formats: { "9:16": card, "4:5": card, "1:1": card },
})
