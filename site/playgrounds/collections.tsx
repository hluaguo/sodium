import type { Values } from "../lib/playground-data"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"

export function TabsDemo(props: { v: Values }) {
  return (
    <Tabs defaultValue="overview" style={{ width: "min(100%, 24rem)" }}>
      <TabsList variant={props.v.variant} aria-label="Project">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="deployments">Deployments</TabsTab>
        <TabsTab value="settings">Settings</TabsTab>
      </TabsList>
      <TabsPanel value="overview">Traffic is up 12% this week.</TabsPanel>
      <TabsPanel value="deployments">3 deployments today, all healthy.</TabsPanel>
      <TabsPanel value="settings">Domains, environment variables and members.</TabsPanel>
    </Tabs>
  )
}

export function AccordionDemo(props: { v: Values }) {
  return (
    <Accordion aria-label="Project settings" multiple={props.v.multiple} style={{ width: "min(100%, 24rem)" }}>
      <AccordionItem value="billing">
        <AccordionTrigger>Billing</AccordionTrigger>
        <AccordionPanel>Invoices go out on the 1st. Change the card any time.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="members">
        <AccordionTrigger>Members</AccordionTrigger>
        <AccordionPanel>Invite teammates by email. Roles: viewer, editor, admin.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="danger">
        <AccordionTrigger>Danger zone</AccordionTrigger>
        <AccordionPanel>Transfer or delete the project.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}

export function CollapsibleDemo(props: { v: Values }) {
  return (
    <Collapsible style={{ width: "min(100%, 20rem)" }}>
      <CollapsibleTrigger>{props.v.label}</CollapsibleTrigger>
      <CollapsiblePanel>
        <label style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
          <Switch />
          Skip build cache
        </label>
      </CollapsiblePanel>
    </Collapsible>
  )
}

export function AvatarDemo(props: { v: Values }) {
  return (
    <Avatar size={props.v.size} shape={props.v.shape}>
      <AvatarImage
        src={props.v.broken ? "data:image/png," : "https://avatars.githubusercontent.com/u/79226042?v=4"}
        alt="Solid"
      />
      <AvatarFallback>SO</AvatarFallback>
    </Avatar>
  )
}

export function ProgressDemo(props: { v: Values }) {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <Progress
        label="Uploading assets"
        value={props.v.value === "indeterminate" ? null : Number(props.v.value)}
        showValue={props.v.showValue}
      />
    </div>
  )
}

export function SeparatorDemo(props: { v: Values }) {
  return (
    <div
      style={{
        display: "flex",
        "flex-direction": props.v.orientation === "vertical" ? "row" : "column",
        gap: "0.75rem",
        "align-items": props.v.orientation === "vertical" ? "center" : "stretch",
        width: "min(100%, 16rem)",
        "font-size": "0.875rem",
      }}
    >
      <span>Overview</span>
      <Separator orientation={props.v.orientation} />
      <span>Settings</span>
    </div>
  )
}
