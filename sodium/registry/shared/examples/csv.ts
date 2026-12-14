import { parseCsv, toCsv } from "@/lib/sodium-csv"

const sheet = 'Route,Visits\nHome,1840\n"Docs, examples and guides",920'
export const [header, ...rows] = parseCsv(sheet)
export const tabSeparated = toCsv([header, ...rows], { delimiter: "\t" })
