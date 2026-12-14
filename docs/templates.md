# Templates

A template is a full-page or multi-page application blueprint. It assembles blocks, components and primitives into an end-to-end experience. It owns page layout and shared state while each section remains usable on another page.

[Data Explorer](https://sodium-ui.dev/templates/data-explorer) pairs CSV Import and Column Profile with Data Table. Open a file, choose a column, then select a category, a histogram range or the empty cells. Search words match across columns. A new search resets the column filter. Changing search or filters clears the selection. Sorting and paging preserve it. Open a row from the first column to see every field and copy the row into a spreadsheet.

The [standalone example](https://sodium-ui.dev/preview?example=data-explorer) works in memory. Export saves the selected rows across pages, or every matching row when none are selected. The CSV follows the table sort order. Copy and export prefix formula-like text with an apostrophe and keep signed decimals. [React source](../sodium/registry/react/ui/data-explorer.tsx) · [Solid source](../sodium/registry/solid/ui/data-explorer.tsx)

[Conference Schedule](https://sodium-ui.dev/templates/conference-schedule) pairs Session Agenda with a searchable Time Zone Picker and a timeline for each day. Switch from London to Tokyo to see the closing panel move to Sunday. Save **Where should focus go?** to see its overlap with the workshop. The time total counts each minute once. Downloading an iCalendar file includes all saved sessions across dates, even during a search. Use stable event and session IDs, and pass UTC timestamps in milliseconds. [Example program](../sodium/registry/solid/examples/conference-schedule.tsx) · [Template source](../sodium/registry/solid/ui/conference-schedule.tsx)

[Benchmark Report](https://sodium-ui.dev/templates/benchmark-report) compares a release with a baseline. Choose P50, P95 or P99 in Distribution Explorer to update the chart marker, table values and CSV export. Pin a table cell to plot the samples behind the number. The selected metric follows the reader across releases. The [example](../sodium/registry/solid/examples/benchmark-report.tsx) uses simulated builds. Supply your own measurements and findings through the [template props](../sodium/registry/solid/ui/benchmark-report.tsx).

Portfolio is Sodium's first template, at [/templates/portfolio](https://sodium-ui.dev/templates/portfolio). It places a Navbar above an introduction, a Work Grid, an experience Timeline and a contact section. The template owns one piece of shared state: the section being read. It follows the reader with the Scroll Spy primitive and passes the current section to the header, so the header's links mark where you are. When you click a header link, the template scrolls to that section and moves focus there. Each block still works on its own page. [Portfolio source](../sodium/registry/solid/ui/portfolio.tsx) · [Example](../sodium/registry/solid/examples/portfolio.tsx)

Register a template with `freeBlock()` and `layer: "template"`. The docs site lists templates at `/templates`, outside the Blocks catalog. A candidate is ready for this layer when its page layout and coordination between blocks are themselves useful to copy into an application. [Registry layer definitions](../sodium/registry/registry.ts)

[All composition layers](layering.md)
