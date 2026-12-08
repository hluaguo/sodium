import { For, Repeat } from "solid-js"
import type { JSX } from "@solidjs/web"
import { createParts } from "@ui-sdk/solid/primitive"
import { Slider, SliderControl, SliderTrack, SliderThumb } from "@ui-sdk/solid/slider"
import { buttonAttrs } from "./button"
import {
  clampTime,
  formatDuration,
  formatQueuePosition,
  totalQueueDuration,
  resolveWaveformPeaks,
  createMediaQueueController,
  mediaQueuePrimitive,
  type MediaQueueOptions,
  type MediaQueueController,
  type MediaTrackBase,
  type MediaQueueActiveReason,
  type MediaQueuePlayReason,
  type MediaQueueTimeReason,
  type MediaQueueOrderReason,
  type MediaQueueLoopReason,
} from "@/lib/sodium-media-queue"
import "./media-queue.css"

export type {
  MediaQueueController,
  MediaTrackBase,
  MediaQueueActiveReason,
  MediaQueuePlayReason,
  MediaQueueTimeReason,
  MediaQueueOrderReason,
  MediaQueueLoopReason,
}
export { createMediaQueueController }
export type MediaTrack = MediaTrackBase & { artwork?: () => JSX.Element }
export type MediaQueueProps = Omit<MediaQueueOptions, "tracks"> & {
  /** Media records in their original queue order. Supply actual playback through callbacks. */
  tracks: readonly MediaTrack[]
  label?: string
  /** Optional waveform bar count, normalized to eight to ninety-six. */
  waveformBars?: number
}

const { Root, Play, Previous, Next, Loop, Restart, Track, Select, MoveUp, MoveDown, Remove, Restore } = createParts(
  mediaQueuePrimitive,
  {
    root: "section",
    play: "button",
    previous: "button",
    next: "button",
    loop: "button",
    restart: "button",
    track: "li",
    select: "button",
    moveUp: "button",
    moveDown: "button",
    remove: "button",
    restore: "button",
  },
)

function Icon(props: { kind: "previous" | "next" | "loop" | "restart" | "up" | "down" | "remove" }) {
  const paths = {
    previous: "M4 3v10M12 3.5 5.5 8 12 12.5Z",
    next: "M12 3v10M4 3.5 10.5 8 4 12.5Z",
    loop: "M3 8V6a2 2 0 0 1 2-2h7m-2-2 2 2-2 2M13 8v2a2 2 0 0 1-2 2H4m2-2-2 2 2 2",
    restart: "M3 6.5a5 5 0 1 1 .6 4.2M3 3v3.5h3.5",
    up: "M8 12.5v-9M4.5 7 8 3.5 11.5 7",
    down: "M8 3.5v9M4.5 9 8 12.5 11.5 9",
    remove: "m4 4 8 8m0-8-8 8",
  }
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[props.kind]} />
    </svg>
  )
}

function PlayGlyph() {
  return (
    <span data-sd-mq-play-glyph="" aria-hidden="true">
      <svg data-sd-mq-glyph="play" viewBox="0 0 20 20" fill="currentColor">
        <path d="m7 4 8 6-8 6Z" />
      </svg>
      <svg data-sd-mq-glyph="pause" viewBox="0 0 20 20" fill="currentColor">
        <rect x="6" y="4.5" width="2.5" height="11" rx=".5" />
        <rect x="11.5" y="4.5" width="2.5" height="11" rx=".5" />
      </svg>
    </span>
  )
}

function Artwork(props: { track?: MediaTrack }) {
  const seed = () => Array.from(props.track?.id ?? "").reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return (
    <>
      {props.track?.artwork ? (
        props.track.artwork()
      ) : (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <path d="M0 0H100V100H0Z" fill="var(--sd-muted)" />
          {seed() % 5 === 1 ? (
            <g transform={`rotate(${(seed() % 3) * 10 - 10} 50 50)`}>
              <path d="M15 82V42a35 35 0 0 1 70 0v40Z" fill="currentColor" fill-opacity=".2" />
              <path
                d="M26 82V42a24 24 0 0 1 48 0v40M38 82V42a12 12 0 0 1 24 0v40"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path d="M15 82h70M26 58h48M38 68h24" stroke="currentColor" stroke-width="1.5" stroke-opacity=".55" />
            </g>
          ) : seed() % 5 === 2 ? (
            <g transform={`rotate(${(seed() % 3) * 10 - 10} 50 50)`}>
              <path d="M17 17h66v66H17Z" stroke="currentColor" stroke-width="1.5" />
              <path d="M17 17h33v33H17ZM50 50h33v33H50Z" fill="currentColor" fill-opacity=".72" />
              <path d="M17 50 50 17M50 83 83 50M25 50 50 25M58 83l25-25" stroke="var(--sd-muted)" stroke-width="1.5" />
              <circle cx="66.5" cy="33.5" r="11" stroke="currentColor" stroke-width="1.5" stroke-opacity=".7" />
              <circle cx="33.5" cy="66.5" r="11" stroke="currentColor" stroke-width="1.5" stroke-opacity=".7" />
            </g>
          ) : (
            <g transform={`rotate(${(seed() % 5) * 12 - 24} 50 50)`}>
              <circle cx="50" cy="50" r="34" stroke="currentColor" stroke-width="1.5" stroke-opacity=".32" />
              <circle cx="50" cy="50" r="27" stroke="currentColor" stroke-width="1.5" stroke-opacity=".28" />
              <circle cx="50" cy="50" r="20" stroke="currentColor" stroke-width="1.5" stroke-opacity=".55" />
              <path d="M50 16a34 34 0 0 1 34 34H50Z" fill="currentColor" fill-opacity=".86" />
              <path d="M50 84a34 34 0 0 1-34-34h34Z" fill="currentColor" fill-opacity=".32" />
              <circle cx="50" cy="50" r="5" fill="var(--sd-surface)" stroke="currentColor" stroke-width="1.5" />
            </g>
          )}
        </svg>
      )}
    </>
  )
}

/** Playback transport and editable queue. Media playback remains the host application's responsibility. */
export function MediaQueue(props: MediaQueueProps) {
  const localController = createMediaQueueController()
  const controller = () => props.controller ?? localController
  return (
    <Root
      data-sodium-block=""
      role="group"
      aria-label={props.label ?? "Media queue"}
      tracks={props.tracks}
      activeTrackId={props.activeTrackId}
      defaultActiveTrackId={props.defaultActiveTrackId}
      onActiveTrackChange={props.onActiveTrackChange}
      playing={props.playing}
      defaultPlaying={props.defaultPlaying}
      onPlayingChange={props.onPlayingChange}
      currentTime={props.currentTime}
      defaultCurrentTime={props.defaultCurrentTime}
      onCurrentTimeChange={props.onCurrentTimeChange}
      order={props.order}
      defaultOrder={props.defaultOrder}
      onOrderChange={props.onOrderChange}
      loop={props.loop}
      defaultLoop={props.defaultLoop}
      onLoopChange={props.onLoopChange}
      editable={props.editable}
      controller={controller()}
    >
      {(state) => {
        const track = (id: string | null) => props.tracks.find((item) => item.id === id)
        const now = () => track(state.activeTrackId)
        const duration = () => Math.max(0, Math.round(now()?.duration ?? 0))
        const elapsed = () => clampTime(state.currentTime, duration())
        const ratio = () => (duration() ? elapsed() / duration() : 0)
        const peaks = () => resolveWaveformPeaks(now(), props.waveformBars ?? 40)
        const queueDuration = () =>
          totalQueueDuration(state.order.flatMap((value) => (track(value) ? [track(value)!] : [])))
        const currentBar = () => Math.min(peaks().length - 1, Math.floor(ratio() * peaks().length))
        return (
          <>
            <div data-sd-mq-deck="">
              <header data-sd-mq-head="">
                <span data-sd-mq-label="">Now playing</span>
                <span data-sd-mq-counter="">
                  {formatQueuePosition(
                    state.activeTrackId ? state.order.indexOf(state.activeTrackId) : -1,
                    state.order.length,
                  )}
                </span>
              </header>
              <div data-sd-mq-now="">
                <div data-sd-mq-art="" aria-hidden="true">
                  <div data-sd-mq-art-visual="">
                    <Artwork track={now()} />
                  </div>
                  <span data-sd-mq-art-dot="" />
                </div>
                <div data-sd-mq-meta="" aria-live="polite">
                  <h3 data-slot="media-queue-title" data-sd-mq-title="">
                    {now()?.title ?? "Nothing queued"}
                  </h3>
                  <span data-sd-mq-artist="">{now()?.artist ?? "Select a track to start"}</span>
                  {now()?.album || now()?.detail ? (
                    <span data-sd-mq-detail="">{[now()?.album, now()?.detail].filter(Boolean).join(" · ")}</span>
                  ) : null}
                </div>
              </div>
              <div data-sd-mq-scrubber="">
                <Slider
                  data-agent-hidden=""
                  value={elapsed()}
                  min={0}
                  max={Math.max(1, duration())}
                  step={1}
                  disabled={!duration()}
                  format={formatDuration}
                  onValueChange={(value, details) => {
                    controller().seek(Array.isArray(value) ? value[0] : value, details.event)
                  }}
                >
                  <SliderControl>
                    <SliderTrack>
                      <div data-sd-mq-waveform="" aria-hidden="true">
                        <Repeat count={peaks().length}>
                          {(index) => (
                            <span
                              data-sd-mq-bar=""
                              data-played={index < currentBar() ? "" : undefined}
                              data-current={index === currentBar() ? "" : undefined}
                            >
                              <span data-sd-mq-bar-fill="" style={{ "--_amp": peaks()[index] } as JSX.CSSProperties} />
                            </span>
                          )}
                        </Repeat>
                      </div>
                      <span data-sd-mq-rail="" aria-hidden="true">
                        <span style={{ "--_progress": ratio() } as JSX.CSSProperties} />
                      </span>
                      <SliderThumb aria-label="Playback position" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
                <div data-sd-mq-times="" aria-hidden="true">
                  <span data-sd-mq-elapsed="">{formatDuration(elapsed())}</span>
                  <span data-sd-mq-duration="">{formatDuration(duration())}</span>
                </div>
              </div>
              <div data-sd-mq-transport="">
                <Restart {...buttonAttrs("ghost", "icon")} aria-label="Restart current track">
                  <Icon kind="restart" />
                </Restart>
                <div data-sd-mq-transport-main="">
                  <Previous {...buttonAttrs("ghost", "icon")} aria-label="Previous track">
                    <Icon kind="previous" />
                  </Previous>
                  <Play {...buttonAttrs("primary", "icon")} aria-label="Play or pause">
                    <PlayGlyph />
                  </Play>
                  <Next {...buttonAttrs("ghost", "icon")} aria-label="Next track">
                    <Icon kind="next" />
                  </Next>
                </div>
                <Loop {...buttonAttrs("ghost", "icon")} aria-label="Loop queue">
                  <Icon kind="loop" />
                </Loop>
              </div>
            </div>
            <div data-sd-mq-queue="">
              <div data-sd-mq-queue-head="">
                <div data-sd-mq-queue-summary="">
                  <strong data-sd-mq-queue-heading="">Queue</strong>
                  <span data-sd-mq-queue-stats="">
                    {state.order.length} tracks · {formatDuration(queueDuration())}
                  </span>
                </div>
                <Restore aria-label="Restore removed tracks">Restore {state.removed}</Restore>
              </div>
              <ol data-sd-mq-list="" aria-label="Track queue">
                <For each={state.order}>
                  {(id, index) => (
                    <Track value={id}>
                      <Select value={id} aria-label={`Select ${track(id)?.title ?? id}`}>
                        <span data-sd-mq-index="" aria-hidden="true">
                          {state.activeTrackId === id ? (
                            <span data-sd-mq-eq="">
                              <span />
                              <span />
                              <span />
                            </span>
                          ) : (
                            formatQueuePosition(index(), state.order.length).split(" / ")[0]
                          )}
                        </span>
                        <span data-sd-mq-thumb="" aria-hidden="true">
                          <Artwork track={track(id)} />
                        </span>
                        <span data-sd-mq-track-copy="">
                          <span data-sd-mq-track-title="">{track(id)?.title ?? id}</span>
                          <span data-sd-mq-track-artist="">{track(id)?.artist ?? ""}</span>
                        </span>
                        <span data-sd-mq-track-duration="">{formatDuration(track(id)?.duration ?? 0)}</span>
                      </Select>
                      {state.editable ? (
                        <div data-sd-mq-row-actions="">
                          <MoveUp value={id} aria-label={`Move ${track(id)?.title ?? id} earlier`}>
                            <Icon kind="up" />
                          </MoveUp>
                          <MoveDown value={id} aria-label={`Move ${track(id)?.title ?? id} later`}>
                            <Icon kind="down" />
                          </MoveDown>
                          <Remove value={id} aria-label={`Remove ${track(id)?.title ?? id}`}>
                            <Icon kind="remove" />
                          </Remove>
                        </div>
                      ) : null}
                    </Track>
                  )}
                </For>
              </ol>
              {!state.order.length ? <p data-sd-mq-empty="">Queue is empty.</p> : null}
            </div>
          </>
        )
      }}
    </Root>
  )
}
