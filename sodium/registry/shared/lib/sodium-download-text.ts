export function downloadText(name: string, text: string, type: string) {
  downloadBlob(name, new Blob([text], { type }))
}

export function downloadBlob(name: string, content: Blob) {
  const url = URL.createObjectURL(content)
  try {
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
