import { For } from "solid-js"

const DOT = {
  primitives: ["..###..", ".#...#.", "#..#..#", "#.###.#", "#..#..#", ".#...#.", "..###.."],
  components: ["###.###", "###.###", "###.###", ".......", "###.###", "###.###", "###.###"],
  blocks: ["#######", "#######", ".......", "####...", "####...", ".......", "#######"],
  templates: ["#######", "#.....#", "#######", "#..#..#", "#..#..#", "#..#..#", "#######"],
  docs: ["###.###", "#..#..#", "#..#..#", "#..#..#", "#..#..#", "#..#..#", "###.###"],
  search: [".###...", "#...#..", "#...#..", "#...#..", ".####..", ".....#.", "......#"],
  menu: [".......", "#######", ".......", "#######", ".......", "#######", "......."],
} as const

type DotIconName = keyof typeof DOT

export function DockGlyph(props: { icon: DotIconName }) {
  return (
    <svg viewBox="0 0 7 7" fill="currentColor">
      <For each={DOT[props.icon].flatMap((row) => Array.from(row))}>
        {(dot, index) => (
          <circle
            cx={(index() % 7) + 0.5}
            cy={Math.floor(index() / 7) + 0.5}
            r={dot === "#" ? 0.38 : 0.14}
            opacity={dot === "#" ? 1 : 0.25}
          />
        )}
      </For>
    </svg>
  )
}
