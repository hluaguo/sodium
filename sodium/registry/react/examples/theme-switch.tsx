import { ThemeSwitch } from "@/components/ui/theme-switch"

export function Example(props: { system?: boolean; size?: "sm" | "md" | "lg" } = {}) {
  return <ThemeSwitch storageKey="sodium-theme" system={props.system} size={props.size} />
}
