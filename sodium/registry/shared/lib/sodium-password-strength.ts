/** A checklist score, not a prediction of password entropy. */
export const passwordRequirements = [
  { label: "At least 12 characters", test: (value: string) => value.length >= 12 },
  { label: "An uppercase letter", test: (value: string) => /\p{Lu}/u.test(value) },
  { label: "A number", test: (value: string) => /\p{N}/u.test(value) },
  { label: "A symbol", test: (value: string) => /[^\p{L}\p{N}\s]/u.test(value) },
]

export function passwordScore(value: string) {
  return passwordRequirements.filter((requirement) => requirement.test(value)).length
}
