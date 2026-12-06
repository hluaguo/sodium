import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

function Example() {
  return (
    <Tabs defaultValue="overview">
      <TabsList aria-label="Project">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="deployments">Deployments</TabsTab>
        <TabsTab value="settings">Settings</TabsTab>
      </TabsList>
      <TabsPanel value="overview">Traffic is up 12% this week.</TabsPanel>
      <TabsPanel value="deployments">3 deployments today, all healthy.</TabsPanel>
      <TabsPanel value="settings">Manage domains and environment variables.</TabsPanel>
    </Tabs>
  )
}

export { Example }
