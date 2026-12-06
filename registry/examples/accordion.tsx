import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"

function Example() {
  return (
    <Accordion aria-label="FAQ" defaultValue={["agents"]} style={{ width: "min(100%, 26rem)" }}>
      <AccordionItem value="solid">
        <AccordionTrigger>Why Solid 2?</AccordionTrigger>
        <AccordionPanel>Fine-grained updates: a change touches the DOM node that depends on it, with no virtual DOM diff.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="agents">
        <AccordionTrigger>Can agents use these?</AccordionTrigger>
        <AccordionPanel>Yes. Every component registers with ui-sdk's agent bridge, by its label.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="styling">
        <AccordionTrigger>How do I restyle them?</AccordionTrigger>
        <AccordionPanel>Override the --sd-* tokens, or write CSS against data-slot attributes. Yours wins.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

export { Example }
