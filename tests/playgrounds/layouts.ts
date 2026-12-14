export const frameworkExamples = new Set(["button", "dialog", "dynamic-island", "project-board", "portfolio"])
export const kineticTypography = new Set(["rolling-text", "text-scramble", "text-morph"])

const layouts = [
  [1280, "light"],
  [390, "dark"],
  [320, "light"],
  [1280, "dark"],
] as const
const typographyLayouts = [...layouts, [390, "light"], [320, "dark"]] as const

export const blockLayouts = (name: string) => (kineticTypography.has(name) ? typographyLayouts : layouts)
export const screenshotPath = (name: string, width: number, theme: string) =>
  `tests/results/free-blocks/${name}-${width}-${theme}.png`
