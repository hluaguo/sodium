# Primitives

A primitive owns a reusable behavior. Sodium uses primitives from **UI SDK** and also ships its own when a behavior is useful across multiple interfaces.

## UI SDK primitives

UI SDK supplies unstyled controls and their interaction semantics. For example, its Toggle handles pressed state and exposes it through `aria-pressed`. Sodium’s React wrapper imports `Toggle` from `@ui-sdk/react/toggle`, and its Solid wrapper imports from `@ui-sdk/solid/toggle`. Both wrappers add Sodium’s visual variants and sizes. The UI SDK primitive comes from the framework package. The styled Toggle is the item in Sodium’s component registry. [React wrapper](../sodium/registry/react/ui/toggle.tsx) · [Solid wrapper](../sodium/registry/solid/ui/toggle.tsx)

## Sodium primitives

[Search the library](https://sodium-ui.dev/primitives) by behavior or the component that uses it. Open **Code** for a copyable example, the full TypeScript source and a ZIP with the required files. The example in the ZIP uses relative imports. See the included README for any package or stylesheet requirements.

For a new primitive, add a matching TypeScript file to [shared examples](../sodium/registry/shared/examples/) and a usage note in [primitive notes](../sodium/registry/primitive-notes.ts). The same example appears in the code panel, both framework Markdown guides and the `usage` field of a Sodium MCP lookup.

Hover Collection grew out of a shared interaction in Comparison Table and Focus Grid. When the pointer crosses the padding around a value or the gap between tiles, the last hovered item stays active until the pointer enters another item or leaves the collection. The consumer decides what to highlight and what a click selects.

Promote a local helper to a public Sodium primitive when another consumer can use its behavior independently. Hover Collection ships as `registry:lib` with `layer: "primitive"`. Consumers list `hover-collection` in their `registryDependencies`. [Hover Collection source](../sodium/registry/shared/lib/sodium-hover-collection.ts) · [Registry manifest](../sodium/registry/registry.ts)

| Registry dependency                                                          | Behavior                                                                                                                      | Example consumer                                                               |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`flip`](../sodium/registry/shared/lib/sodium-flip.ts)                       | Animate a layout change by measuring items before and after a reorder.                                                        | Project Board moves tasks between columns.                                     |
| [`ambient-motion`](../sodium/registry/shared/lib/sodium-ambient-motion.ts)   | Observe when an element is in the viewport and its tab is visible.                                                            | Split Flap suspends autoplay while the board is hidden.                        |
| [`readout`](../sodium/registry/shared/lib/sodium-readout.ts)                 | Expose a read-only status through the UI SDK agent bridge and a DOM attribute.                                                | Terminal exposes command status.                                               |
| [`stick-to-bottom`](../sodium/registry/shared/lib/sodium-stick-to-bottom.ts) | Follow growing content until the reader scrolls away.                                                                         | Conversation follows incoming messages.                                        |
| [`clipboard`](../sodium/registry/shared/lib/sodium-clipboard.ts)             | Copy plain text and report whether the browser accepted it.                                                                   | Brand Kit confirms successful token copies.                                    |
| [`distribution`](../sodium/registry/shared/lib/sodium-distribution.ts)       | Sort finite samples once, interpolate percentiles and count equal-width ranges.                                               | Histogram plots ranges and Benchmark Report reuses percentiles in CSV exports. |
| [`schedule`](../sodium/registry/shared/lib/sodium-schedule.ts)               | Group instants by local date and find overlapping selections.                                                                 | Conference Schedule shows the time occupied by saved sessions.                 |
| [`icalendar`](../sodium/registry/shared/lib/sodium-icalendar.ts)             | Write timed events in UTC, escaping text and folding long lines for [iCalendar](https://www.rfc-editor.org/rfc/rfc5545.html). | Conference Schedule downloads saved sessions as an .ics file.                  |
| [`column-summary`](../sodium/registry/shared/lib/sodium-column-summary.ts)   | Count empty cells, summarize numeric values or rank categories.                                                               | Column Profile filters a table to one range or a common value.                 |
| [`table-view`](../sodium/registry/shared/lib/sodium-table-view.ts)           | Filter and sort typed rows before taking a page.                                                                              | Data Table sorts values independently of cell rendering.                       |
| [`csv`](../sodium/registry/shared/lib/sodium-csv.ts)                         | Parse or write delimited text with quoted fields and multiline values.                                                        | CSV Import reads files and spreadsheet selections.                             |
| [`download-text`](../sodium/registry/shared/lib/sodium-download-text.ts)     | Download text with a caller-supplied filename and MIME type.                                                                  | Audit Log exports CSV and Document Processing Desk exports JSON.               |
| [`bento`](../sodium/registry/shared/lib/sodium-bento.ts)                     | Pack items into grid rows for a given track count.                                                                            | The catalog places tiles using their measured shapes.                          |
| [`bento-layout`](../sodium/registry/shared/lib/sodium-bento-layout.ts)       | Observe tile sizes and update their placements as content changes.                                                            | Bento Grid arranges its rendered children.                                     |
| [`pending-action`](../sodium/registry/shared/lib/sodium-pending-action.ts)   | Run one action at a time and report pending state and errors.                                                                 | API Keys waits for a caller-issued secret before showing the copy control.     |
| [`clock`](../sodium/registry/shared/lib/sodium-clock.ts)                     | Read the time in an IANA zone and tick on minute boundaries while the tab is visible.                                         | Local Time shows the time in a city and its difference from yours.             |
| [`color-scheme`](../sodium/registry/shared/lib/sodium-color-scheme.ts)       | Keep a light, dark or system preference, follow the OS and sync across tabs.                                                  | Theme Switch applies the chosen scheme to the page.                            |
| [`scroll-spy`](../sodium/registry/shared/lib/sodium-scroll-spy.ts)           | Report the section a reader is in and scroll a section into view.                                                             | Portfolio marks the header link for the section being read.                    |

[All composition layers](layering.md)
