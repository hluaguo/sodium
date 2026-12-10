"use client"
import { DocumentProcessingDesk, type DocumentRecord } from "@/components/ui/document-processing-desk"

const documents: DocumentRecord[] = [
  {
    id: "doc-1",
    name: "invoice-1042.pdf",
    text: "INVOICE\n\nNorthstar Studio\nInvoice #1042\nIssued: 2026-12-01\n\nDesign services        $1,200.00\n\nTotal due             $1,200.00",
    fields: { reference: "1042", vendor: "Northstar Studio", date: "2026-12-01", total: "1200.00" },
    validated: false,
  },
  {
    id: "doc-2",
    name: "invoice-1043.pdf",
    text: "INVOICE\n\nFieldwork Labs\nInvoice #1043\nIssued: 2026-12-03\n\nResearch services       $380.00\n\nTotal due               $380.00",
    fields: { reference: "1043", vendor: "Fieldwork Labs", date: "2026-12-03", total: "380.00" },
    validated: false,
  },
]

export function Example() {
  return <DocumentProcessingDesk initialDocuments={documents} />
}
