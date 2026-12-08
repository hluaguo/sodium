import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

function Example() {
  return (
    <Tabs defaultValue="activity" style={{ width: "min(100%, 24rem)" }}>
      <TabsList variant="underline" aria-label="Profile">
        <TabsTab value="activity">Activity</TabsTab>
        <TabsTab value="projects">Projects</TabsTab>
        <TabsTab value="followers">Followers</TabsTab>
      </TabsList>
      <TabsPanel value="activity">Opened 4 pull requests this week.</TabsPanel>
      <TabsPanel value="projects">Maintains 6 public projects.</TabsPanel>
      <TabsPanel value="followers">Followed by 1,284 people.</TabsPanel>
    </Tabs>
  )
}

export { Example }
