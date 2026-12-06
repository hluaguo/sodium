/** Which examples to render: all, or `?only=<name>`. */
export function pick<T>(modules: Record<string, T>) {
  const only = new URLSearchParams(location.search).get("only")
  return Object.entries(modules)
    .map(([path, mod]) => ({ name: path.split("/").pop()!.replace(/\.tsx$/, ""), mod }))
    .filter((e) => !only || e.name === only)
    .sort((a, b) => a.name.localeCompare(b.name))
}
