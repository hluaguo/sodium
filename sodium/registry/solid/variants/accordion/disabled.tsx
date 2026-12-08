import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"

function Example() {
  return (
    <Accordion aria-label="Plan features" style={{ width: "min(100%, 26rem)" }}>
      <AccordionItem value="seats">
        <AccordionTrigger>Seats</AccordionTrigger>
        <AccordionPanel>Up to 25 members, billed per active seat.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="sso">
        <AccordionTrigger>Single sign-on</AccordionTrigger>
        <AccordionPanel>SAML and OIDC with any identity provider.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="audit" disabled>
        <AccordionTrigger>Audit log (Enterprise)</AccordionTrigger>
        <AccordionPanel>Every admin action, exportable for 7 years.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

export { Example }
