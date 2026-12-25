const recipeSetup = (name: string) => `Import src/styles/sodium-${name}.css once for the motion. `
const notes: Record<string, string> = {
  sound:
    "Times are in milliseconds. A layer’s at and span are fractions of its hit, and loudness is matched across sounds so none jumps out. Call setSoundEnabled from a setting people can find, keep a visible sign for everything you play, and expect silence before the first click or key press.",
  "flap-tile":
    recipeSetup("flap-tile") +
    "Give the row a parent marked data-sd-flap-board and set --_columns on it. Set --sd-split-flap-step-duration and --sd-split-flap-flip-duration to change the pace. The tile makes no sound.",
  flap:
    recipeSetup("flap-tile") +
    "The board announces its text as an image label. Characters outside flapAlphabet show as blanks. Set stagger in milliseconds. With reduced motion the letters fade across and the board clicks once.",
  flick:
    recipeSetup("flick") +
    "The first child is the thumb. It moves by its own width, or by --flick-travel. Without the stylesheet you get the sounds alone, and without the script the motion follows aria-checked or aria-pressed.",
  glide:
    recipeSetup("glide") +
    "The first child is the marker. Make it as wide as one choice and place it under the labels. Set --glide-index to the selected position.",
  grow:
    recipeSetup("grow") +
    "Set --grow-origin to the edge nearest the trigger, such as top right. The panel stays in the document and is hidden from focus and assistive technology while closed.",
  confirm:
    recipeSetup("confirm") +
    "The first child is the resting icon and the last is the check. Give the check’s path a pathLength of 1. Announce the result in text when the icon is the only label.",
  refuse:
    recipeSetup("refuse") +
    "Put the reason next to the field in a live region. The shake and the notes only support it. Set --refuse-travel to change the distance.",
  leave:
    recipeSetup("leave") +
    "Pass a callback that removes the row, or updates the state that renders it. comeBack restores it the same way. Move focus yourself, since the pressed button is gone.",
  move: "Pass a callback that changes the order in the document or in your state. The motion uses --sd-duration-slow and --sd-spring-soft when they are set.",
  hold:
    recipeSetup("hold") +
    "The last child is the filled copy of the label, so mark it aria-hidden. followHold starts and stops the tone from data-state. Keep --hold-duration equal to the time your control waits, 900ms here.",
  snap:
    recipeSetup("snap") +
    "Lay a native range input over the track with a step of 1, so the keyboard and screen readers work as usual. The last child is as wide as the knob’s travel and holds the knob at its left edge. Give the input’s own thumb the width of your knob.",
  pull:
    recipeSetup("pull") +
    "Anchor the sheet to the bottom of a clipped container. The handle is a button, so a press or Escape closes the sheet as well as a pull. Set touch-action to none on the handle. Trap focus yourself if the sheet blocks the page.",
  drop:
    recipeSetup("drop") +
    "Pressing the item, or Enter on it, calls the same callback as a drop, so nobody has to drag. drop resolves to true when the item lands and false when it is caught on the way. Set --drop-dip to change how far the surface gives.",
  unfold:
    recipeSetup("unfold") +
    "Place each panel next to its button inside a row, and pass the panel. The height changes once and the rows below glide to their new places, so nothing is laid out on every frame.",
  arrive:
    recipeSetup("arrive") +
    "Pass a callback that adds the row, or updates the state that renders it. Set --arrive-wash to change the tint. Call it for things that come by themselves, and give the list a polite live region if people need to hear about them.",
  send:
    recipeSetup("send") +
    "Pass the field, the list and a callback that adds the bubble and returns it. Clear the field afterwards. In React or Solid, flush the update inside the callback so the bubble exists when it returns.",
  reply:
    recipeSetup("reply") +
    "Call startTyping on the bubble, then reply with the text. While it waits it is announced as Typing. The bubble opens to its new size at once and only the clip moves, so the text never stretches. Set --reply-radius to match your bubbles.",
  tally:
    recipeSetup("tally") +
    "createTally returns a function that shows a new value. Pass a formatter for currency or decimals and keep the number of decimals fixed. The full value is announced as a label, so put a live region beside it only if the change matters.",
  turn:
    recipeSetup("turn") +
    "Give each page an opaque background. Pages that are not showing are inert, so focus stays on the open one. Set --turn-depth for a flatter or deeper turn. Change --sd-duration-scene to change the pace.",
  ring:
    recipeSetup("ring") +
    "Give the circle a pathLength of 1 and say in text that time is up. The circle follows page time and rings on return if the tab was hidden, so store the end time yourself when a deadline matters. Set --ring-swing to change the shake.",
  "interface-sounds":
    "Call it once at the root of the app, in either framework. It listens for state changes, so clicks, keys and agent actions all sound the same. Nothing plays until setSoundEnabled(true).",
  "copy-control":
    "Bind the root to a native button. The control ignores duplicate presses while writing, reports success or error, and resets after two seconds. Set resetAfter in milliseconds to change the delay. Release the binding when the button unmounts.",
  "action-control":
    "Bind the root to a button. While its action runs, further presses are ignored. Let the promise reject to show the retry state. Pass state to manage the result yourself.",
  "undo-control":
    "Keep both buttons inside the root. After the first press, press the trigger again or use Escape to undo. End or the confirm button commits immediately. Destroying the control clears the pending timer.",
  "hold-control":
    "Hold the supplied button for 900 ms. A trusted activation from assistive technology arms it for a second press. Keep the button text accessible. Return the cleanup when the view closes.",
  "slide-control":
    "Give the rail an accessible name and a child marked data-sd-slide-thumb. Set its touch-action to none and position the thumb using the reported percentage. Use an optional data-sd-slide-travel element to set the available distance.",
  "angle-control":
    "Give the element an accessible name. The control announces whole degrees. Use arrow keys for single steps and Page Up or Page Down for 15 degrees.",
  "drawing-grid":
    "Start with three rows of three gridcells. Give each cell a zero-based data-sd-pixel index in row order. Draw with the pointer or use arrow keys and Space. setCell takes a one-based row, column and fill state.",
  "glyph-matrix":
    "Each row is a string of # and . characters. glyphLine interpolates across skipped cells using zero-based indices. glyphSvg produces an SVG that inherits the text color.",
  "cubic-bezier":
    "CSS requires both X coordinates to be between 0 and 1. Y can exceed those bounds to create overshoot. Sample bezierProgress at a fraction of the duration.",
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
  reorder:
    "Indices start at zero. The destination clamps to the nearest end. An invalid source, a noninteger index or an unchanged position returns the original array, so callers can skip unnecessary work.",
  flip: "Give each row a unique, stable data-id. The callback returns true only when the order changes. Include the theme stylesheet to use Sodium’s motion tokens.",
  "hover-collection":
    "Attach the handlers to a list. The last label stays visible between items and clears when the pointer leaves the list. Call the returned function on unmount.",
  icalendar:
    "Save this string as a .ics file with the text/calendar media type. Keep the UID stable when updating an event. Event times are serialized in UTC.",
  "pending-action":
    "Bind the returned function to the save button. Give the error message a live region. Repeated clicks share the same pending guard until save settles.",
  "git-graph":
    "Pass unique commit IDs in child-before-parent order with the first parent first. The first dev or main branch follows lane zero. Each row gives its commit, lane and activeLanes passing through it. Edges run between adjacent row centers, from child to parent. Curve merge edges out and fork edges back in. Multiply laneCount by your lane width. filterCommits accepts query and scope (all, main, feature or worktrees). Main and worktree tips include their first-parent history until they meet the trunk. Other branches are features. Filtering replaces hidden parents with their nearest visible ancestors, so keep the original commits for inspection.",
  "plot-series":
    "Use a 0 0 100 100 viewBox with preserveAspectRatio set to none. Stroke line and dots with rounded caps and non-scaling strokes. Fill area separately. Missing values break the path. Pass a 0–1 pointer fraction to indexAt, then read the original point even when resolution limits the number of plotted buckets. Here the fourth sample is 21.",
  readout:
    "Pass the definition to createParts from your UI SDK adapter. Render its root with a string value so the agent bridge can read the status.",
  schedule:
    "Both IDs appear in overlaps. The ten shared minutes count once, so the total duration is 3,600,000 milliseconds.",
  "scroll-spy":
    "Use fragment links to sections with matching IDs. Pass root to track a scrollable element and onProgress to receive whole percentages during a scroll or jump. The active link gets aria-current. Call the returned function to remove the listeners.",
  "table-view":
    "Filter before sorting and paging. The first page contains both design pages in descending order. Return numbers from the value function for numeric comparison.",
  "time-buckets":
    "The points are 4, null and 11. Each bucket exposes a sortable key, an English chart label and the original rows. Return YYYY-MM-DD from dayOf. The third argument accepts day, month, year or auto. Auto switches to months at 730 elapsed days and years at 36,525 days. Invalid dates and explicit ranges above 20,000 buckets raise a RangeError.",
  "stick-to-bottom":
    "Use a scrollable viewport, a growing log inside it and a Jump to latest button. Call the returned function on unmount.",
}

export const primitiveNote = (name: string) => notes[name]
