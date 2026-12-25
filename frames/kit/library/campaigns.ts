import release from "../films/release-day.ts"
import tide from "../films/high-tide.ts"
import market from "../films/night-market.ts"
import kite from "../films/kite-launch.ts"
import casa from "../films/casa-tufo.ts"
import isobar from "../films/isobar.ts"
import type { FilmPlan } from "../shared/direct.ts"

type Campaign = {
  plan: FilmPlan
  tag: string
  start: string
  cut: string
  handoff: string
  edit: string
  notes: Record<string, string>
}
export const campaigns: Campaign[] = [
  {
    plan: release.plan,
    tag: "Software",
    start: "canary-rollout",
    cut: "half",
    handoff: "The version typed in the terminal is the one that fills the servers and the one the station board spells out.",
    edit: "Set half to ten+2s to make everybody wait. The last servers and the board keep their distance from it, so the film grows by a second.",
    notes: {
      terminal: "An empty prompt.",
      type: "The first key goes down. The terminal is otherwise empty.",
      run: "Return. The log starts to scroll.",
      done: "The build reports its time and the picture holds for half a second.",
      deploy: "A thousand servers, all still on the old version.",
      ten: "One in ten has changed over.",
      half: "Half and half. This is the frame on the cover.",
      all: "The last few dots turn green.",
      board: "The grid of servers turns over in tiles and comes up as a station board.",
      stop: "The last letter drops into place.",
    },
  },
  {
    plan: tide.plan,
    tag: "Data",
    start: "question-field",
    cut: "crest",
    handoff: "The answer to the question is 5.3 m at 14:38. The same height stops the water and marks one day in the year.",
    edit: "Move crest and the water takes longer to arrive. The number counts to the same height either way.",
    notes: {
      question: "A white frame and an empty field.",
      ask: "Typing starts in a field a hundred pixels tall. The rest of the frame stays white.",
      send: "The box opens by one line to make room for the answer.",
      rise: "The answer becomes the picture. The water starts low.",
      crest: "The number and the water stop together.",
      year: "Twelve months of tides, one small wave to a day.",
      find: "Everything fades except 22 February.",
      sea: "The drawing gives way to a filmed-looking sea with bars above and below.",
      name: "The title holds in small type over the horizon.",
    },
  },
  {
    plan: market.plan,
    tag: "Print",
    start: "playbill",
    cut: "tear",
    handoff: "The telegram announces the stalls, the playbill gives the date and the poster torn out from under it shouts the hour.",
    edit: "Set headline to bill+2b to print the big line sooner. The date waits for its own mark.",
    notes: {
      telegram: "The blank form.",
      wire: "The first strip of tape goes down on the form.",
      stamp: "The office stamps the date, a little crooked.",
      bill: "An empty sheet, pinned up.",
      headline: "The red line prints in the fattest face in the case.",
      date: "The date goes in last.",
      tear: "The bill tears down the middle. The red wedge is already behind it.",
      shout: "The word starts small at the mouth of the cone.",
    },
  },
  {
    plan: kite.plan,
    tag: "Product",
    start: "instant-sole",
    cut: "apart",
    handoff: "Seven words make a claim about weight. The shoe comes apart to back it up and the number arrives in red.",
    edit: "Set tread to apart+4b to hold the five layers in the air for longer.",
    notes: {
      word: "One word to a beat, each in its own face.",
      shoe: "The type stops and the shoe is simply there.",
      apart: "Five layers, evenly spaced.",
      tread: "The stack tips to show the rubber.",
      weight: "The digits start to roll on a red sheet.",
      stop: "142 grams, cut off by the edge of the frame.",
    },
  },
  {
    plan: casa.plan,
    tag: "Places",
    start: "picture-headline",
    cut: "word",
    handoff: "The steps, the roofs and the lamp return as three small pictures inside the last sentence. Replace House, Roofs and Room once and they change everywhere.",
    edit: "Set last to first+1s to open the three gaps faster.",
    notes: {
      house: "The front steps, close up.",
      word: "The yellow card has closed over the steps. The way out is through the O.",
      browse: "The same house, now on its web page.",
      scroll: "The page starts to move at reading speed.",
      end: "The scroll reaches the footer.",
      sentence: "The line is complete before any picture arrives.",
      first: "The words move apart to let the steps in.",
      last: "The lamp takes the last gap.",
    },
  },
  {
    plan: isobar.plan,
    tag: "Product",
    start: "kiln-turn",
    cut: "turn",
    handoff: "The chart gives depths in meters, the watch is rated in them and the water stops at the number. The watch stands on another piece’s turntable.",
    edit: "Set turn to water-1s to keep the dial in view until the cut.",
    notes: {
      map: "Close on the compass.",
      chart: "The camera is still leaving the compass.",
      watch: "The back of the watch comes round first.",
      dial: "Calipers take the width of the case.",
      turn: "The dial faces the camera and the lens moves in.",
      water: "A dark sea starts to fill the frame.",
      depth: "Three hundred meters.",
    },
  },
]
