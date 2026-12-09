import { ImageCompare } from "@/components/ui/image-compare"

function Card(props: { dark?: boolean }) {
  return (
    <svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="360" height="220" fill={props.dark ? "#181818" : "#eeeeee"} />
      <rect x="96" y="44" width="168" height="132" rx="12" fill={props.dark ? "#292929" : "#ffffff"} />
      <circle cx="120" cy="68" r="8" fill={props.dark ? "#eeeeee" : "#181818"} />
      <rect x="136" y="64" width="64" height="8" rx="4" fill={props.dark ? "#eeeeee" : "#181818"} />
      <rect x="112" y="92" width="136" height="32" rx="8" fill={props.dark ? "#414141" : "#e4e4e4"} />
      <rect x="112" y="140" width="80" height="4" rx="2" fill={props.dark ? "#aaaaaa" : "#6a6a6a"} />
      <rect x="112" y="152" width="56" height="4" rx="2" fill={props.dark ? "#aaaaaa" : "#6a6a6a"} />
    </svg>
  )
}

export function Example() {
  return (
    <ImageCompare
      title="Theme review"
      orientation="vertical"
      before={() => <Card />}
      after={() => <Card dark />}
      beforeLabel="Light"
      afterLabel="Dark"
      label="Theme comparison position"
      presets={false}
    />
  )
}
