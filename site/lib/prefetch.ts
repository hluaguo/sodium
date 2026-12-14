export function prefetchComponent(id: string) {
  void import("./examples").then(({ previewDemos }) => previewDemos[id]?.preload()).catch(() => {})
}
