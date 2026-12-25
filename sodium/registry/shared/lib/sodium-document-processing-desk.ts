export type FieldValues = { reference: string; vendor: string; date: string; total: string }
export type FieldName = keyof FieldValues
export type DocumentText = {
  text: string
  x: number
  y: number
  size?: number
  bold?: boolean
  muted?: boolean
  end?: boolean
}
export type DocumentRegion = { x: number; y: number; width: number; height: number }
export type DocumentPage = {
  width: number
  height: number
  image?: string
  text?: DocumentText[]
  rules?: { x: number; y: number; width: number }[]
  stamp?: { lines: string[]; x: number; y: number; rotate?: number }
  regions?: Partial<Record<FieldName, DocumentRegion>>
}
export type DocumentRecord = {
  id: string
  name: string
  text: string
  fields: FieldValues
  validated: boolean
  page?: DocumentPage
  notes?: Partial<Record<FieldName, string>>
}

export const documentFields = [
  { key: "reference", label: "Invoice number", error: "Enter the invoice number." },
  { key: "date", label: "Invoice date", error: "Use a real date, like 2026-12-01." },
  { key: "vendor", label: "Vendor", error: "Enter who sent it." },
  { key: "total", label: "Total amount", error: "Use a number of 0 or more." },
] as const

export function validField(key: FieldName, value: string) {
  if (!value.trim()) return false
  if (key === "total") return Number.isFinite(Number(value)) && Number(value) >= 0
  if (key !== "date") return true
  const date = new Date(value + "T00:00:00Z")
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

export const invalidFields = (fields: FieldValues) =>
  documentFields.filter(({ key }) => !validField(key, fields[key])).map(({ key }) => key)

export const validFields = (fields: FieldValues) => !invalidFields(fields).length

export const flaggedField = (record?: DocumentRecord) =>
  documentFields.find(({ key }) => record?.notes?.[key])?.key ?? null

export function pageFocus(page: DocumentPage, field: FieldName | null) {
  const region = field ? page.regions?.[field] : undefined
  return {
    "--_ratio": page.height / page.width,
    "--_x": region ? (region.x + region.width / 2) / page.width : 0,
    "--_y": region ? (region.y + region.height / 2) / page.height : 0,
  }
}

export function nextToCheck(items: DocumentRecord[], id: string) {
  const start = items.findIndex((item) => item.id === id)
  return [...items.slice(start + 1), ...items.slice(0, start + 1)].find((item) => !item.validated && item.id !== id)
}

export async function readDocument(file: File): Promise<Omit<DocumentRecord, "id">> {
  const record = { name: file.name, fields: { reference: "", vendor: "", date: "", total: "" }, validated: false }
  if (file.type.startsWith("text/")) return { ...record, text: await file.text() }
  if (!file.type.startsWith("image/"))
    return {
      ...record,
      text: "This file is ready to check, but its pages can’t be shown here. Fill in the fields by hand.",
    }
  const { width, height } = await createImageBitmap(file)
  return { ...record, text: file.name, page: { width, height, image: URL.createObjectURL(file) } }
}
