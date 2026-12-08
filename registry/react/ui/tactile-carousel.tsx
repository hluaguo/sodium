"use client"
import { useState, type ReactNode, type CSSProperties } from "react"
import {
  Carousel,
  CarouselViewport,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselIndicatorGroup,
  CarouselIndicator,
} from "@ui-sdk/react/carousel"
import { buttonAttrs } from "./button"
import { Toggle } from "./toggle"
import { formatSlideCounter } from "@/lib/sodium-tactile-carousel"
import "./tactile-carousel.css"

export type TactileCarouselItem = {
  id: string
  title: string
  description: string
  artwork: () => ReactNode
}

export type TactileCarouselProps = { label?: string; items: readonly TactileCarouselItem[] }
export function TactileCarousel(props: TactileCarouselProps) {
  const [page, setPage] = useState(1)
  const [loop, setLoop] = useState(true)
  return (
    <section data-slot="tactile-carousel">
      <header data-tactile-header="">
        <strong>{props.label ?? "Form sequence"}</strong>
        <span data-tactile-counter="" aria-live="polite">
          {formatSlideCounter(page - 1, props.items.length)}
        </span>
      </header>
      <Carousel
        aria-label={props.label ?? "Form sequence"}
        align="center"
        slidesPerPage={1}
        page={page}
        onPageChange={setPage}
        loop={loop}
      >
        <CarouselViewport>
          <CarouselContent>
            {props.items.map((item) => (
              <CarouselItem key={item.id} aria-label={item.title}>
                <div data-tactile-plate="">
                  <div data-tactile-art="" aria-hidden="true">
                    {item.artwork()}
                  </div>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </CarouselViewport>
        <CarouselIndicatorGroup aria-label="Choose slide" style={{ "--tactile-page": page - 1 } as CSSProperties}>
          <span data-tactile-marker="" aria-hidden="true" />
          {props.items.map((item, i) => (
            <CarouselIndicator key={item.id} page={i + 1} aria-label={"Show " + item.title} />
          ))}
        </CarouselIndicatorGroup>
        <div data-tactile-controls="">
          <div data-tactile-nav="" role="group" aria-label="Slide navigation">
            <CarouselPrevious {...buttonAttrs("outline", "sm")}>Previous slide</CarouselPrevious>
            <CarouselNext {...buttonAttrs("outline", "sm")}>Next slide</CarouselNext>
          </div>
          <Toggle size="sm" variant="outline" pressed={loop} onPressedChange={setLoop}>
            Loop slides
          </Toggle>
        </div>
      </Carousel>
    </section>
  )
}
