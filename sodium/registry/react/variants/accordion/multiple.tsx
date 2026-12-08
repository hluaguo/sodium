import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"

function Example() {
  return (
    <Accordion
      aria-label="Release checklist"
      multiple
      defaultValue={["tests", "docs"]}
      style={{ width: "min(100%, 26rem)" }}
    >
      <AccordionItem value="tests">
        <AccordionTrigger>Tests</AccordionTrigger>
        <AccordionPanel>Unit, parity and motion suites pass on both frameworks.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="docs">
        <AccordionTrigger>Docs</AccordionTrigger>
        <AccordionPanel>Every new part has props, styling and agent notes.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="changelog">
        <AccordionTrigger>Changelog</AccordionTrigger>
        <AccordionPanel>One line per change, written for the people who upgrade.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

export { Example }
