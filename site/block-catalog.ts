/** Public, source-free metadata. No imports from the private premium workspace. */
export const blockCatalog = [
  { id: "agent-composer", title: "Agent composer", group: "AI & Agents", description: "Compose a request with context, attachments, and model settings.", features: ["Mention tokens", "File attachments", "Model and effort selection", "Run, stop, and retry"] },
  { id: "execution-inspector", title: "Execution inspector", group: "AI & Agents", description: "Inspect a run, its timing, steps, and pending decisions.", features: ["Nested execution trace", "Step details", "Human approval", "Run recovery"] },
  { id: "agent-workspace", title: "Agent workspace", group: "Developer Tools", description: "A resizable workspace combining files, messages, and task history.", features: ["File navigator", "Resizable panes", "File context", "Message composer"] },
  { id: "approval-inbox", title: "Approval inbox", group: "AI & Agents", description: "Review requests and their consequences before approving or rejecting.", features: ["Queue filters", "Request details", "Human confirmation", "Decision history"] },
  { id: "evaluation-dashboard", title: "Evaluation dashboard", group: "Data & Analytics", description: "Compare evaluation runs and review individual test cases.", features: ["Run comparison", "Score summaries", "Case filters", "Review decisions"] },
  { id: "document-processing-desk", title: "Document processing desk", group: "Productivity", description: "Review documents and validate extracted fields.", features: ["File intake", "Document selection", "Editable fields", "Validation and export"] },
  { id: "usage-dashboard", title: "Usage dashboard", group: "Data & Analytics", description: "Understand usage, costs, quotas, and trends.", features: ["Time ranges", "Usage history", "Quota breakdown", "CSV export"] },
  { id: "workflow-editor", title: "Workflow editor", group: "Developer Tools", description: "Configure and reorder a sequence of workflow steps.", features: ["Step editor", "Add and reorder", "Validation", "Run preview"] },
] as const
export type BlockId = typeof blockCatalog[number]["id"]
