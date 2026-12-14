# Blocks

A block is a complete UI section built from multiple components. Its controls work together on one task. Give it application data and callbacks for the decisions the user makes. Keep sample records in the example so another application can supply its own.

[Collaborators](https://sodium-ui.dev/blocks/collaborator-avatar-group) combines Avatar, Toggle and Popover. Pass a list of people for read-only presence or supply `value` and `onValueChange` to follow one person. Offline collaborators stay visible and cannot be newly followed.

[Prompt Composer](https://sodium-ui.dev/blocks/prompt-composer#parts) combines Attachment List, Textarea, Button and Status Glyph. The block decides when a draft can be sent, queued or stopped. The caller supplies the files and handles the messages.

[Scroll Progress](https://sodium-ui.dev/blocks/scroll-progress#parts) is an article reader. Scroll Spy tracks the current chapter and percentage inside the reading pane. Button navigates between chapters, and Progress presents the same value to readers and assistive technology.

[Motion Editor](https://sodium-ui.dev/blocks/motion-editor#parts) accepts a curve and duration. Drag a handle, type a CSS easing function and press Enter, or use Escape to discard a draft. Motion Studio passes the comparison playhead back to the editor to keep its marker in sync.

[CSV Import](https://sodium-ui.dev/blocks/csv-import) accepts delimited files and pasted text. It shows the first three records, disambiguates repeated headers and catches ragged rows. Pass an async `onImport` to save the confirmed data. If the operation fails, the draft stays open.

[Column Profile](https://sodium-ui.dev/blocks/column-profile) counts filled, empty and distinct values. It shows a histogram and median for numbers, or ranked bars for text. Give it the values before applying its own filter so the reader can still switch categories. The [Data Explorer template](https://sodium-ui.dev/templates/data-explorer) shows how to connect it to a table.

Comparison Table takes rows and columns and lets a reader inspect and pin their intersection. Hover Collection tracks the pointer across cell boundaries. Toggle exposes whether a value is pressed. The block connects those behaviors to the selected row and column, draws the guides and reports the selected IDs through `onValueChange`. Copy Button copies the pinned reading. [Comparison Table](../sodium/registry/solid/ui/comparison-table.tsx) · [Example with benchmark data](../sodium/registry/solid/examples/comparison-table.tsx)

[Distribution Explorer](../sodium/registry/solid/ui/distribution-explorer.tsx) plots a sample with Histogram. Choose P50, P95 or P99 to compare the same percentile with a baseline. Set `better` to `"lower"` for latency or `"higher"` for throughput. A zero baseline leaves the relative change blank. Pass an array of measurements or call `distribution(samples)` once and share the result between views.

[Schedule Navigator](https://sodium-ui.dev/blocks/schedule-navigator#parts) puts the Time Zone Picker and date buttons beside the saved-session timeline. Use `scheduleProgram` to group the sessions in local time. Pass the selected date and zone back to your event list.

[Session Agenda](../sodium/registry/solid/ui/session-agenda.tsx) groups talks by the local day they start. Search across rooms, speakers, titles and descriptions, expand details, or show only bookmarks. A saved talk that overlaps one outside the filter still shows a warning. Pass `saved` and `onSavedChange` to keep the selection in your app, or use `defaultSaved` for local state.

Execution Inspector accepts an `ExecutionRun` with nested spans and an optional span to approve. It calculates the step count and elapsed time from those spans. Its weekly report lives in the example. Agent Composer and Agent Workspace likewise receive their reply handlers through `onSend`. [Execution Inspector example](../sodium/registry/solid/examples/execution-inspector.tsx) · [Agent Composer example](../sodium/registry/solid/examples/agent-composer.tsx)

Sign In, API Keys, and Account Settings enable actions when the caller supplies the corresponding handler. They show success after the handler resolves. API key creation requires a nonempty secret string. Status Page shows an empty state until the caller supplies services.

The eight blocks that use the shared layout install `block-layout.css` and their own styles. Agent Composer and Agent Workspace also share `agent-dock.css`. Older copies can keep using their installed `block-shell.css` during a gradual upgrade.

Use `section()` for a block with playground props, or `showcase()` with `layer: "block"` for a full-width example. Add the block to a single task group in [groups.ts](../sodium/registry/groups.ts). List installable Sodium dependencies in `registryDependencies` and implementation helpers in `helpers`. The block’s example is the live preview for its catalog page. [Contribution guide](../sodium/AGENTS.md) · [Registry manifest](../sodium/registry/registry.ts)

[World Clock](https://sodium-ui.dev/blocks/world-clock#parts) connects Globe, Local Time, Time Zone Picker and Button. Scroll the city column, press a neighboring city or swipe across the globe. Type a city, alias or UTC offset in the selected name to jump farther. A weekday appears beside a neighboring time only when the calendar dates differ. Each city needs a unique IANA time zone in `value`, a `label`, `latitude` and `longitude`. The array sets the browsing order. [Example cities](../sodium/registry/solid/examples/world-clock.tsx)

[All composition layers](layering.md)
