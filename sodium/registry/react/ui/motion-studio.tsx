"use client"
import { memo, useMemo, useState, type CSSProperties } from "react"
import { bezierCss } from "@/lib/sodium-cubic-bezier"
import { downloadText } from "@/lib/sodium-download-text"
import { frameTime } from "@/lib/sodium-motion-comparison"
import {
  inspectSpecimen,
  motionDesign,
  motionLanes,
  motionLink,
  motionPresets,
  motionProfile,
  motionSource,
  motionTokens,
  progressGap,
  studioMetrics,
  studioRings,
  studioTraces,
  type CodeFormat,
  type MotionDesign,
  type MotionStudioProps,
} from "@/lib/sodium-motion-studio"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Dialog, DialogTitle, DialogTrigger, DialogContent, DialogFooter } from "./dialog"
import { MotionEditor } from "./motion-editor"
import { MotionComparison, type MotionScene, type MotionSpeed } from "./motion-comparison"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Toggle, ToggleGroup } from "./toggle"
import "./motion-studio.css"

export {
  readMotionHash,
  motionLink,
  motionSource,
  type MotionPreset,
  type MotionDesign,
  type MotionSession,
  type MotionStudioProps,
} from "@/lib/sodium-motion-studio"

const PhysicsStrip = memo(function PhysicsStrip(props: { profile: ReturnType<typeof motionProfile> }) {
  return (
    <dl data-sd-studio-metrics="">
      {studioMetrics.map((metric) => (
        <div key={metric.key}>
          <dt>{metric.label}</dt>
          <dd>
            <AnimatedNumber
              label={metric.label}
              value={props.profile[metric.key]}
              fractionDigits={metric.digits}
              suffix={metric.unit}
            />
          </dd>
        </div>
      ))}
    </dl>
  )
})

const Specimens = memo(function Specimens(props: { path: string; label: string }) {
  return (
    <>
      <Toggle
        data-sd-studio-specimen="card"
        aria-label="Flip card"
        onPointerMove={inspectSpecimen}
        onPointerLeave={inspectSpecimen}
        onPointerCancel={inspectSpecimen}
      >
        <span data-sd-studio-caption="">
          <span>Perspective</span>
          <span>
            Flip card
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              strokeWidth="1.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M2 8c1-4 15-4 16 0m-3-2 3 2 1-3M18 12c-1 4-15 4-16 0m3 2-3-2-1 3" />
            </svg>
          </span>
        </span>
        <span data-sd-studio-perspective="" aria-hidden="true">
          <span data-sd-studio-card="">
            <span data-sd-studio-face="front">
              <svg viewBox="0 0 320 192" fill="none" stroke="currentColor" strokeWidth="1.5">
                {studioRings.map((ring) => (
                  <ellipse key={ring} rx="30" ry="64" transform={ring} />
                ))}
                <path d="M16 20h8m-4-4v8m276-4h8m-4-4v8M16 172h8m-4-4v8m276-4h8m-4-4v8" />
              </svg>
            </span>
            <span data-sd-studio-face="back">
              <svg viewBox="-4 -16 108 132" preserveAspectRatio="none" fill="none" stroke="currentColor">
                <path d="M0 100L100 0" opacity=".24" vectorEffect="non-scaling-stroke" />
                <path d={props.path} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
              <span>{props.label}</span>
            </span>
          </span>
        </span>
      </Toggle>
      <Toggle data-sd-studio-specimen="surface" aria-label="Trigger cascade">
        <span data-sd-studio-caption="">
          <span>Surface</span>
          <span>
            Trigger cascade
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              strokeWidth="1.5"
              stroke="currentColor"
              strokeLinecap="round"
              fill="none"
            >
              <path d="M2 9v2m4-6v10m4-13v16m4-11v6m4-5v4" />
            </svg>
          </span>
        </span>
        <span data-sd-studio-surface="" aria-hidden="true">
          <span data-sd-studio-skin="">
            <i />
            <i />
            <i />
          </span>
          <span data-sd-studio-wave="">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>
      </Toggle>
    </>
  )
})

export function MotionStudio(props: MotionStudioProps = {}) {
  const [design, setDesign] = useState(() => motionDesign(props.defaultValue))
  const [editorKey, setEditorKey] = useState(1)
  const [format, setFormat] = useState<CodeFormat>("transition")
  const [scene, setScene] = useState<MotionScene>(() => props.defaultValue?.scene ?? "trace")
  const [speed, setSpeed] = useState<MotionSpeed>(() => props.defaultValue?.speed ?? "0.5")
  const [time, setTime] = useState(() => frameTime(props.defaultValue?.time))
  const presets = useMemo(() => motionPresets(props.presets), [props.presets])
  const lanes = useMemo(() => motionLanes(presets, design), [presets, design])
  const link = useMemo(
    () => motionLink(props.shareBase, { ...design, scene, speed, time }),
    [props.shareBase, design, scene, speed, time],
  )
  const value = useMemo(() => bezierCss(design.curve), [design])
  const css = useMemo(() => motionSource(design, format), [design, format])
  const Heading = `h${props.headingLevel ?? 1}` as const
  const profile = useMemo(() => motionProfile(design), [design])
  const tokens = useMemo(() => motionTokens(design), [design])
  const Subheading = (["h2", "h3", "h4"] as const)[(props.headingLevel ?? 1) - 1]

  const change = (patch: Partial<MotionDesign>) => {
    const next = motionDesign({ ...design, ...patch })
    setDesign(next)
    props.onValueChange?.(next)
  }

  return (
    <div data-slot="motion-studio">
      <div data-sd-studio-page="">
        <header data-slot="motion-studio-header">
          <div data-sd-studio-brand="">
            <Heading data-slot="motion-studio-title">{props.title ?? "Motion studio"}</Heading>
            <code data-sd-studio-curve="">{value}</code>
          </div>
          <PhysicsStrip profile={profile} />
          <div data-sd-studio-actions="">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                change(motionDesign(props.defaultValue))
                setEditorKey((key) => key + 1)
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 8a7 7 0 1 1 1 6M3 3v5h5" />
              </svg>
              Reset curves
            </Button>
            {link && <CopyButton size="sm" label="Copy motion link" text={link!} />}
            <Dialog>
              <DialogTrigger size="sm" variant="primary">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 6-4 4 4 4m8-8 4 4-4 4M12 3 8 17" />
                </svg>
                Export CSS
              </DialogTrigger>
              <DialogContent data-sd-studio-export="">
                <DialogTitle>Export motion</DialogTitle>
                <SegmentedControl<CodeFormat>
                  size="sm"
                  aria-label="CSS format"
                  value={format}
                  onValueChange={(next) => {
                    if (next) setFormat(next)
                  }}
                >
                  <SegmentedControlItem value="transition">Transition</SegmentedControlItem>
                  <SegmentedControlItem value="tokens">Sodium tokens</SegmentedControlItem>
                </SegmentedControl>
                <pre data-sd-studio-code="">
                  <code>{css}</code>
                </pre>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => downloadText("motion.css", css + "\n", "text/css;charset=utf-8")}
                  >
                    Download CSS
                  </Button>
                  <CopyButton variant="primary" text={css} label="Copy CSS" />
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </header>
        {presets.length > 0 && (
          <ToggleGroup
            data-sd-studio-presets=""
            variant="ghost"
            aria-label="Easing presets"
            deselectable={false}
            value={presets.some((p) => p.value === value) ? [value] : []}
            onValueChange={(next) => {
              const selected = presets.find((p) => p.value === next[0])
              if (selected) change({ curve: selected.curve })
            }}
          >
            {presets.map((preset) => (
              <Toggle key={preset.value} value={preset.value} aria-label={preset.label}>
                <span data-sd-studio-preset="">
                  <svg
                    viewBox="-6 -12 112 124"
                    preserveAspectRatio="none"
                    width="64"
                    height="56"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path
                      d="M0 100H100V0M0 100L100 0"
                      opacity=".24"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path d={preset.path} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span>
                    <strong>{preset.label}</strong>
                    <small>{preset.character}</small>
                  </span>
                </span>
              </Toggle>
            ))}
          </ToggleGroup>
        )}
        <div data-sd-studio-work="">
          <section data-sd-studio-lab="">
            <div data-sd-studio-heading="">
              <Subheading data-slot="motion-studio-heading">Curve editor</Subheading>
              <span>{lanes[0].label}</span>
            </div>
            <MotionEditor key={editorKey} value={design} time={time} onValueChange={change} />
            <div data-sd-studio-profile="">
              <div data-sd-studio-heading="">
                <Subheading data-slot="motion-studio-heading">Motion profile</Subheading>
                <span data-sd-studio-legend="">
                  <span>Active</span>
                  <span>Reference</span>
                </span>
              </div>
              {studioTraces.map((trace) => {
                const plot = profile[trace.key]
                const point = plot.at(time)
                return (
                  <div key={trace.key} data-sd-studio-trace="">
                    <span>
                      {trace.label}
                      <strong>
                        {point.value.toFixed(2)}
                        {trace.unit}
                      </strong>
                    </span>
                    <div data-sd-studio-plot="" dir="ltr">
                      <svg
                        viewBox={plot.viewBox}
                        preserveAspectRatio="none"
                        fill="none"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path data-sd-studio-grid="" d="M64 0V100 M128 0V100 M192 0V100" />
                        <line data-sd-studio-grid="" x1="0" x2="100%" y1={plot.zero} y2={plot.zero} />
                        <path data-sd-studio-pinned="" d={plot.reference} />
                        <path d={plot.current} />
                      </svg>
                      <span data-sd-studio-cursor="" aria-hidden="true" style={{ translate: time * 100 + "cqi" }}>
                        <span style={{ translate: "0 " + point.y + "%" }} />
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
          <section data-sd-studio-comparison="">
            <div data-sd-studio-heading="">
              <Subheading data-slot="motion-studio-heading">Timeline</Subheading>
              <span title="Active progress minus reference progress, in percentage points">
                Progress gap <strong>{progressGap(design, time)}</strong>
              </span>
            </div>
            <MotionComparison
              tracks={lanes}
              duration={design.duration}
              defaultTime={props.defaultValue?.time}
              defaultScene={props.defaultValue?.scene}
              defaultSpeed={props.defaultValue?.speed}
              onTimeChange={setTime}
              onSceneChange={setScene}
              onSpeedChange={setSpeed}
            />
            <div data-sd-studio-reference="">
              <Button
                variant="secondary"
                size="sm"
                disabled={value === bezierCss(design.reference)}
                onClick={() => change({ reference: design.curve })}
              >
                Set as reference
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={value === bezierCss(design.reference)}
                onClick={() => change({ curve: design.reference, reference: design.curve })}
              >
                Swap curves
              </Button>
            </div>
          </section>
          <section
            data-sd-studio-live=""
            style={{ "--studio-curve": value, "--studio-duration": design.duration + "ms" } as CSSProperties}
          >
            <div data-sd-studio-heading="">
              <Subheading data-slot="motion-studio-heading">Live preview</Subheading>
              <span>1× · {design.duration} ms</span>
            </div>
            <Specimens path={profile.path} label={lanes[0].label} />
            <div data-sd-studio-tokens="">
              <div data-sd-studio-heading="">
                <Subheading data-slot="motion-studio-heading">CSS tokens</Subheading>
                <CopyButton variant="ghost" size="sm" label="Copy tokens" text={tokens} />
              </div>
              <code>{tokens}</code>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
