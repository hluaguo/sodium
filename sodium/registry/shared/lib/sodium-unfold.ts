import { flip } from "./sodium-flip"
import { createSound, type Hit } from "./sodium-sound"

const crease = (hz: number, at: number, gain: number): Hit => ({
  layers: [
    { noise: [420, 3100], level: 0.62, span: 0.34, decay: 5 },
    { noise: [2400, 9000], level: 0.24, span: 0.1 },
    { hz, level: 0.5, span: 0.7, decay: 6.5 },
  ],
  ms: 54,
  at,
  gain,
})

export const unfoldSounds = {
  open: createSound({
    hits: [crease(262, 0, 0.5), crease(330, 72, 0.65), crease(440, 150, 0.8)],
    loudness: 0.065,
    room: 0.04,
  }),
  close: createSound({ hits: [crease(330, 0, 0.7), crease(220, 64, 0.6)], loudness: 0.045, room: 0.03 }),
}

export async function unfold(panel: HTMLElement, open: boolean) {
  const list = panel.parentElement!.parentElement!
  const rows = Array.from(list.children, (el, i) => ({ el: el as HTMLElement, key: String(i) }))
  const show = (shown: boolean) => {
    if (panel.hidden !== shown) return
    flip(rows, () => {
      panel.hidden = !shown
      return true
    })
  }
  panel.toggleAttribute("data-open", open)
  if (open) return show(true)
  await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished))
  if (!panel.hasAttribute("data-open")) show(false)
}
