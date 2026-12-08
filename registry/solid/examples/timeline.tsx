import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@/components/ui/timeline"

function Example(props: { orientation?: "vertical" | "horizontal" } = {}) {
  return (
    <div style={{ width: "min(100%, 25rem)" }}>
      <Timeline aria-label="Release progress" orientation={props.orientation ?? "vertical"}>
        <TimelineItem value="queued" status="complete">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>Release queued</TimelineTitle>
          <TimelineTime datetime="2026-12-06T09:00">09:00</TimelineTime>
          <TimelineDescription>Changes collected and ready.</TimelineDescription>
        </TimelineItem>
        <TimelineItem value="checks" status="complete">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>Checks passed</TimelineTitle>
          <TimelineTime datetime="2026-12-06T09:04">09:04</TimelineTime>
          <TimelineDescription>All 42 tests passed.</TimelineDescription>
        </TimelineItem>
        <TimelineItem value="review" status="current">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>Review pending</TimelineTitle>
          <TimelineTime>Now</TimelineTime>
          <TimelineDescription>Waiting for team approval.</TimelineDescription>
        </TimelineItem>
        <TimelineItem value="publish" status="upcoming">
          <TimelineMarker />
          <TimelineTitle>Publish release</TimelineTitle>
          <TimelineTime>Next</TimelineTime>
        </TimelineItem>
      </Timeline>
    </div>
  )
}

export { Example }
