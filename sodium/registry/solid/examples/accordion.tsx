import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"

function Example() {
  return (
    <Accordion aria-label="FAQ" defaultValue={["agents"]} style={{ width: "min(100%, 26rem)" }}>
      <AccordionItem value="frameworks">
        <AccordionTrigger>Which frameworks?</AccordionTrigger>
        <AccordionPanel>React 19 and Solid 2. Both wrap the same ui-sdk parts and share one stylesheet.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="agents">
        <AccordionTrigger>Can agents use these?</AccordionTrigger>
        <AccordionPanel>Yes. Every component registers with ui-sdk's agent bridge, by its label.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="styling">
        <AccordionTrigger>How do I restyle them?</AccordionTrigger>
        <AccordionPanel>
          Override the --sd-* tokens, or write CSS against data-slot attributes. Yours wins.
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

export { Example }
