import { matchesCollection } from "./discovery.ts"

export const asks = [
  "Something that turns",
  "Something that comes apart",
  "Something that opens",
  "Something that counts",
  "Something that flows",
]
const filler = new Set(
  "a an and anything for give i is it like me my need of one show some something that the thing things to want which with".split(
    " ",
  ),
)
const movements: [asked: RegExp, found: RegExp][] = [
  [/^(turn|spin|rotat|revolv|orbit)/, /\b(turn(s|ing|table)?\b|spin|rotat|revolv|orbit|flip|dial)/],
  [/^(apart|tear|explod|peel|break)/, /\b(apart|explod|tear|torn|peel|layers? of|split)/],
  [/^(open|unfold|reveal)/, /\b(open(s|ing)?\b|unfold|reveal|iris|sleeve|peel)/],
  [/^(count|tick)/, /\b(count(s|er|ing|down)?\b|ticker|odometer|digits?\b|numeral|meter\b)/],
  [/^(flow|stream|drift)/, /\b(flow|stream|beam|waves?\b|tide|current|marquee|drift)/],
  [/^(fall|drop|land)/, /\b(fall|drop(s|ping)?\b|lands?\b|scatter|gravity)/],
  [/^(draw|trac)/, /\b(draws?\b|drawing|drawn|trace|stroke|pen\b)/],
  [/^(types\b|typing|writ)/, /\b(typing|types\b|typewriter|terminal|handwrit|telegram)/],
  [/^(spring|bounc|snap)/, /\b(spring|bounc|elastic|snap|magnet)/],
]

export function matchesAsk(content: string, query: string) {
  const text = content.toLowerCase()
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}&+.#-]+/u)
    .filter(Boolean)
  const wanted = words.filter((word) => !filler.has(word))
  if (!wanted.length) return matchesCollection(content, query)
  const known = wanted.map((word) => movements.find(([asked]) => asked.test(word))?.[1])
  return wanted.every((word, i) => {
    if (matchesCollection(content, word)) return true
    if (known[i]) return known[i].test(text)
    return known.some(Boolean) && /^(come|go|get|move)/.test(word)
  })
}
