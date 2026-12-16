"use client"
import { useEffect, useRef } from "react"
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
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => (video.current ? playWhenVisible(video.current) : undefined), [props.media.src])
  return (
    <video
      ref={video}
      data-slot="media-link-video"
      src={props.media.src}
      poster={props.media.poster}
      aria-label={props.media.alt}
      muted
      loop
      playsInline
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
          {props.media.kind === "video" ? (
            <Clip media={props.media} />
          ) : (
            <img src={props.media.src} alt={props.media.alt} loading="lazy" />
          )}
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
