export const works = [
  {
    slug: "rain-window",
    title: "Rain Window",
    summary: "Slide the window open to hear the rain. How far can you go without waking the cat?",
    component: "slider",
  },
  {
    slug: "sunset-slider",
    title: "Sunset Slider",
    summary: "Drag the sun to rewind a song and the last train along the coast.",
    component: "slider",
  },
  {
    slug: "split-flap",
    title: "Split Flap",
    summary: "Pick a destination and set the rhythm of a mechanical departures board.",
    component: "split-flap",
  },
  {
    slug: "paper-shredder",
    title: "Paper Shredder",
    summary: "Shred a Monday meeting invite to get an hour back. How long do you need to change your mind?",
    component: "fuse-undo-button",
  },
  {
    slug: "gingerbread-clock-out",
    title: "Gingerbread Clock Out",
    summary: "Catch the gingerbread man carrying your Clock out button before Santa asks for one quick change.",
    component: "button",
  },
] as const

export type Work = (typeof works)[number]
export const workHref = (work: Work) => "/playground/" + work.slug
export const workSource = (work: Work) => "/playground-assets/sodium-" + work.slug + ".zip"
