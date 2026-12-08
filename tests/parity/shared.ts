/**
 * Which examples to render: all, or `?only=<name>`. Examples are named after
 * their file (`button`), variants after their folder and file (`button/sizes`).
 */
export function pick<T>(examples: Record<string, T>, variants: Record<string, T> = {}) {
  const only = new URLSearchParams(location.search).get("only")
  const name = (path: string, segments: number) =>
    path
      .replace(/\.tsx$/, "")
      .split("/")
      .slice(-segments)
      .join("/")
  return [
    ...Object.entries(examples).map(([path, mod]) => ({ name: name(path, 1), mod })),
    ...Object.entries(variants).map(([path, mod]) => ({ name: name(path, 2), mod })),
  ]
    .filter((e) => !only || e.name === only)
    .sort((a, b) => a.name.localeCompare(b.name))
}
