export type WorkspaceChange = {
  file: string
  added: number
  removed: number
  status: "open" | "kept" | "undone"
}
export type WorkspaceMessage = {
  id: number
  request: string
  file: string
  reply: string
  status?: "running" | "error"
  changes?: WorkspaceChange[]
}
export type WorkspaceReply = string | { reply: string; changes?: Record<string, string> }
export type WorkspaceLine = { type: "same" | "add" | "del"; text: string; number: number | null }

export function diffText(before: string, after: string): WorkspaceLine[] {
  const a = before.split("\n")
  const b = after.split("\n")
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  const lines: WorkspaceLine[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ type: "same", text: b[j], number: ++j })
      i++
    } else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1]))
      lines.push({ type: "del", text: a[i++], number: null })
    else lines.push({ type: "add", text: b[j], number: ++j })
  }
  return lines
}

export function fileChange(file: string, before: string, after: string): WorkspaceChange {
  const lines = diffText(before, after)
  const count = (type: WorkspaceLine["type"]) => lines.filter((line) => line.type === type).length
  return { file, added: count("add"), removed: count("del"), status: "open" }
}

export function settleFile(messages: WorkspaceMessage[], file: string, status: "kept" | "undone") {
  return messages.map((message) => ({
    ...message,
    changes: message.changes?.map((change) =>
      change.file === file && change.status === "open" ? { ...change, status } : change,
    ),
  }))
}

export function markEdited<Item extends { value: string; label: string; children?: Item[] }>(
  items: Item[],
  edited: (file: string) => boolean,
): Item[] {
  return items.map((item) => {
    const children = item.children && markEdited(item.children, edited)
    const same = children?.every((child, index) => child === item.children![index]) ?? true
    if (same && !edited(item.value)) return item
    return { ...item, label: edited(item.value) ? `${item.label}, edited` : item.label, ...(children && { children }) }
  })
}
