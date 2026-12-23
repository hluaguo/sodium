# Direct a product film

Start with an example and alter a single decision. If moving a mark is enough to change the edit, the timing is doing its job.

| Film | Moment to inspect | What to change |
| --- | --- | --- |
| [Release Day](./release-day.json) | `half` | Hold the rollout before the station board turns |
| [High Tide](./high-tide.json) | `crest` | Give one number to a question, a color field and a chart |
| [Night Market](./night-market.json) | `tear` | Tear one moving poster off another |
| [Kite Launch](./kite-launch.json) | `apart` | Hold the exploded shoe and listen to the cut accents move |
| [Casa Tufo](./casa-tufo.json) | `word` | Replace `House`, `Roofs` and `Room` with your own place |
| [Isobar](./isobar.json) | `turn` | Put another 3D sculpture on the turntable |

```sh
sodium frames init night-market
cd night-market
node kit/scripts/frames.mjs inspect kit/films/night-market.json --at tear
node kit/scripts/frames.mjs render kit/films/night-market.json print.html --props inputs.json
```

Inside a project, the local script uses your copied TypeScript. Outside it, the Sodium CLI can see the full installed library. Change `headline` in the film to `bill+2b` and run `npm run preview`. Open the new local `index.html` to see the red line print sooner.

## Write a cut

```ts
import { direct, draft, paint } from "./kit/index.ts"
import bill from "./kit/motions/playbill.ts"
import tear from "./kit/transitions/paper-tear.ts"
import shout from "./kit/motions/loudhailer.ts"

const parts = [bill, tear, shout]
const plan = draft(parts, { id: "first-post", duration: 9, bpm: 120 })
const film = direct(plan, parts)
await film.prepare?.()
const moment = film.trace("2-cut")
paint(context, film, moment.seconds / film.duration, film.defaults)
```

Use a 16 by 9 canvas and a 2D drawing context. Load the fonts before drawing. `draft` uses the order of its sources. The transition shares time with the outgoing and incoming pictures.

A film brief is ordinary [JSON with a schema](../film.schema.json). Set the first shot to zero. Each later shot begins at a cut. An incoming transition spans half its length before and half after that cut. Other camera, layer and cursor times are absolute on the film clock.

- A number names a second. `45f` selects frame 45. `3b` selects the fourth beat when counting from zero. `click-4f` places a cue four frames before the contact.
- A source pose is a named sample, `start`, `poster`, `end` or a normalized fraction. A pin such as `{ "frame": "Drop the headline", "on": "headline" }` makes the source reach that pose at the mark. Repeating the source value creates a hold.
- Put an image label in `media`, bind the label in a shot’s `images`, then supply `--media "Photo=coast.jpg"`. In a plate use `capture` for a framed shot, `frame` for a single pose or `play` for a separate clock. Use `@Photo` as a shot to see the media directly.
- For a 3D stage set `object.use` to a second model ID. `object.frame` sets the initial source pose. Optional `object.to` runs its mechanism through the shot. `turn` is in degrees. `scale` multiplies the fitted size. Supply `--object replacement.glb` to override the native sculpture.
- Layers can cross cuts and have independent source pins. Animate the center `x`, `y`, width, optional height, rotation, radius and opacity in `poses`. Give each layer an optional oval mask or blend mode.
- `takes` maps a recording’s on-screen time to input seconds. Bind the pressed moment and release separately. A cursor uses normalized screen coordinates. Use `--follow` with `take` to fit a camera to the measured target.
- Supply `formats` for portrait, square and editorial crops. Choose `poster` if you want the whole frame and a title, `cover` for a crop or `matte` for a soft surround. A poster takes any typeface in the kit as `type`, with `italic`, `weight` and a `size` given as a share of the width. Word times in `captions` follow the same marks as shots.

## Deliver the picture

```sh
sodium frames render release-day release.mp4 --fps 60 --no-captions
sodium frames render release-day release.srt
sodium frames render isobar dial.png --at turn
sodium frames render night-market portrait.png --ratio 9:16 --board
sodium frames render casa-tufo casa.html --media House=steps.jpg
```

To change the props and cut points after delivery, keep the project created by `init`. A rendered page, still or movie is a snapshot of those inputs.
