export const skillDirectory = "/.well-known/agent-skills"

export const publicSkills = [
  {
    name: "extract-taste",
    title: "Extract a design language",
    summary: "Turn a reference into editable tokens, type samples and a new design.",
    prompt:
      "Extract the design language from this screenshot. Show the type scale, colors and spacing in an editable style sheet, then apply them to a settings panel.",
  },
  {
    name: "improve-ui",
    title: "Improve an existing interface",
    summary: "Find where a task breaks down and verify the fix in your app.",
    prompt:
      "Check the keyboard flow in our filter menu. Fix any focus traps and verify where focus lands after I press Escape.",
  },
  {
    name: "sodium-mcp",
    title: "Record a browser interaction",
    summary: "Use Sodium MCP to compare motion, inspect layout or find components.",
    prompt:
      "Open https://sodium-ui.dev/components/slat-reveal and record a click on “Swap image”. Repeat with reduced motion and show both recordings at the same timestamps.",
  },
].map((skill) => ({
  ...skill,
  path: `${skillDirectory}/${skill.name}/SKILL.md`,
  install: `npx skills add hluaguo/sodium --skill ${skill.name}`,
}))
