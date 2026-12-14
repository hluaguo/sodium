"use client"
import { Accordion, AccordionItem, AccordionTrigger, AccordionPanel } from "./accordion"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import "./outcome-summary.css"

export type OutcomeSummaryProps = {
  verified?: readonly string[]
  assumed?: readonly string[]
  incomplete?: readonly string[]
  label?: string
  defaultOpen?: ("verified" | "assumed" | "incomplete")[]
}

const sections: { key: "verified" | "assumed" | "incomplete"; title: string; glyph: GlyphStatus }[] = [
  { key: "verified", title: "Verified", glyph: "complete" },
  { key: "assumed", title: "Assumed", glyph: "pending" },
  { key: "incomplete", title: "Incomplete", glyph: "skipped" },
]

export function OutcomeSummary(props: OutcomeSummaryProps) {
  return (
    <section data-slot="outcome-summary">
      <Accordion
        multiple
        aria-label={props.label ?? "Outcome"}
        defaultValue={props.defaultOpen ?? sections.map((section) => section.key)}
      >
        {sections.map((section) => {
          const items = props[section.key] ?? []
          return (
            <AccordionItem
              key={section.key}
              value={section.key}
              data-kind={section.key}
              data-sd-outcome-section=""
              data-empty={items.length ? undefined : ""}
              disabled={!items.length}
            >
              <AccordionTrigger aria-label={section.title}>
                <StatusGlyph status={section.glyph} />
                <span>{section.title}</span>
                <span data-sd-outcome-count="">{items.length || "None"}</span>
              </AccordionTrigger>
              <AccordionPanel>
                {items.length ? (
                  <ul>
                    {items.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </AccordionPanel>
            </AccordionItem>
          )
        })}
      </Accordion>
    </section>
  )
}
