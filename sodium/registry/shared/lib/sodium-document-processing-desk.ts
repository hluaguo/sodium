export type FieldValues = { reference: string; vendor: string; date: string; total: string }
export type DocumentRecord = { id: string; name: string; text: string; fields: FieldValues; validated: boolean }

export function validFields(fields: FieldValues) {
  const date = new Date(fields.date + "T00:00:00Z")
  return !!(
    fields.reference.trim() &&
    fields.vendor.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(fields.date) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === fields.date &&
    fields.total.trim() &&
    Number.isFinite(Number(fields.total)) &&
    Number(fields.total) >= 0
  )
}
