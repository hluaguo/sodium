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
    name: "review-motion",
    title: "Fix janky motion",
    summary:
      "Find slow, inconsistent or inaccessible transitions in your project and correct them. Works with any framework.",
    prompt:
      "Review the motion in this project. Start with menus, dialogs and anything people open many times a day. Show me the five worst transitions, then fix them and prove each one in the browser.",
  },
  {
    name: "sodium-cli",
    title: "Run UI checks from the terminal",
    summary: "Search components, audit a page in CI or save a filmstrip without connecting an MCP server.",
    prompt:
      "Use the Sodium CLI to check our checkout page at 360 and 1280 pixels. Report layout and accessibility findings by width and save a JPEG of both views.",
  },
  {
    name: "sodium-mcp",
    title: "Record a browser interaction",
    summary: "Use Sodium MCP to compare motion, inspect layout or find components.",
    prompt:
      "Open https://sodium-ui.dev/components/slat-reveal and record a click on “Swap image”. Repeat with reduced motion and show both recordings at the same timestamps.",
  },
  {
    name: "sodium-motion",
    title: "Make a product video",
    summary: "Turn a real interaction into an editable launch film, an MP4 and a six-frame review strip.",
    prompt:
      "Make a 12-second product film for https://sodium-ui.dev/blocks/product-configurator. Rake light across the oak, open the middle door and let a tiny walnut jump out and become the finish swatch. Make it work on mute. Export the MP4, six review frames and editable source.",
  },
].map((skill) => ({
  ...skill,
  path: `${skillDirectory}/${skill.name}/SKILL.md`,
  install: `npx skills add hluaguo/sodium --skill ${skill.name}`,
}))
