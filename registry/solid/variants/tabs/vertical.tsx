import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

function Example() {
  return (
    <Tabs defaultValue="general" orientation="vertical" style={{ width: "min(100%, 28rem)", gap: "1.5rem" }}>
      <TabsList aria-label="Settings">
        <TabsTab value="general">General</TabsTab>
        <TabsTab value="members">Members</TabsTab>
        <TabsTab value="billing">Billing</TabsTab>
      </TabsList>
      <TabsPanel value="general">Workspace name, URL and default region.</TabsPanel>
      <TabsPanel value="members">12 members, 3 pending invites.</TabsPanel>
      <TabsPanel value="billing">Pro plan, renews on the 1st.</TabsPanel>
    </Tabs>
  )
}

export { Example }
