import { film, shot } from "../index.ts"
import loudhailer from "../motions/loudhailer.ts"
import playbill from "../motions/playbill.ts"
import telegram from "../motions/telegram.ts"
import paperTear from "../transitions/paper-tear.ts"

const card = {
  fit: "poster",
  type: "condensed",
  size: 0.24,
  weight: 400,
  title: "NIGHT MARKET",
  subtitle: "$subtitle, on the old pier",
  paper: "$accent",
  ink: "$paper",
} as const

export default film({
  name: "Night Market",
  description:
    "A telegram gives the news away. The printer sets a bill in every face he owns and somebody shouts it down the pier.",
  title: "Night Market",
  subtitle: "Saturday 9 May",
  paper: "#ecdfc2",
  ink: "#231d18",
  accent: "#a8321f",
  shots: {
    telegram: shot(telegram, {
      name: "Wire the news",
      length: 5.6,
      from: 0.06,
      title: "FORTY STALLS ON THE OLD PIER STOP OPEN TILL THE LAST TRAM STOP BRING AN EMPTY BAG",
      subtitle: "4 MAY 1912",
      pins: { "Stamp the date": "stamp" },
    }),
    bill: shot(playbill, {
      name: "Print the bill",
      length: 5.4,
      from: 0.08,
      title: "$title",
      subtitle: "$subtitle",
      paper: "$paper",
      ink: "$ink",
      accent: "$accent",
      pins: { "Drop the headline": "headline", "Print the date": "date" },
    }),
    tear: shot(loudhailer, {
      name: "Shout about it",
      length: 4,
      enter: { use: paperTear, length: "24f" },
      title: "TONIGHT",
      subtitle: "The old pier, from seven",
      pins: { "Say it quietly": "shout" },
    }),
  },
  marks: { wire: 0.4, stamp: 4.6, headline: 7, date: 9.4, shout: "tear+1s" },
  poster: "date+18f",
  sounds: [{ at: "stamp", sound: "impact", gain: 0.24, pitch: -3 }],
  samples: [
    ["wire+30f", "Type the first strip"],
    ["stamp", "Stamp the date"],
    ["headline", "Drop the headline"],
    ["date", "Print the date"],
    ["tear", "Tear the bill"],
    ["shout+45f", "Say it louder"],
  ],
  formats: { "9:16": card, "4:5": card, "1:1": { fit: "cover" } },
})
