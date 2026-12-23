---
name: sodium-motion
description: Make or edit a product launch video, UI motion reel or short MP4 from a running app, a feature brief, supplied footage or a reference clip. Use for storyboarding, recording real interactions, animating transitions, scoring and rendering an editable film. For browser diagnostics alone use sodium-mcp or sodium-cli.
---

# Make a product video

Deliver a playable edit, the source to change it and a strip of review frames. If the request is only for a raw clip, stop after checking the capture. Work locally and keep publishing separate.

## Give the interaction an identity

Start with the feeling the viewer should remember. Write one sentence about what changes when someone acts. Sketch three different ways to stage that change and choose the one that could only belong to this product. Test the opening, the instant of contact and the payoff as stills at phone size. If a different logo would make the idea work for any app, try again.

Treat a registry example as a demonstration of behavior. Design a setting for the film, including its own typography, materials, light, sound and point of view. Style the working component in a local example with the product’s tokens, slots, content and artwork. Give the idle, pressed, waiting and finished states distinct personalities. Keep the public defaults reusable.

- A Send button can launch a winged love letter across the Alps. The mailbox raises its flag only when the letter arrives.
- A hand of illustrated cards can reveal what changing an easing curve feels like. Make the real editor handle conduct the cards.
- An approval can give a worried planet its rings. Let it flinch at Deny, recover at Approve and roll into the lettering.

Invent an idea for the brief. Pick one moving object, give it a job across cuts and let it return changed. Use a quiet beat before the surprise. The viewer should understand the cause and result on mute.

For a cinematic product film, find a material detail worth seeing at arm’s length and in extreme close-up. Stage a broad key light at a low angle so the viewer can read the relief of ink, metal or grain. Give moving parts contact shadows and a clear silhouette. Pick a restrained palette from the product. Pull focus from the detail to the control, hold the contact in focus and let a reflection travel with the gesture. A macro needs a high-resolution source or a modeled surface. Keep text out of the blur.

For a reference, inspect the opening, contact, fastest motion and landing at their actual times. Note shot lengths, direction, scale, where the eye lands and which sounds lead the cut. Apply that rhythm to original imagery and copy. Use supplied or original assets you can distribute.

For a brief alone, find the working example in the project. If the feature is still a concept, make an editable demo with sample data and identify it as a concept. Keep private information and real transactions out of the take.

## Capture the action

Use supplied footage if it already shows the change. Otherwise fix the viewport, theme, starting state and input. Include the control and the result in the crop. Omit the crop for overlays that leave the component.

### From a shell

Use local Chrome or Chromium. Check `npx sodium-mcp --help` for `--video` and `ffmpeg -encoders` for `libx264`. Run in an empty output directory. Replace the URL and selectors with the ones from the working page.

```sh
url=https://sodium-ui.dev/blocks/product-configurator
npx sodium-mcp capture "$url" \
  --click '[data-tessel-door="1"]' --region '[data-tessel-shelf]' \
  --width 1440 --height 1080 --duration 1100 --frames 6 \
  --out door.jpg --video door.mp4 > door.json
npx sodium-mcp capture "$url" \
  --click '[data-sd-configurator-choice][aria-label^="Walnut"]' --region '[data-sd-configurator-body]' \
  --width 1440 --height 1200 --duration 1100 --frames 6 \
  --out finish.jpg --video finish.mp4 > finish.json
```

Inspect both strips. In the first, only the center door should open. In the second, switching to walnut should change the cabinet finish, selected swatch and price. The silent MP4 holds recorded frames on a 60 fps timeline. The `--frames` count controls the strip. Keep the JSON with the take. Use `actionStartedMs` for the start of input, the reported click event for contact and `frameTimesMs` for the samples. Record separate short actions for a longer story.

### From a connected Sodium MCP session

Use this path for multi-step input, comparisons or a CLI without video export.

1. Open the URL with `sodium_open`. Find the control with `sodium_query` by role and accessible name, such as button “Bay 2 door open”. Pass the unique returned `target` to the click action in `sodium_capture`. Set `save_as`, `duration_ms`, `region` and `compact: false` to retain the full timing report.
2. For a comparison, reopen the same starting state, change one setting such as `reduced_motion` and save under a second name. Run `sodium_compare` with the two names as `baseline` and `candidate`. Inspect `framePairs` at matching elapsed input times. Label any `outsideRange` sample as a held boundary frame.
3. Retrieve originals with `sodium_frame` using the saved `capture`, `source: "recording"` and the recording `index`. If the client can save the returned images, place each at its reported `ms` and hold until the next timestamp. Otherwise capture a fresh take with a video-capable CLI or local recorder. Keep measurements tied to the take that produced them.

## Build the edit

Use the project’s renderer when available. Otherwise write a small local composition that can draw any frame from its timestamp. Keep the shot times, copy, assets and audio cues editable together. Wait for fonts and images before rendering. Seed any randomness so seeking backwards restores the same state.

For a 12-second product configurator film, build a knock-knock joke around the material itself.

| Time   | Picture and sound                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------------- |
| 0–2 s  | Move light across the grain. Put two wooden knocks on the center door.                                                    |
| 2–5 s  | Show all three bays. Click the center door at its recorded speed. Give the walnut inside a beat to wave.                  |
| 5–9 s  | Follow a walnut out of the open bay. Catch the light on its shell and match its outline to the swatch in the second take. |
| 9–12 s | Land on the new finish and the swatch that selected it. Hold “Choose your finish” while the sound resolves.               |

Match the outgoing object’s position, scale and direction to the next shot. Let it carry the cut. Keep text sharp and the pointer clear of the result. Build motion around the capture with masks, depth and camera moves. Keep measured UI frames intact and distinguish a replay, illustration or time change from real-time behavior.

## Render and review

Export at the requested aspect ratio. For a landscape master, use 1920 × 1080 at 60 fps when the source supports it. For numbered frames beginning at zero and a mixed soundtrack of matching length, run the following. Omit the second input and audio option for a silent edit.

```sh
ffmpeg -framerate 60 -i 'frames/%05d.png' -i score.wav \
  -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -movflags +faststart film.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate:format=duration film.mp4
```

Extract six frames from the encoded edit around its hardest transition. Choose approach, contact, departure, maximum change, landing and hold. Arrange them in a 3 × 2 strip with film timestamps. Inspect every frame of a fast handoff for accidental collisions, gaps and jumps in speed. Keep changing numbers and UI labels sharp by sampling them once per output frame. Check the opening and final copy at phone size, listen for sync and clipped tails, then check the whole story muted. Fix and rerender any broken transition.

Return the MP4, review strip, editable composition and exact rerender command. Identify any scripted behavior or held comparison frames and report any checks you could not run.
