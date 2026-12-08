"use client"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import "./outcome-summary.css"

export type OutcomeSummaryProps = {
  /** Checked against something real: tests, a query, a source. */
  verified?: string[]
  /** Taken as true without checking. */
  assumed?: string[]
  /** Left undone, and why. */
  incomplete?: string[]
  /** Accessible name. Defaults to "Outcome". */
  label?: string
}

const sections: { key: "verified" | "assumed" | "incomplete"; title: string; glyph: GlyphStatus }[] = [
  { key: "verified", title: "Verified", glyph: "complete" },
  { key: "assumed", title: "Assumed", glyph: "pending" },
  { key: "incomplete", title: "Couldn't do", glyph: "skipped" },
]

/** How sure an agent is about its result: what it checked, what it assumed, what it couldn't do. */
export function OutcomeSummary(props: OutcomeSummaryProps) {
  return (
    <section data-slot="outcome-summary" aria-label={props.label ?? "Outcome"}>
      {sections.map((section) => {
        const items = props[section.key] ?? []
        return (
          <div
            key={section.key}
            data-sd-outcome-section=""
            data-kind={section.key}
            data-empty={items.length ? undefined : ""}
          >
            <div data-sd-outcome-head="">
              <StatusGlyph status={section.glyph} />
              <h3>{section.title}</h3>
              <span data-sd-outcome-count="">{items.length}</span>
            </div>
            {items.length ? (
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p data-sd-outcome-none="">None</p>
            )}
          </div>
        )
      })}
    </section>
  )
}
