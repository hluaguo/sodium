import { libraryIndex } from "../site/lib/library-index.ts"
import { collections } from "../frames/kit/collections.ts"
import { intro, layerNames } from "../frames/kit/registry.ts"
import { entries } from "../frames/kit/scripts/frames.mjs"
import { briefs, films, listed, text } from "../frames/kit/scripts/portable.mjs"
import { manifest, skill } from "../frames/kit/scripts/project.mjs"
import { download } from "../frames/kit/scripts/release.mjs"

const catalog = await entries()
const campaigns = await films()
const layers = layerNames.map((name) => ({
  name,
  intro: intro[name],
  count: catalog.filter((entry) => entry.layer === name).length,
}))
const files = new Map([
  ["registry.json", manifest(catalog, { layers, collections, films: listed(campaigns) })],
  [skill, text(skill)],
  ["kit/film.schema.json", text("kit/film.schema.json")],
  ["kit/vendor/three-LICENSE.txt", text("kit/vendor/three-LICENSE.txt")],
])
for (const [file, brief] of briefs(campaigns)) files.set(file, brief)
for (const { id, plan } of catalog) {
  if (plan)
    files.set(`kit/films/${id}.json`, JSON.stringify({ $schema: "../film.schema.json", ...plan }, null, 2) + "\n")
}
const output = [...files].map(([name, contents]) => ["frames/" + name, contents])
output.push(["library.json", JSON.stringify(libraryIndex(catalog, campaigns))])
for (const [url, bytes] of download()) output.push([url.slice(1), bytes.toString("base64"), "base64"])
process.stdout.write(JSON.stringify(output))
