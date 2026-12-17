export function readOption<T extends string>(
  params: URLSearchParams,
  name: string,
  options: readonly T[],
  fallback: T,
): T {
  return options.find((option) => option.toLowerCase() === params.get(name)) ?? fallback
}

export function readPosition(params: URLSearchParams, name: string, max: number, fallback: number) {
  const input = params.get(name)
  if (!input || !/^\d+(\.\d+)?$/.test(input)) return fallback
  const value = Number(input)
  return value <= max ? value : fallback
}
