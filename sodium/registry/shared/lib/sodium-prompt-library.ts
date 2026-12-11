export type PromptTemplate = {
  id: string
  title: string
  category: string
  text: string
}

export type PromptDraft = Omit<PromptTemplate, "id">

export const allPrompts = "all"

export function promptCategory(category: string) {
  return category.trim() || "Uncategorized"
}

export function promptCategoryValue(category: string) {
  return "category:" + promptCategory(category)
}

export function promptCategories(prompts: readonly PromptTemplate[]) {
  const categories = [...new Set(prompts.map((prompt) => promptCategory(prompt.category)))]
  return [
    { value: allPrompts, label: "All categories" },
    ...categories.map((label) => ({ value: promptCategoryValue(label), label })),
  ]
}

export function filterPrompts(prompts: readonly PromptTemplate[], query: string, category: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return prompts.filter((prompt) => {
    const content = [prompt.title, promptCategory(prompt.category), prompt.text].join(" ").toLowerCase()
    return (
      (category === allPrompts || promptCategoryValue(prompt.category) === category) &&
      terms.every((term) => content.includes(term))
    )
  })
}

export function cleanPromptDraft(draft: PromptDraft): PromptDraft | undefined {
  const title = draft.title.trim()
  const text = draft.text.trim()
  const category = draft.category.trim()
  return title && category && text ? { title, category, text } : undefined
}

/** Keep category order stable as the library's records are filtered. */
export function groupPrompts(prompts: readonly PromptTemplate[]) {
  const groups = new Map<string, PromptTemplate[]>()
  for (const prompt of prompts) {
    const category = promptCategory(prompt.category)
    const records = groups.get(category)
    if (records) records.push(prompt)
    else groups.set(category, [prompt])
  }
  return [...groups].map(([category, prompts]) => ({ category, prompts }))
}
