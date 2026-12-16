import { createEffect, Show } from "solid-js"
import {
  playWhenVisible,
  resetMediaTilt,
  tiltMedia,
  type MediaLinkProps,
  type MediaLinkSource,
} from "@/lib/sodium-media-link"
import "./media-link.css"

export type { MediaLinkProps, MediaLinkSource }

function Clip(props: { media: Extract<MediaLinkSource, { kind: "video" }> }) {
  let video!: HTMLVideoElement
  createEffect(
    () => props.media.src,
    () => playWhenVisible(video),
  )
  return (
    <video
      ref={video}
      data-slot="media-link-video"
      src={props.media.src}
      poster={props.media.poster}
      aria-label={props.media.alt}
      muted
      loop
      playsinline
      preload="metadata"
    />
  )
}

export function MediaLink(props: MediaLinkProps) {
  return (
    <a
      data-slot="media-link"
      href={props.href}
      onPointerMove={tiltMedia}
      onPointerLeave={resetMediaTilt}
      onPointerCancel={resetMediaTilt}
    >
      <span data-slot="media-link-artwork">
        <span data-sd-media-plane="">
          <Show
            when={props.media.kind === "video" && props.media}
            fallback={<img src={props.media.src} alt={props.media.alt} loading="lazy" />}
          >
            {(source) => <Clip media={source()} />}
          </Show>
        </span>
      </span>
      <span data-slot="media-link-caption">
        <span data-sd-media-title="">{props.title}</span>
        {props.meta ? (
          <span data-sd-media-meta="">
            <span aria-hidden="true">/</span> {props.meta}
          </span>
        ) : null}
      </span>
    </a>
  )
}
