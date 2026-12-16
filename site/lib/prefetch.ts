const prefetchedItems = new Set<string>()

export function prefetchComponent(id: string) {
  if (prefetchedItems.has(id)) return
  prefetchedItems.add(id)
  void Promise.all([
    import("./docs-cache").then(({ prefetchApi }) => prefetchApi(id)),
    import("./examples").then(({ previewDemos }) => previewDemos[id]?.preload()),
  ]).catch(() => {
    prefetchedItems.delete(id)
  })
}
