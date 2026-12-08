import { createSignal, omit, Show } from "solid-js"
import { Rating as Primitive, RatingItem } from "@ui-sdk/solid/rating"
import "./rating.css"

export type RatingProps = Omit<Parameters<typeof Primitive>[0], "children" | "step"> & {
  size?: "sm" | "md" | "lg"
  shape?: "star" | "dot"
  allowHalf?: boolean
  showScore?: boolean
}

const star = "M12 2.5 14.9 8.4 21.4 9.3 16.7 13.9 17.8 20.5 12 17.4 6.2 20.5 7.3 13.9 2.6 9.3 9.1 8.4Z"

function Glyph(props: { shape?: "star" | "dot"; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={props.filled ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <Show when={props.shape === "dot"} fallback={<path d={star} />}>
        <circle cx="12" cy="12" r="7" />
      </Show>
    </svg>
  )
}

export function Rating(props: RatingProps) {
  const rest = omit(props, "size", "shape", "allowHalf", "showScore", "onValueChange")
  const [score, setScore] = createSignal(() => props.defaultValue ?? null)
  const value = () => (props.value === undefined ? score() : props.value)
  return (
    <div data-sd-rating-layout="">
      <Primitive
        {...rest}
        data-size={props.size ?? "md"}
        step={props.allowHalf ? 0.5 : 1}
        onValueChange={(next, details) => {
          props.onValueChange?.(next, details)
          if (!details.canceled) setScore(next)
        }}
      >
        <RatingItem>
          <span data-sd-rating-glyph="" aria-hidden="true">
            <Glyph shape={props.shape} />
            <span data-sd-rating-fill="">
              <Glyph shape={props.shape} filled />
            </span>
          </span>
        </RatingItem>
      </Primitive>
      <Show when={props.showScore}>
        <span data-sd-rating-score="">
          {(value() ?? 0).toFixed(1)} / {props.max ?? 5}
        </span>
      </Show>
    </div>
  )
}
