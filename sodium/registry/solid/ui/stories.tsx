import { For, Show } from "solid-js"
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselViewport,
  type CarouselOptions,
} from "@ui-sdk/solid/carousel"
import "./stories.css"

export type Story = {
  id: string
  src: string
  alt: string
  title: string
  label?: string
}

export type StoriesProps = Pick<
  CarouselOptions,
  "page" | "defaultPage" | "onPageChange" | "playing" | "defaultPlaying" | "onPlayingChange" | "interval"
> & {
  label?: string
  items: readonly Story[]
}

export function Stories(props: StoriesProps) {
  return (
    <Show when={props.items.length}>
      <div data-slot="stories">
        <Carousel
          aria-label={props.label ?? "Stories"}
          slidesPerPage={1}
          loop={props.items.length >= 3}
          page={props.page}
          defaultPage={props.defaultPage}
          onPageChange={props.onPageChange}
          playing={props.items.length > 1 ? props.playing : false}
          defaultPlaying={props.defaultPlaying ?? true}
          onPlayingChange={props.onPlayingChange}
          interval={props.interval}
        >
          <Show when={props.items.length > 1}>
            <div data-sd-story-controls="">
              <CarouselPlayToggle>
                {(state) => (
                  <>
                    <span data-sd-story-action="">{state.playing ? "Pause stories" : "Play stories"}</span>
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d={state.playing ? "M4 2.5h2.5v11H4zM9.5 2.5H12v11H9.5z" : "M4 2l9.5 6L4 14Z"} />
                    </svg>
                  </>
                )}
              </CarouselPlayToggle>
              <CarouselIndicatorGroup aria-label="Choose story">
                <For each={props.items}>
                  {(item, index) => (
                    <CarouselIndicator page={index() + 1} aria-label={index() + 1 + ". " + item.title}>
                      <span />
                    </CarouselIndicator>
                  )}
                </For>
              </CarouselIndicatorGroup>
            </div>
          </Show>
          <CarouselViewport>
            <CarouselContent style={{ width: props.items.length * 100 + "%" }}>
              <For each={props.items}>
                {(item) => (
                  <CarouselItem>
                    <div data-sd-story-frame="">
                      <img src={item.src} alt={item.alt} draggable="false" />
                    </div>
                    <div data-sd-story-caption="">
                      <Show when={item.label}>
                        <span>{item.label}</span>
                      </Show>
                      <strong>{item.title}</strong>
                    </div>
                  </CarouselItem>
                )}
              </For>
            </CarouselContent>
            <Show when={props.items.length > 1}>
              <div data-sd-story-steps="">
                <CarouselPrevious aria-label="Previous story" />
                <CarouselNext aria-label="Next story" />
              </div>
            </Show>
          </CarouselViewport>
        </Carousel>
      </div>
    </Show>
  )
}
