# Direct a product film

Each example is one `film.ts`. Start with one and change a single decision.

| Film | Moment to inspect | What to change |
| --- | --- | --- |
| [Release Day](./release-day.ts) | `half` | Hold the rollout before the station board turns |
| [High Tide](./high-tide.ts) | `crest` | Give one number to a question, a color field and a chart |
| [Night Market](./night-market.ts) | `tear` | Tear one moving poster off another |
| [Kite Launch](./kite-launch.ts) | `apart` | Hold the exploded shoe and listen to the cut accents move |
| [Casa Tufo](./casa-tufo.ts) | `word` | Replace `House`, `Roofs` and `Room` with your own place |
| [Isobar](./isobar.ts) | `turn` | Put another 3D sculpture on the turntable |

```sh
sodium frames init night-market
cd night-market
npm run preview
```

Change `headline` in `film.ts` to `bill+2b`. The red line prints sooner and its sound moves with it.

```sh
sodium frames inspect film.ts --at tear
sodium frames render film.ts portrait.png --ratio 9:16 --board
sodium frames render film.ts film.mp4
sodium frames render casa-tufo casa.html --media House=steps.jpg
```

The [film guide](../README.md) explains every option.
