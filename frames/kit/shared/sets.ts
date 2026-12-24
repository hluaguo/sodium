/** Collections in the gallery. A piece joins one by carrying its name as a tag. */
export const sets = ["old print", "posters", "old screens", "software", "screen moves", "charts", "photographs"]
export const setLabel = (name: string) => name[0].toUpperCase() + name.slice(1)
export const setSlug = (name: string) => name.replaceAll(" ", "-")
