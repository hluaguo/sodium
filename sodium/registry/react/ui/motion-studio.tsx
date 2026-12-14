"use client"
import { useMemo, useState } from "react"
import { bezierCss } from "@/lib/sodium-cubic-bezier"
import { downloadText } from "@/lib/sodium-download-text"
import { frameTime } from "@/lib/sodium-motion-comparison"
import {
  importEasing,
  motionDesign,
  motionLanes,
  motionLink,
  motionPresets,
  motionSource,
  type CodeFormat,
  type MotionDesign,
  type MotionStudioProps,
} from "@/lib/sodium-motion-studio"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Dialog, DialogTitle, DialogTrigger, DialogContent, DialogFooter } from "./dialog"
import { EasingEditor } from "./easing-editor"
import { Input } from "./input"
import { MotionComparison, type MotionScene, type MotionSpeed } from "./motion-comparison"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Slider } from "./slider"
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

export function MotionStudio(props: MotionStudioProps = {}) {
  const [design, setDesign] = useState(() => motionDesign(props.defaultValue))
  const [draft, setDraft] = useState<string | null>(null)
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
  const parsed = useMemo(() => (draft === null ? undefined : importEasing(draft)), [draft])
  const Heading = `h${props.headingLevel ?? 1}` as const
  const change = (patch: Partial<MotionDesign>) => {
    const next = motionDesign({ ...design, ...patch })
    setDesign(next)
    if (patch.curve) setDraft(null)
    props.onValueChange?.(next)
  }
  const applyInput = () => {
    if (parsed) change({ curve: parsed })
  }

  return (
    <div data-slot="motion-studio">
      <div data-sd-studio-page="">
        <header data-slot="motion-studio-header">
          <Heading data-slot="motion-studio-title">{props.title ?? "Motion studio"}</Heading>
          <div data-sd-studio-actions="">
            <Button size="sm" variant="ghost" onClick={() => change(motionDesign(props.defaultValue))}>
              Reset curves
            </Button>
            {link && <CopyButton size="sm" label="Copy motion link" text={link!} />}
            <Dialog>
              <DialogTrigger size="sm" variant="primary">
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
                <svg
                  viewBox="-4 -26 108 152"
                  preserveAspectRatio="none"
                  width="44"
                  height="36"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                >
                  <path d="M0 100L100 0" opacity=".24" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  <path d={preset.path} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                {preset.label}
              </Toggle>
            ))}
          </ToggleGroup>
        )}
        <div data-sd-studio-work="">
          <div data-slot="motion-studio-editor">
            <div data-sd-studio-duration="">
              <span>Duration</span>
              <span>{design.duration} ms</span>
              <Slider
                aria-label="Motion duration"
                thumbLabels={["Motion duration"]}
                value={design.duration}
                step={10}
                largeStep={100}
                min={50}
                max={2000}
                format={(ms) => ms + " ms"}
                onValueChange={(value) => change({ duration: Number(value) })}
              />
            </div>
            <EasingEditor
              label="Curve"
              value={design.curve}
              showValue={false}
              time={time}
              onValueChange={(curve) => change({ curve })}
            />
            <div data-sd-studio-input="">
              <Input
                aria-label="CSS easing function"
                value={draft ?? value}
                onValueChange={setDraft}
                aria-invalid={draft !== null && !parsed ? "true" : undefined}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return
                  if (event.key === "Enter") {
                    event.preventDefault()
                    applyInput()
                  }
                  if (event.key === "Escape") {
                    event.preventDefault()
                    setDraft(null)
                  }
                }}
              />
              {draft !== null ? (
                <Button size="sm" onClick={applyInput} disabled={!parsed}>
                  Apply
                </Button>
              ) : (
                <CopyButton label="Copy easing" text={value} size="icon" />
              )}
            </div>
            {draft !== null && !parsed && (
              <div data-sd-studio-warning="" role="alert">
                Use a CSS easing keyword or cubic-bezier with X from 0 to 1 and Y from −0.5 to 1.5.
              </div>
            )}
          </div>
          <div data-sd-studio-right="">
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
          </div>
        </div>
      </div>
    </div>
  )
}
