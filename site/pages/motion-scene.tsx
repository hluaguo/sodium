import { createEffect, Show } from "solid-js"
import { CopyButton } from "@/components/ui/copy-button"
import { HoldToConfirm } from "@/components/ui/hold-to-confirm"
import { SplitFlap } from "@/components/ui/split-flap"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs"
import { attachInterfaceSounds } from "@/lib/sodium-interface-sounds"
import flapTile from "@registry/shared/styles/sodium-flap-tile.css?inline"
import flick from "@registry/shared/styles/sodium-flick.css?inline"
import glide from "@registry/shared/styles/sodium-glide.css?inline"
import grow from "@registry/shared/styles/sodium-grow.css?inline"
import confirm from "@registry/shared/styles/sodium-confirm.css?inline"
import refuse from "@registry/shared/styles/sodium-refuse.css?inline"
import leave from "@registry/shared/styles/sodium-leave.css?inline"
import hold from "@registry/shared/styles/sodium-hold.css?inline"
import clothes from "./motion-scene.css?inline"
import { scenes } from "./motion-scenes"
import "./motion-stage.css"

const styles = [flapTile, flick, glide, grow, confirm, refuse, leave, hold, clothes].join("\n")

function ComponentScene(props: { trigger?: () => HTMLElement }) {
  let host!: HTMLDivElement
  createEffect(
    () => props.trigger?.(),
    (trigger) => {
      const detach = attachInterfaceSounds(host)
      const flick = () => host.querySelector<HTMLElement>("[role=switch]")!.click()
      trigger?.addEventListener("pointerenter", flick)
      return () => {
        trigger?.removeEventListener("pointerenter", flick)
        detach()
      }
    },
  )
  return (
    <div class="motion-components" ref={host}>
      <SplitFlap autoplay={0} columns={10} rows={1} label="Status" messages={["READY", "BUILDING", "SHIPPED"]} />
      <div>
        <Tabs defaultValue="day">
          <TabsList aria-label="Range">
            <TabsTab value="day">Day</TabsTab>
            <TabsTab value="week">Week</TabsTab>
            <TabsTab value="month">Month</TabsTab>
          </TabsList>
        </Tabs>
        <Switch aria-label="Notifications" />
        <CopyButton text="https://sodium-ui.dev" label="Copy link" />
        <HoldToConfirm label="Hold to archive" confirmedLabel="Archived" variant="neutral" />
      </div>
    </div>
  )
}

function RecipeScene(props: { name: string; trigger?: () => HTMLElement }) {
  let host!: HTMLDivElement
  createEffect(
    () => props.name,
    (name) => {
      const root = host.shadowRoot ?? host.attachShadow({ mode: "open" })
      const style = document.createElement("style")
      style.textContent = styles
      const scene = document.createElement("div")
      scene.className = "scene"
      scene.innerHTML = scenes[name]!.html
      root.replaceChildren(style, scene)
      const { stop, play, rest } = scenes[name]!.mount(scene)
      const events = new AbortController()
      const { signal } = events
      const trigger = props.trigger?.()
      for (const type of ["pointerenter", "focus"]) trigger?.addEventListener(type, play, { signal })
      if (rest) for (const type of ["pointerleave", "blur"]) trigger?.addEventListener(type, rest, { signal })
      if (trigger?.matches(":hover, :focus-visible")) play()
      return () => {
        events.abort()
        stop()
      }
    },
  )
  return <div class="motion-scene" ref={host} />
}

export default function MotionScene(props: { name: string; trigger?: () => HTMLElement }) {
  return (
    <Show when={props.name !== "interface-sounds"} fallback={<ComponentScene trigger={props.trigger} />}>
      <RecipeScene name={props.name} trigger={props.trigger} />
    </Show>
  )
}
