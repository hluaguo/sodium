import { publicSkills } from "../../skills/registry.ts"

export const fixSkill = publicSkills.find((skill) => skill.name === "review-motion")!

const reducedQuery = "@media (prefers-reduced-motion: reduce)"

export const faults = [
  {
    id: "open",
    action: "Open the filter",
    problem:
      "The menu unrolls from nothing and starts at its slowest, so your click seems ignored. The browser also lays it out again on every frame.",
    fixed: "The menu fades in from its button and moves most at the start, so it answers your click at once.",
    before: `.menu { max-height: 0; }
.menu[data-open] {
  max-height: 12rem;
  transition: max-height 600ms ease-in;
}`,
    after: `.menu { opacity: 0; scale: 0.96; }
.menu[data-open] {
  opacity: 1;
  scale: none;
  transition: opacity 220ms ease-out,
    scale 220ms ease-out;
}`,
  },
  {
    id: "close",
    action: "Pick “Overdue”",
    problem:
      "You are done with the menu, but it takes as long to leave as it took to arrive and covers the list you asked for.",
    fixed: "It leaves in half the time it took to arrive. You see the list you asked for straight away.",
    before: `.menu {
  transition: max-height 600ms ease-in,
    visibility 600ms;
}`,
    after: `.menu, .dialog {
  transition: opacity 110ms, scale 110ms,
    visibility 110ms;
}`,
  },
  {
    id: "hover",
    action: "Hover the edge of “New invoice”",
    problem:
      "The button runs from the pointer. At its lower edge it shakes, because moving away ends the hover that moved it.",
    fixed: "The button stays under the pointer and only its icon turns. You can click it anywhere.",
    before: `.new-invoice { transition: transform 150ms; }
.new-invoice:hover {
  transform: translateY(-10px);
}`,
    after: `.new-invoice svg { transition: transform 150ms; }
.new-invoice:hover svg {
  transform: rotate(90deg);
}`,
  },
  {
    id: "dialog",
    action: "Click “New invoice”",
    problem: "The form grows from a dot and overshoots. You wait for it to settle before you can read it or type.",
    fixed: "The form arrives close to full size and stops where it lands. You can start typing at once.",
    before: `.dialog {
  transform: scale(0);
  transition: transform 700ms
    cubic-bezier(0.34, 1.56, 0.64, 1);
}
.dialog[data-open] { transform: none; }`,
    after: `.dialog { opacity: 0; scale: 0.96; }
.dialog[data-open] {
  opacity: 1;
  scale: none;
  transition: opacity 220ms ease-out,
    scale 220ms ease-out;
}`,
  },
  {
    id: "rows",
    action: "Make the rows compact",
    problem:
      "“transition: all” animates everything that changes, including height and text size. Every row crawls while you try to read it.",
    fixed: "The rows change size in one step. Only the background color is animated.",
    before: `.invoice {
  transition: all 600ms ease-in-out;
}`,
    after: `.invoice {
  transition: background-color 150ms;
}`,
  },
  {
    id: "reduced",
    action: "Ask for less motion",
    problem:
      "Movement makes some people dizzy, so they turn it off in their system settings. This screen never checks. It runs with that setting on while this row is selected.",
    fixed: "Now the screen checks. The menu and the form only fade, and the icon stays still.",
    before: "",
    after: `${reducedQuery} {
  .menu, .dialog { scale: none; }
  .new-invoice:hover svg { transform: none; }
}`,
  },
] as const

export type FaultId = (typeof faults)[number]["id"]

const inVersion = (version: string, css: string) => `.invoices[data-version="${version}"] {\n${css}\n}`

export const faultStyles = [
  inVersion("before", faults.map((fault) => fault.before).join("\n")),
  inVersion("after", faults.map((fault) => fault.after).join("\n")),
  inVersion("after", faults.at(-1)!.after.replace(reducedQuery, "&[data-reduced]")),
]
  .join("\n")
  .replaceAll(":hover", ":is(:hover, [data-hover])")
