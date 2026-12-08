import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

function Example() {
  return (
    <Tabs defaultValue="logs">
      <TabsList aria-label="Deployment">
        <TabsTab value="logs">Logs</TabsTab>
        <TabsTab value="metrics">Metrics</TabsTab>
        <TabsTab value="traces" disabled>
          Traces
        </TabsTab>
      </TabsList>
      <TabsPanel value="logs">Build finished in 42 seconds.</TabsPanel>
      <TabsPanel value="metrics">p95 latency is 180 ms.</TabsPanel>
      <TabsPanel value="traces">Tracing is not enabled for this project.</TabsPanel>
    </Tabs>
  )
}

export { Example }
