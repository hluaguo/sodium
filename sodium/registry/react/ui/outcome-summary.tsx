"use client"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import "./outcome-summary.css"

export type OutcomeSummaryProps = {
  verified?: string[]
  assumed?: string[]
  incomplete?: string[]
  label?: string
}

const sections: { key: "verified" | "assumed" | "incomplete"; title: string; glyph: GlyphStatus }[] = [
  { key: "verified", title: "Verified", glyph: "complete" },
  { key: "assumed", title: "Assumed", glyph: "pending" },
  { key: "incomplete", title: "Couldn't do", glyph: "skipped" },
]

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
