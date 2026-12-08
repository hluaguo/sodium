export type ChangeCategory = "Added" | "Improved" | "Fixed"
export type ReleaseChange = { category: ChangeCategory; title: string; detail: string }
export type Release = { version: string; date: string; title: string; changes: readonly ReleaseChange[] }

export const releases: readonly Release[] = [
  {
    version: "2.8.0",
    date: "2026-12-04",
    title: "A quieter workspace",
    changes: [
      {
        category: "Added",
        title: "Saved views",
        detail: "Keep frequently used project filters as named views and share them with your team.",
      },
      {
        category: "Improved",
        title: "Faster search",
        detail: "Search results now update as you type, including when switching between projects.",
      },
      {
        category: "Fixed",
        title: "Keyboard focus",
        detail: "Closing a details panel returns focus to the original control.",
      },
    ],
  },
  {
    version: "2.7.1",
    date: "2026-11-20",
    title: "Small refinements",
    changes: [
      { category: "Fixed", title: "Export filenames", detail: "Exports now retain their original document names." },
      {
        category: "Improved",
        title: "Mobile navigation",
        detail: "A more compact navigation leaves additional space for your work.",
      },
    ],
  },
  {
    version: "2.7.0",
    date: "2026-11-06",
    title: "Make room for the team",
    changes: [
      {
        category: "Added",
        title: "Member roles",
        detail: "Set individual editing and viewing permissions for shared workspaces.",
      },
      { category: "Added", title: "Activity digest", detail: "Review project updates in one weekly summary." },
    ],
  },
]
