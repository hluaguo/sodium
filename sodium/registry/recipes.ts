export type Recipe = {
  slug: string
  title: string
  group: "Data" | "Forms" | "Actions"
  summary: string
  example: string
  parts: string[]
  keywords: string[]
  tryIt: string
  steps: [title: string, body: string][]
}

export const recipes: Recipe[] = [
  {
    slug: "zoomable-line-chart",
    title: "Zoom a line chart",
    group: "Data",
    summary:
      "Connect a detailed line chart to a draggable overview. Keep the whole series visible while people explore a smaller date range.",
    example: "line-chart/zoom",
    parts: ["line-chart", "chart-brush", "plot-series"],
    keywords: ["brush", "analytics", "scrub", "time series", "date window", "trend"],
    tryIt: "Drag the middle of the range to move it. Focus either handle and use the arrow keys to resize it.",
    steps: [
      [
        "Use one ordered series",
        "Give every observation a label and a numeric value. Keep missing observations in the array with a null value so dates stay aligned.",
      ],
      [
        "Store both endpoints",
        "Pass the whole series to Chart Brush. Its range holds two inclusive indices. Keep at least five points visible so the detail chart has enough context.",
      ],
      [
        "Slice only the detail chart",
        "Add one to the end index when slicing. The line chart reads that slice while the brush keeps the complete timeline. Use onValueCommit for work that should run once after a drag.",
      ],
    ],
  },
  {
    slug: "export-table-csv",
    title: "Export table rows to CSV",
    group: "Data",
    summary:
      "Download filtered or selected rows across pages in the order shown. Keep column labels, quoted fields and spreadsheet escaping intact.",
    example: "data-table/export",
    parts: ["data-table", "input", "button", "table-view", "csv", "download-text"],
    keywords: ["download", "spreadsheet", "filter", "search", "pagination", "checkbox"],
    tryIt:
      "Select a path on each page and export both. Change the filter to clear the selection and export all matches.",
    steps: [
      [
        "Keep selection outside the page",
        "Give each record a stable ID. Store selected IDs alongside the filter, page number and sort order. Page changes keep the selection. A new filter clears it and returns to page one.",
      ],
      [
        "Choose rows before pagination",
        "Run the current sort over the complete filtered result. If any IDs are checked, keep just those records. Use the same count for the export button.",
      ],
      [
        "Write a spreadsheet-friendly file",
        "Pass a header row and the chosen values to toCsv. Enable escapeFormulas when cells include user input. Call downloadText from the export button so the user chooses when to save.",
      ],
    ],
  },
  {
    slug: "local-image-previews",
    title: "Preview images before upload",
    group: "Forms",
    summary:
      "Show thumbnails for files chosen, dropped or pasted into a form. Keep the files local and release each preview when its row disappears.",
    example: "file-input/previews",
    parts: ["file-input"],
    keywords: ["drag and drop", "files", "thumbnail", "object URL", "picker", "photo"],
    tryIt:
      "Choose a JPG, PNG or WebP file, then remove its thumbnail. Try a different file type to see the rejection message.",
    steps: [
      [
        "Set the input limits",
        "Use one File Input for the picker, drop zone and list. The example accepts three images up to 5 MB each and announces rejected selections.",
      ],
      [
        "Give each file a preview",
        "Create an object URL from the File after its row mounts. Use that URL as the image source. Keep the file name beside it and give the remove button a name that includes the file.",
      ],
      [
        "Release the URL",
        "Revoke the object URL when the file changes or the thumbnail unmounts. Opening a local preview makes no upload request. Connect a separate submit handler if your app needs to send files.",
      ],
    ],
  },
  {
    slug: "booking-calendar",
    title: "Block unavailable dates",
    group: "Forms",
    summary:
      "Set a booking window on a calendar, exclude weekends and close a date range while keeping day navigation available from the keyboard.",
    example: "calendar/unavailable",
    parts: ["calendar"],
    keywords: ["booking", "weekends", "blackout", "disabled days", "date picker", "reservation"],
    tryIt: "Try April 14, then choose April 19. Move into May and check the final day that can be booked.",
    steps: [
      [
        "Use calendar dates",
        "Pass the selected day and today as YYYY-MM-DD strings. Set the locale and the first weekday explicitly so the grid matches your booking policy.",
      ],
      [
        "Bound the booking window",
        "Use min and max for the first and last bookable days. Start the selection on an available date within those limits.",
      ],
      [
        "Combine recurring and one-off closures",
        "Add weekday numbers 0 and 6 to close Sunday and Saturday. Add a separate inclusive from and to range for April 14–16. Check availability again when the booking is submitted.",
      ],
    ],
  },
  {
    slug: "multi-select-summary",
    title: "Summarize a multi-select",
    group: "Forms",
    summary:
      "Keep a multi-select trigger short as the selection grows. Show one or two names in full, then switch to the first name and a count.",
    example: "select/multiple",
    parts: ["select"],
    keywords: ["dropdown", "multiple selection", "languages", "labels", "options", "placeholder"],
    tryIt:
      "Open Languages and deselect Spanish. Select French to bring the count back, then clear every choice to see the placeholder.",
    steps: [
      [
        "Separate values from labels",
        "Give each language a stable code and a readable name. Pass the same list to Select and its options so the trigger can display names even when the menu is closed.",
      ],
      [
        "Start with several choices",
        "Enable multiple and pass an array of codes to defaultValue. Select keeps track of the checked options as people add or remove languages.",
      ],
      [
        "Format the trigger",
        "Read the labels from SelectValue. Keep the placeholder for an empty selection and the default label for up to two choices. For longer lists, subtract one from the count because the first name is already visible.",
      ],
    ],
  },
  {
    slug: "email-validation",
    title: "Validate an email field",
    group: "Forms",
    summary:
      "Show an inline error for a missing or malformed email address. Connect each message to the input and clear it as the person corrects the address.",
    example: "field/validation",
    parts: ["field", "input", "button"],
    keywords: ["form", "required", "inline error", "submit", "invalid", "constraint validation", "invite"],
    tryIt:
      "Choose Send invite with an empty field. Type a name, then add @example.com to clear the error. The demo sends no email.",
    steps: [
      [
        "Group the field",
        "Place the label, input, description and errors inside one Field. The label names the input and the description explains where the invitation goes.",
      ],
      [
        "Use the browser’s validity checks",
        "Set the input type to email and mark it required. Match one FieldError to valueMissing and another to typeMismatch so each message explains how to fix that particular problem.",
      ],
      [
        "Let the form handle submission",
        "Use a submit button so pressing Enter runs the same checks. After an invalid attempt, the field updates the message as the address changes. The demo prevents navigation on a valid submit.",
      ],
    ],
  },
  {
    slug: "undo-archive",
    title: "Undo an archive",
    group: "Actions",
    summary:
      "Let people restore an archived item from a toast. Preserve the original order and keep a recovery action available after the toast expires.",
    example: "toast/undo",
    parts: ["toast", "button"],
    keywords: ["restore", "undo", "dismiss", "notification", "recover", "list"],
    tryIt: "Archive two projects and undo the second action. Use Restore archived to bring the rest back.",
    steps: [
      [
        "Keep the original collection",
        "Track archived IDs separately. Render the original list with those IDs filtered out so every restored row returns to the right position.",
      ],
      [
        "Bind Undo to one item",
        "Create a toaster for this view. The action captures the ID of the row just archived. A functional state update removes only that ID, even if more rows have since changed.",
      ],
      [
        "Offer a lasting way back",
        "Keep Restore archived available when any row is hidden. It clears the archive and dismisses pending notices together. In a shared app, persist both archive and restore operations.",
      ],
    ],
  },
  {
    slug: "async-button-feedback",
    title: "Show progress on an async action",
    group: "Actions",
    summary:
      "Prevent repeat button presses while checks run. Pair a dot matrix with an announced result so people can tell when to retry.",
    example: "dot-matrix/resolve",
    parts: ["dot-matrix", "button"],
    keywords: ["async button", "loading", "pending", "spinner", "success", "error", "retry", "status"],
    tryIt:
      "Choose Run checks twice in quick succession. The first run reports two failures. Run it again after it finishes to see all twelve checks pass.",
    steps: [
      [
        "Prevent duplicate runs",
        "Return a promise from the button’s click handler. Button keeps focus and ignores additional presses until the promise settles.",
      ],
      [
        "Share one status",
        "Set the status to loading as the run begins. Pass it to Dot Matrix and use it to choose the text beside it. Mark the matrix decorative so only the status text announces the result.",
      ],
      [
        "Leave the result visible",
        "Switch to error or success when the checks finish. Keep the result beside Run checks so the person can retry. The demo alternates outcomes. In an app, use the result of the actual request.",
      ],
    ],
  },
  {
    slug: "review-agent-edits",
    title: "Review proposed edits",
    group: "Actions",
    summary:
      "Let a person review an agent’s proposed copy changes, apply a subset to a local preview or keep the original text.",
    example: "approval-request/review",
    parts: ["approval-request", "button"],
    keywords: ["agent", "approval", "decision", "AI", "batch", "confirmation", "human review"],
    tryIt:
      "Leave one change checked, approve the selection and compare the result. Choose Review again to return to the original copy.",
    steps: [
      [
        "Describe each proposed change",
        "Give every edit a stable ID, a short action label and the proposed text. Keep the original document separate from the suggestions.",
      ],
      [
        "Apply only approved IDs",
        "Approval Batch returns the checked IDs. Look up each field by ID when deriving the preview. Deny all supplies an empty selection and preserves the original text.",
      ],
      [
        "Start a fresh review",
        "Reset the result to mount a new batch when the person chooses Review again. This example changes local text only. In an integration, bind approval to the exact revision the person reviewed.",
      ],
    ],
  },
]

export const recipeHref = (recipe: Recipe) => "/recipes/" + recipe.slug
export const recipeDocs = (recipe: Recipe) => "/docs/recipe-" + recipe.slug + ".md"
export const recipesFor = (name: string) => recipes.filter((recipe) => recipe.parts.includes(name))
