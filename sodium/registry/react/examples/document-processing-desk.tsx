"use client"
import {
  DocumentProcessingDesk,
  type DocumentPage,
  type DocumentRecord,
} from "@/components/ui/document-processing-desk"

type Invoice = {
  vendor: string
  contact: string
  reference: string
  issued: string
  lines: [string, string, string][]
  total: string
  stamp?: DocumentPage["stamp"]
}

function invoicePage({ vendor, contact, reference, issued, lines, total, stamp }: Invoice): DocumentPage {
  const end = 252 + lines.length * 30
  return {
    width: 480,
    height: 500,
    stamp,
    rules: [{ x: 40, y: 220, width: 400 }, ...lines.map((_, index) => ({ x: 40, y: 252 + index * 30, width: 400 }))],
    text: [
      { text: vendor, x: 40, y: 60, size: 18, bold: true },
      { text: contact, x: 40, y: 78, muted: true },
      { text: "Invoice", x: 440, y: 60, size: 18, end: true },
      { text: "Number", x: 40, y: 128, size: 10, muted: true },
      { text: reference, x: 40, y: 145, size: 12, bold: true },
      { text: "Date", x: 160, y: 128, size: 10, muted: true },
      { text: issued, x: 160, y: 145, size: 12, bold: true },
      { text: "Billed to", x: 300, y: 128, size: 10, muted: true },
      { text: "Riverside Community Hall", x: 300, y: 145, size: 12 },
      { text: "Accounts, first floor", x: 300, y: 161, muted: true },
      { text: "Description", x: 40, y: 210, size: 10, muted: true },
      { text: "Quantity", x: 330, y: 210, size: 10, muted: true, end: true },
      { text: "Amount", x: 440, y: 210, size: 10, muted: true, end: true },
      ...lines.flatMap(([description, quantity, amount], index) => [
        { text: description, x: 40, y: 240 + index * 30, size: 12 },
        { text: quantity, x: 330, y: 240 + index * 30, size: 12, end: true },
        { text: amount, x: 440, y: 240 + index * 30, size: 12, end: true },
      ]),
      { text: "Total due", x: 40, y: end + 32, size: 12, bold: true },
      { text: total, x: 440, y: end + 32, size: 16, bold: true, end: true },
      { text: "Please pay within 30 days. Thank you.", x: 40, y: 460, muted: true },
    ],
    regions: {
      vendor: { x: 32, y: 40, width: 260, height: 28 },
      reference: { x: 32, y: 130, width: 88, height: 22 },
      date: { x: 152, y: 130, width: 116, height: 22 },
      total: { x: 344, y: end + 14, width: 104, height: 26 },
    },
  }
}

const documents: DocumentRecord[] = [
  {
    id: "programme",
    name: "programme-printing.pdf",
    text: "",
    fields: { reference: "1042", vendor: "Willow Street Printers", date: "2026-12-01", total: "1200.00" },
    validated: false,
    page: invoicePage({
      vendor: "Willow Street Printers",
      contact: "12 Willow Street",
      reference: "1042",
      issued: "1 December 2026",
      lines: [
        ["Concert programmes, 16 pages", "400", "$960.00"],
        ["Folding and stapling", "400", "$180.00"],
        ["Delivery", "1", "$60.00"],
      ],
      total: "$1,200.00",
    }),
  },
  {
    id: "catering",
    name: "concert-catering.pdf",
    text: "",
    fields: { reference: "C-207", vendor: "Garden Gate Catering", date: "2026-12-03", total: "380.00" },
    validated: false,
    notes: { total: "The stamp hides the first digit. The two lines above add up to $830.00." },
    page: invoicePage({
      vendor: "Garden Gate Catering",
      contact: "4 Mill Lane",
      reference: "C-207",
      issued: "3 December 2026",
      lines: [
        ["Hot buffet", "60", "$540.00"],
        ["Tea, coffee and cake", "60", "$290.00"],
      ],
      total: "$830.00",
      stamp: { lines: ["RECEIVED", "4 DEC 2026"], x: 340, y: 346, rotate: -7 },
    }),
  },
]

export function Example() {
  return <DocumentProcessingDesk title="Concert invoices" initialDocuments={documents} />
}
