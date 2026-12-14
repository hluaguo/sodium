const notes: Record<string, string> = {
  "ambient-motion":
    "Pass a Web Animation and its element. Call the returned function when the element unmounts, and cancel the animation when you no longer need it.",
  bento:
    "At 960px the layout has six tracks. Each placement gives a one-based row and column plus the number of tracks to span.",
  "bento-layout":
    "Give each grid child a unique ID and a content wrapper as its first child. Use CSS Grid with the track count from data-tracks. Call the returned function to disconnect the observers.",
  clipboard:
    "Call copyLink from a click handler and pass a live status element. The browser may require a secure context and a user gesture.",
  clock:
    "Pass a time element and an IANA zone such as Asia/Tokyo. The first tick runs immediately in a visible tab. Call the returned function to stop.",
  "color-scheme":
    "Give the toggle a stable label such as Dark mode. The preference follows the system until the first choice. Call the returned function on unmount.",
  "column-summary":
    "The four filled cells have a median of 21. Empty strings and missing values are excluded. A code with a leading zero stays text, so 06 and 6 remain separate categories.",
  csv: "Quoted commas and line breaks stay inside their cells. Set delimiter explicitly for ambiguous files. Set escapeFormulas to prefix formula-like strings with an apostrophe when exporting for spreadsheets.",
  distribution:
    "The median is 46 and the 95th percentile is 74.2. Non-finite readings are skipped. Empty samples produce no bins and return undefined for percentiles.",
  "download-text": "Call this from a user action. The browser handles the location and may ask for confirmation.",
  flip: "Give each row a unique, stable data-id. The callback returns true only when the order changes. Include the theme stylesheet to use Sodium’s motion tokens.",
  "hover-collection":
    "Attach the handlers to a list. The last label stays visible between items and clears when the pointer leaves the list. Call the returned function on unmount.",
  icalendar:
    "Save this string as a .ics file with the text/calendar media type. Keep the UID stable when updating an event. Event times are serialized in UTC.",
  "pending-action":
    "Bind the returned function to the save button. Give the error message a live region. Repeated clicks share the same pending guard until save settles.",
  "plot-series":
    "Use a 0 0 100 100 viewBox with preserveAspectRatio set to none. Stroke line and dots with rounded caps and non-scaling strokes. Fill area separately. Missing values break the path. Pass a 0–1 pointer fraction to indexAt, then read the original point even when resolution limits the number of plotted buckets. Here the fourth sample is 21.",
  readout:
    "Pass the definition to createParts from your UI SDK adapter. Render its root with a string value so the agent bridge can read the status.",
  schedule:
    "Both IDs appear in overlaps. The ten shared minutes count once, so the total duration is 3,600,000 milliseconds.",
  "scroll-spy":
    "Use fragment links to sections with matching IDs. The active link gets aria-current. Call the returned function to remove the listeners.",
  "table-view":
    "Filter before sorting and paging. The first page contains both design pages in descending order. Return numbers from the value function for numeric comparison.",
  "time-buckets":
    "The points are 4, null and 11. Each bucket exposes a sortable key, an English chart label and the original rows. Return YYYY-MM-DD from dayOf. The third argument accepts day, month, year or auto. Auto switches to months at 730 elapsed days and years at 36,525 days. Invalid dates and explicit ranges above 20,000 buckets raise a RangeError.",
  "stick-to-bottom":
    "Use a scrollable viewport, a growing log inside it and a Jump to latest button. Call the returned function on unmount.",
}

export const primitiveNote = (name: string) => notes[name]
