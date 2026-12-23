export const frameFor = new Map([
  ["easing-editor", "curve-editor"],
  ["motion-editor", "verb-director"],
  ["line-chart", "tide-curve"],
  ["image-compare", "before-after"],
  ["prompt-composer", "question-field"],
  ["terminal", "terminal-build"],
  ["media-queue", "button-to-player"],
  ["split-flap", "split-flap"],
  ["order-tracker", "receipt"],
  ["place-explorer", "sea-chart"],
  ["switch", "out-of-office"],
])
export const interfaceFor = new Map(Array.from(frameFor, ([ui, frame]) => [frame, ui]))
