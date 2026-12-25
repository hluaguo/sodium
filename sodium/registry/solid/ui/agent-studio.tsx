import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import {
  focusStudio,
  keptHunks,
  approveStudioTask,
  studioEfforts,
  studioModes,
  studioFleet,
  studioNeedsYou,
  toggleStudioPane,
  updateStudioQueue,
  watchStudioLayout,
  type StudioLayout,
  type StudioPaneState,
  studioStatus,
  studioActivity,
  studioClock,
  studioPanes,
  studioLabel,
  type StudioActivity,
  type AgentStudioContext,
  type AgentStudioWorker,
  studioFilters,
  studioPermissions,
  studioRuntimes,
  studioTabs,
  studioViews,
  studioWorkspace,
  type AgentStudioComposer,
  type AgentStudioSettings,
  type AgentStudioThread,
  type StudioTab,
  type StudioView,
  reviewTrace,
  reviewTurn,
  studioFiles,
  studioIcons,
  studioRun,
  threadSummary,
  type AgentStudioProps,
  type AgentStudioScope,
  type AgentStudioTurn,
  type ReviewScope,
} from "@/lib/sodium-agent-studio"
import { AnimatedNumber } from "./animated-number"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { DesignPreview } from "./design-preview"
import { ExecutionInspector } from "./execution-inspector"
import { FleetBoard } from "./fleet-board"
import { GitHistory } from "./git-history"
import { Resizable, ResizableHandle, ResizablePanel } from "./resizable"
import { Tabs, TabsList, TabsTab, TabsPanel } from "./tabs"
import { ThinkingIndicator } from "./thinking-indicator"
import { ApprovalRequest } from "./approval-request"
import { Button } from "./button"
import { ContextUsageMeter } from "./context-usage-meter"
import { Conversation } from "./conversation"
import { DiffReview, type DiffDecisions } from "./diff-review"
import { Input } from "./input"
import { ModelSelector } from "./model-selector"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { Switch } from "./switch"
import { Message } from "./message"
import { Plan } from "./plan"
import { PromptComposer } from "./prompt-composer"
import { Reasoning } from "./reasoning"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { StatusGlyph } from "./status-glyph"
import { ToolCall } from "./tool-call"
import "./agent-studio.css"

export type {
  AgentStudioContext,
  AgentStudioWorker,
  AgentStudioAutomation,
  AgentStudioComposer,
  AgentStudioSchedule,
  AgentStudioServer,
  AgentStudioSettings,
  AgentStudioSkill,
  AgentStudioSpace,
  AgentStudioProject,
  AgentStudioProps,
  AgentStudioScope,
  AgentStudioStep,
  AgentStudioThread,
  AgentStudioTurn,
  StudioPhase,
} from "@/lib/sodium-agent-studio"
export type { DiffDecisions } from "./diff-review"

function Icon(props: { name: keyof typeof studioIcons }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={studioIcons[props.name]} />
    </svg>
  )
}

function Totals(props: { summary: ReturnType<typeof threadSummary> }) {
  return (
    <Show when={props.summary.changed}>
      <span data-sd-agent-totals="">
        <span data-sd-diff-add="">
          <AnimatedNumber label="Lines added" value={props.summary.additions} prefix="+" />
        </span>
        <span data-sd-diff-del="">
          <AnimatedNumber label="Lines removed" value={props.summary.deletions} prefix="−" />
        </span>
      </span>
    </Show>
  )
}

function Turn(props: {
  number: number
  turn: AgentStudioTurn
  activeBranch?: string
  decisions: DiffDecisions
  review: (next: DiffDecisions) => void
}) {
  const run = createMemo(() => studioRun(props.turn.steps, props.decisions))
  let request!: HTMLDivElement
  return (
    <div
      data-sd-agent-turn=""
      data-sd-agent-anchor={`turn-${props.turn.id}`}
      role="group"
      aria-label={`Turn ${props.number}`}
    >
      <Message from="user">
        {props.turn.prompt}
        {props.turn.context?.length ? (
          <span data-sd-agent-sent="">{props.turn.context.map((item) => item.name).join(" · ")}</span>
        ) : null}
      </Message>
      <div data-sd-agent-activity="">
        <Show when={props.turn.reasoning}>
          <Reasoning elapsed={props.turn.elapsed}>{props.turn.reasoning}</Reasoning>
        </Show>
        <For each={props.turn.workers}>
          {(worker) => <Delegation worker={worker} running={worker.branch === props.activeBranch} />}
        </For>
        <For each={props.turn.steps}>
          {(step) => (
            <Show when={step.tool}>
              {(tool) => (
                <ToolCall {...tool()} status={step.status === "skipped" ? "denied" : (step.status ?? "pending")} />
              )}
            </Show>
          )}
        </For>
      </div>
      <Show when={run().plan.length > 1}>
        <div data-sd-agent-plan="">
          <strong>{props.turn.planFirst ? "Proposed plan" : "Plan"}</strong>
          <Plan steps={run().plan} label="Run steps" />
        </div>
      </Show>
      <Show when={props.turn.model}>
        <span data-sd-agent-model="">{props.turn.model}</span>
      </Show>
      <Message from="assistant">{props.turn.reply}</Message>
      <Show when={run().pending.length || run().receipt}>
        <div data-sd-agent-request="" tabindex="-1" ref={request}>
          <Show when={run().pending.length} fallback={<span role="status">{run().receipt}</span>}>
            <ApprovalRequest
              title={props.turn.approval || "Apply changes"}
              description={run().paths.join(" · ")}
              onDecision={(decision) => {
                if (request.contains(document.activeElement)) request.focus()
                props.review(reviewTurn(props.decisions, run().pending, decision === "approved"))
              }}
            />
          </Show>
        </div>
      </Show>
    </div>
  )
}

function Picker<T extends string>(props: {
  label: string
  icon?: keyof typeof studioIcons
  value: T
  options: readonly { value: T; label: string }[]
  select: (value: T) => void
}) {
  return (
    <div data-sd-agent-picker="">
      <Select
        items={[...props.options]}
        value={props.value}
        onValueChange={(value) => {
          const choice = props.options.find((option) => option.value === value)
          if (choice) props.select(choice.value)
        }}
      >
        <SelectTrigger aria-label={props.label}>
          {props.icon && <Icon name={props.icon} />}
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <For each={props.options}>{(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}</For>
        </SelectContent>
      </Select>
    </div>
  )
}

function ViewButtons(props: { view: StudioView; needs: number; navigate: (view: StudioView) => void }) {
  return (
    <div data-sd-agent-views="">
      <For each={studioViews}>
        {(name) => (
          <Button
            size="icon"
            variant="ghost"
            title={name}
            aria-label={name}
            aria-description={name === "Threads" && props.needs ? `Needs you: ${props.needs}` : undefined}
            aria-current={name === props.view ? "page" : undefined}
            onClick={() => props.navigate(name)}
          >
            <Icon name={name} />
            {name === "Threads" && props.needs > 0 && (
              <span data-sd-agent-badge="" aria-hidden="true">
                {props.needs}
              </span>
            )}
          </Button>
        )}
      </For>
    </div>
  )
}

function ThreadButton(props: { thread: AgentStudioThread; selected: boolean; select: () => void }) {
  const stats = createMemo(() => threadSummary(props.thread))
  return (
    <Button
      variant="ghost"
      data-sd-agent-thread=""
      data-status={stats().status}
      aria-label={props.thread.title}
      aria-description={`${stats().label}, ${props.thread.scope}, ${props.thread.updated}`}
      aria-current={props.selected ? "page" : undefined}
      onClick={props.select}
    >
      <StatusGlyph status={stats().status} />
      <span data-sd-agent-entry="">
        <span data-sd-agent-name="">{props.thread.title}</span>
        <span data-sd-agent-time="">
          <Show when={props.thread.scope === "worktree"}>
            <span title="Worktree">
              <Icon name="Worktrees" />
            </span>
          </Show>
          {props.thread.updated}
        </span>
        <span data-sd-agent-byline="">
          {props.thread.agent?.provider}
          <Totals summary={stats()} />
        </span>
      </span>
    </Button>
  )
}

function Row(props: { label: string; detail?: string; children: JSX.Element }) {
  return (
    <div data-sd-agent-row="">
      <div data-sd-agent-copy="">
        <strong>{props.label}</strong>
        <Show when={props.detail}>
          <span>{props.detail}</span>
        </Show>
      </div>
      {props.children}
    </div>
  )
}

function Preference(props: {
  studio: AgentStudioProps
  name: Exclude<keyof AgentStudioSettings, "baseBranch" | "responseStyle" | "runtime">
  label: string
  detail: string
}) {
  return (
    <Row label={props.label} detail={props.detail}>
      <Switch
        aria-label={props.label}
        checked={props.studio.settings[props.name]}
        onCheckedChange={(checked) =>
          props.studio.onSettingsChange({ ...props.studio.settings, [props.name]: checked })
        }
      />
    </Row>
  )
}

function SkillList(props: { studio: AgentStudioProps; filter: string }) {
  const skills = createMemo(() =>
    props.studio.skills.filter((skill) => props.filter === "All" || skill.scope === props.filter),
  )
  return (
    <>
      <For each={skills()} keyed={(skill) => skill.name}>
        {(skill) => (
          <div data-sd-agent-row="">
            <div data-sd-agent-copy="">
              <strong>
                {skill().name} <small>{skill().scope}</small>
              </strong>
              <span>{skill().description}</span>
            </div>
            <Switch
              aria-label={skill().name}
              checked={skill().enabled}
              onCheckedChange={(checked) => props.studio.onSkillChange(skill().name, checked)}
            />
          </div>
        )}
      </For>
      <Show when={!skills().length}>
        <p data-sd-agent-empty="">No skills in this scope.</p>
      </Show>
    </>
  )
}

function Settings(props: { studio: AgentStudioProps; tab: StudioTab }) {
  const worktrees = createMemo(() => props.studio.threads.filter((thread) => thread.scope === "worktree"))
  const change = (patch: Partial<AgentStudioSettings>) =>
    props.studio.onSettingsChange({ ...props.studio.settings, ...patch })
  return (
    <>
      <Show when={props.tab === "General"}>
        <Preference
          studio={props.studio}
          name="preventSleep"
          label="Prevent sleep while agents run"
          detail="Keep this computer awake until active tasks finish."
        />
        <Row label="Response style" detail="Choose how much detail to include in replies.">
          <SegmentedControl<AgentStudioSettings["responseStyle"]>
            size="xs"
            aria-label="Response style"
            value={props.studio.settings.responseStyle}
            onValueChange={(value) => {
              if (value) change({ responseStyle: value })
            }}
          >
            <SegmentedControlItem value="Pragmatic">Pragmatic</SegmentedControlItem>
            <SegmentedControlItem value="Concise">Concise</SegmentedControlItem>
            <SegmentedControlItem value="Detailed">Detailed</SegmentedControlItem>
          </SegmentedControl>
        </Row>
        <Preference
          studio={props.studio}
          name="notifications"
          label="Desktop notifications"
          detail="Notify me when a task finishes or needs approval."
        />
        <Preference
          studio={props.studio}
          name="doubleSidebar"
          label="Double sidebar layout"
          detail="Show Spaces and app navigation in a separate rail."
        />
      </Show>
      <Show when={props.tab === "Git"}>
        <Row label="Default base branch" detail="Start new branches from this Git reference.">
          <Input
            size="sm"
            aria-label="Default base branch"
            value={props.studio.settings.baseBranch}
            onValueChange={(value) => change({ baseBranch: value })}
          />
        </Row>
        <Preference
          studio={props.studio}
          name="autoReview"
          label="Auto-review before commit"
          detail="Resolve every pending change before committing."
        />
        <Preference
          studio={props.studio}
          name="branchOnDetach"
          label="Create branch from detached worktree"
          detail="Give each new worktree a named branch."
        />
      </Show>
      <Show when={props.tab === "Worktrees"}>
        <Preference
          studio={props.studio}
          name="isolateThreads"
          label="Isolate parallel threads in worktrees"
          detail="Run simultaneous tasks in separate working directories."
        />
        <strong data-sd-agent-subhead="">Active worktrees</strong>
        <For each={worktrees()} keyed={(work) => work.id}>
          {(work) => (
            <div data-sd-agent-row="">
              <div data-sd-agent-copy="">
                <strong>{work().title}</strong>
                <code>{work().branch}</code>
              </div>
              <div data-sd-agent-actions="">
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Handoff to local: ${work().title}`}
                  onClick={() => props.studio.onWorktreeAction(work().id, "handoff")}
                >
                  Handoff to local
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Clean up: ${work().title}`}
                  onClick={() => props.studio.onWorktreeAction(work().id, "cleanup")}
                >
                  Clean up
                </Button>
              </div>
            </div>
          )}
        </For>
        <Show when={!worktrees().length}>
          <p data-sd-agent-empty="">No active worktrees.</p>
        </Show>
      </Show>
      <Show when={props.tab === "MCP"}>
        <For each={props.studio.servers} keyed={(server) => server.name}>
          {(server) => (
            <div data-sd-agent-row="">
              <div data-sd-agent-copy="">
                <strong>
                  {server().name} <code>{server().transport}</code>
                </strong>
                <span>{server().profile}</span>
              </div>
              <Switch
                aria-label={server().name}
                checked={server().enabled}
                onCheckedChange={(checked) => props.studio.onServerChange(server().name, checked)}
              />
            </div>
          )}
        </For>
      </Show>
      <Show when={props.tab === "Skills"}>
        <Preference
          studio={props.studio}
          name="autoRoute"
          label="Auto-route project skills"
          detail="Use matching project skills without an explicit mention."
        />
        <strong data-sd-agent-subhead="">
          Installed skills · {props.studio.skills.filter((skill) => skill.enabled).length} of{" "}
          {props.studio.skills.length} enabled
        </strong>
        <SkillList studio={props.studio} filter="All" />
      </Show>
      <Show when={props.tab === "Environments"}>
        <Row label="Default runtime" detail="Choose where new threads start.">
          <SegmentedControl<AgentStudioScope>
            size="xs"
            aria-label="Default runtime"
            value={props.studio.settings.runtime}
            onValueChange={(value) => {
              if (value) change({ runtime: value })
            }}
          >
            <For each={studioRuntimes}>
              {(target) => <SegmentedControlItem value={target.value}>{target.label}</SegmentedControlItem>}
            </For>
          </SegmentedControl>
        </Row>
        <div data-sd-agent-row="">
          <div data-sd-agent-copy="">
            <strong>Setup</strong>
            <code>.codex/environment.toml</code>
            <span>{props.studio.environment}</span>
          </div>
        </div>
      </Show>
    </>
  )
}

function NewAutomation(props: { studio: AgentStudioProps; close: (created: boolean) => void }) {
  const [name, setName] = createSignal("")
  const [prompt, setPrompt] = createSignal("")
  const [cadence, setCadence] = createSignal("")
  const [project, setProject] = createSignal(
    () => studioWorkspace(props.studio).projects[0]?.id ?? props.studio.projects[0]?.id ?? "",
  )
  const valid = () => !!(name().trim() && prompt().trim() && cadence().trim() && project())
  function create() {
    if (!valid()) return
    props.studio.onNewAutomation({
      name: name().trim(),
      prompt: prompt().trim(),
      cadence: cadence().trim(),
      projectId: project(),
    })
    props.close(true)
  }
  return (
    <div data-sd-agent-form="" role="group" aria-label="New automation">
      <label>
        Name
        <Input aria-label="Automation name" value={name()} onValueChange={setName} />
      </label>
      <label>
        Instructions
        <Input aria-label="Instructions" value={prompt()} onValueChange={setPrompt} />
      </label>
      <div>
        Project
        <Picker
          label="Target project"
          value={project()}
          options={props.studio.projects.map((item) => ({ value: item.id, label: item.name }))}
          select={setProject}
        />
      </div>
      <label>
        Schedule
        <Input aria-label="Schedule" placeholder="Weekdays at 09:00" value={cadence()} onValueChange={setCadence} />
      </label>
      <div data-sd-agent-actions="">
        <Button variant="ghost" onClick={() => props.close(false)}>
          Cancel
        </Button>
        <Button disabled={!valid()} onClick={create}>
          Create automation
        </Button>
      </div>
    </div>
  )
}

function Automations(props: { studio: AgentStudioProps; filter: string }) {
  const jobs = createMemo(() =>
    props.studio.automations.filter(
      (job) => props.filter === "All" || (job.enabled ? "Active" : "Paused") === props.filter,
    ),
  )
  return (
    <>
      <For each={jobs()} keyed={(job) => job.id}>
        {(job) => (
          <div data-sd-agent-row="" data-sd-agent-job="">
            <StatusGlyph status={job().enabled ? job().status : "skipped"} />
            <div data-sd-agent-copy="">
              <strong>{job().name}</strong>
              <span>{job().prompt}</span>
              <div data-sd-agent-job-meta="">
                <code>{job().cadence}</code>
                <span>
                  <Icon name="folder" />
                  {props.studio.projects.find((item) => item.id === job().projectId)?.name}
                </span>
                <span role="status">
                  {job().enabled ? "" : "Paused · "}
                  {job().lastRun}
                </span>
              </div>
            </div>
            <div data-sd-agent-actions="">
              <Button
                variant="outline"
                size="sm"
                aria-label={`Run now: ${job().name}`}
                disabled={job().status === "running"}
                onClick={() => props.studio.onRunAutomation(job().id)}
              >
                <Icon name="play" /> Run now
              </Button>
              <Switch
                aria-label={job().name}
                checked={job().enabled}
                onCheckedChange={(checked) => props.studio.onAutomationChange(job().id, checked)}
              />
            </div>
          </div>
        )}
      </For>
      <Show when={!jobs().length}>
        <p data-sd-agent-empty="">No automations in this view.</p>
      </Show>
    </>
  )
}

function ThreadActivity(props: { activity: StudioActivity; clock: ReturnType<typeof studioClock> }) {
  const [elapsed, setElapsed] = createSignal(() => props.clock.read(props.activity))
  createEffect(
    () => props.activity,
    (activity) => props.clock.watch(activity, setElapsed),
  )
  return (
    <ThinkingIndicator
      variant="mutation"
      phase={props.activity.phase}
      label={props.activity.label}
      elapsed={elapsed()}
    />
  )
}

function Composer(props: {
  studio: AgentStudioProps
  thread: AgentStudioThread
  draft?: string
  attachments: readonly AgentStudioContext[]
  remove: (id: string) => void
  send: (text: string) => void
}) {
  const update = (patch: Partial<AgentStudioComposer>) =>
    props.studio.onComposerChange({ ...props.studio.composer, ...patch })
  return (
    <div data-sd-agent-dock="" data-sd-agent-anchor="composer">
      <PromptComposer
        label="Prompt"
        defaultValue={props.draft}
        attachments={props.attachments}
        onRemoveAttachment={props.remove}
        placeholder={props.thread.turns.length ? "Ask for follow-up changes…" : "Describe a task"}
        onSubmit={props.send}
      >
        <ModelSelector
          models={props.studio.models}
          value={props.studio.composer.model}
          onValueChange={(value) => {
            if (value) update({ model: value })
          }}
        />
        <Picker<AgentStudioComposer["effort"]>
          label="Effort"
          value={props.studio.composer.effort}
          options={studioEfforts}
          select={(effort) => update({ effort })}
        />
        <Picker<AgentStudioComposer["mode"]>
          label="Mode"
          value={props.studio.composer.mode}
          options={studioModes}
          select={(mode) => update({ mode })}
        />
        <Icon name="enter" />
      </PromptComposer>
      <div data-sd-agent-composer-rail="">
        <div data-sd-agent-runtime="">
          <Picker<AgentStudioScope>
            label="Execution scope"
            icon="scope"
            value={props.thread.scope}
            options={studioRuntimes}
            select={(value) => props.studio.onScopeChange(props.thread.id, value)}
          />
          <span aria-hidden="true">·</span>
          <Picker<AgentStudioComposer["permissions"]>
            label="Permissions"
            icon="shield"
            value={props.studio.composer.permissions}
            options={studioPermissions}
            select={(permissions) => update({ permissions })}
          />
        </div>
        <div data-sd-agent-rail-meta="">
          <Show when={props.thread.turns.length}>
            <ContextUsageMeter label="Context" segments={props.thread.segments} capacity={props.thread.capacity} />
            <span aria-hidden="true">·</span>
          </Show>
          <div data-sd-agent-branch="" title={props.thread.branch}>
            <Icon name="Worktrees" />
            <span>{props.thread.branch}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Delegation(props: { worker: AgentStudioWorker; running: boolean }) {
  return (
    <Collapsible data-sd-agent-delegate="">
      <CollapsibleTrigger aria-label={`Subagent: ${props.worker.title}`}>
        <StatusGlyph status={props.running ? "running" : "complete"} />
        <span data-sd-agent-worker="">
          <strong>{props.worker.title}</strong>
          <span>
            <Icon name="Worktrees" />
            {props.worker.branch}
          </span>
        </span>
        <span data-sd-agent-provider="">
          {props.worker.provider} · {props.worker.model}
        </span>
        <span data-sd-agent-elapsed="">{props.worker.seconds}s</span>
      </CollapsibleTrigger>
      <CollapsiblePanel>{props.worker.summary}</CollapsiblePanel>
    </Collapsible>
  )
}

function Terminal(props: { thread: AgentStudioThread; closing: boolean; close: () => void }) {
  return (
    <section data-sd-agent-terminal="" aria-label="Integrated terminal" inert={props.closing}>
      <Tabs defaultValue="tests">
        <div data-sd-agent-tabbar="">
          <Icon name="terminal" />
          <TabsList aria-label="Terminal sessions" variant="underline">
            <TabsTab value="dev">dev</TabsTab>
            <TabsTab value="tests">tests</TabsTab>
            <TabsTab value="agent">agent</TabsTab>
          </TabsList>
          <Button size="icon" variant="ghost" aria-label="Close terminal" onClick={props.close}>
            <Icon name="close" />
          </Button>
        </div>
        <TabsPanel value="dev">
          <pre>{props.thread.devLog || "No development server running."}</pre>
        </TabsPanel>
        <TabsPanel value="tests">
          <pre>{props.thread.terminal || "No commands yet."}</pre>
        </TabsPanel>
        <TabsPanel value="agent">
          <pre>
            {[
              `$ git branch --show-current\n${props.thread.branch}`,
              ...props.thread.turns.flatMap((turn) => [
                ...(turn.workers?.map(
                  (worker) => `[${worker.provider}] ${worker.branch} · ${worker.title} (${worker.seconds}s)`,
                ) ?? []),
                ...turn.steps.flatMap((step) => (step.tool ? [`> ${step.tool.name} ${step.tool.detail}`] : [])),
              ]),
            ].join("\n")}
          </pre>
        </TabsPanel>
      </Tabs>
    </section>
  )
}

function Workbench(props: {
  studio: AgentStudioProps
  thread: AgentStudioThread
  project: string
  closing: boolean
  review: (next: DiffDecisions) => void
  close: () => void
  attach: (item: AgentStudioContext) => void
  pane: string
  select: (tab: string) => void
}) {
  const [scope, setScope] = createSignal<ReviewScope>("all")
  const [note, setNote] = createSignal("")
  const turns = createMemo(() => props.thread.turns)
  const files = createMemo(() => studioFiles(turns(), scope()))
  const reviewLabel = () => threadSummary(props.thread, scope()).label
  const heading = () => ((props.studio.headingLevel ?? 1) + 1) as 2 | 3 | 4
  function queue() {
    const text = note().trim()
    if (!text || !files().length) return
    props.attach({
      kind: "review",
      name: `Review · ${text}`,
      id: `review-${scope()}-${text}`,
      note: text,
      scope: scope(),
      files: files(),
      branch: props.thread.branch,
    })
    setNote("")
  }

  return (
    <aside data-sd-agent-review="" aria-label="Workbench" inert={props.closing}>
      <Tabs
        value={props.pane}
        onValueChange={(value) => {
          if (value) props.select(value)
        }}
      >
        <div data-sd-agent-tabbar="">
          <TabsList variant="underline" aria-label="Workbench tabs">
            <For each={studioPanes}>{(pane) => <TabsTab value={pane}>{studioLabel(pane)}</TabsTab>}</For>
          </TabsList>
          <Button variant="ghost" size="icon" aria-label="Close workbench" onClick={props.close}>
            <Icon name="close" />
          </Button>
        </div>
        <TabsPanel value="diff" data-sd-agent-patch="">
          <div data-sd-agent-toolbar="">
            <SegmentedControl<ReviewScope>
              size="xs"
              aria-label="Review scope"
              value={scope()}
              onValueChange={(value) => value && setScope(value)}
            >
              <SegmentedControlItem value="last">Last turn</SegmentedControlItem>
              <SegmentedControlItem value="all">All changes</SegmentedControlItem>
            </SegmentedControl>
            <span role="status">{reviewLabel()}</span>
          </div>
          <div data-sd-agent-files="">
            {files().length > 0 ? (
              <DiffReview files={files()} value={props.thread.decisions} onValueChange={props.review} />
            ) : (
              <p data-sd-agent-empty="">
                {reviewLabel() === "Committed" ? "Kept changes committed." : "No changes proposed."}
              </p>
            )}
          </div>
          <form
            data-sd-agent-comment=""
            onSubmit={(event) => {
              event.preventDefault()
              queue()
            }}
          >
            <Input
              aria-label="Review comment"
              placeholder="Comment on this diff…"
              value={note()}
              onValueChange={setNote}
              disabled={!files().length}
            />
            <Button type="submit" variant="outline" size="sm" disabled={!note().trim() || !files().length}>
              Queue comment
            </Button>
          </form>
        </TabsPanel>
        <TabsPanel value="preview">
          <DesignPreview
            elements={props.studio.preview.elements}
            url={props.studio.preview.url}
            defaultViewport={props.studio.preview.defaultViewport}
            defaultTheme={props.studio.preview.defaultTheme}
            headingLevel={heading()}
            onSendPin={(pin) =>
              props.attach({
                kind: "pin",
                name: `Pin · ${pin.slot} · ${pin.viewport}`,
                id: `pin-${pin.elementId}-${pin.viewport}`,
                pin,
              })
            }
          />
        </TabsPanel>
        <TabsPanel value="git">
          <GitHistory repository={props.project} headingLevel={heading()} commits={props.thread.commits ?? []} />
        </TabsPanel>
        <TabsPanel value="trace">
          <ExecutionInspector
            run={props.thread.trace}
            onDecision={(decision) => {
              const next = reviewTrace(props.thread, decision === "approved")
              if (next) props.review(next)
            }}
          />
        </TabsPanel>
      </Tabs>
    </aside>
  )
}

export function AgentStudio(props: AgentStudioProps) {
  let root!: HTMLDivElement
  let diffButton!: HTMLButtonElement
  let terminalButton!: HTMLButtonElement
  const drafts = new Map<string, string>()
  const clock = studioClock()
  const [sidebar, setSidebar] = createSignal<StudioPaneState>("open")
  const [layout, setLayout] = createSignal<StudioLayout>("wide")
  const [pane, setPane] = createSignal("diff")
  const [workbench, setWorkbench] = createSignal<StudioPaneState>("open")
  const [view, setView] = createSignal<StudioView>("Threads")
  const [tab, setTab] = createSignal<StudioTab>("General")
  const [filter, setFilter] = createSignal("All")
  const [creating, setCreating] = createSignal(false)
  const [terminal, setTerminal] = createSignal<StudioPaneState>("closed")
  const [attachments, setAttachments] = createSignal<Record<string, AgentStudioContext[]>>({})
  const workspace = createMemo(() => studioWorkspace(props))
  const thread = createMemo(() => workspace().thread)
  const tasks = createMemo(() => studioFleet(workspace().threads))
  const needs = createMemo(() => studioNeedsYou(workspace().threads))
  const summary = createMemo(() => thread() && threadSummary(thread()))
  const activity = createMemo(() => thread() && studioActivity(thread(), summary()))
  const kept = createMemo(() => (thread() ? keptHunks(thread()) : []))
  const turns = createMemo(() => thread()?.turns ?? [])
  const status = createMemo(() => thread() && studioStatus(thread(), summary()))
  const context = () => attachments()[thread().id] ?? []
  const updateQueue = (change: () => void) => updateStudioQueue(root, change)
  const review = (next: DiffDecisions) => updateQueue(() => props.onDecisionsChange(thread().id, next))
  const chatting = () => view() === "Threads"
  const title = () => (chatting() ? (thread()?.title ?? "Threads") : view())
  const filters = () => (view() === "Skills" ? studioFilters.Skills : studioFilters.Automations)

  const phone = () => layout() === "phone"
  const wide = () => layout() === "wide"
  const doubleSidebar = () => props.settings.doubleSidebar && !phone()
  const drawer = () => phone() && sidebar() === "open"

  onSettled(() =>
    watchStudioLayout(root, (next, panes) => {
      setLayout(next)
      if (panes.sidebar) setSidebar(panes.sidebar)
      if (panes.workbench) setWorkbench(panes.workbench)
    }),
  )

  function toggleSidebar() {
    const target = sidebar() === "open" ? "toggle" : "drawer"
    toggleStudioPane(root, "sidebar", sidebar(), setSidebar)
    if (phone()) focusStudio(root, target)
  }

  function closeDrawer() {
    if (drawer()) toggleSidebar()
  }

  function saveDraft() {
    const active = thread()
    const field = root.querySelector<HTMLTextAreaElement>('[data-sd-composer-box] [data-slot="textarea"]')
    if (active && field) drafts.set(active.id, field.value)
  }

  function navigate(next: StudioView) {
    saveDraft()
    setView(next)
    setFilter("All")
    setCreating(false)
    if (phone()) {
      if (next === "Fleet") closeDrawer()
    } else setSidebar(next === "Fleet" && props.settings.doubleSidebar ? "closed" : "open")
  }

  function switchThread(id?: string, target: "composer" | "approval" = "composer") {
    saveDraft()
    if (id) props.onThreadChange(id)
    else props.onNewThread(thread()?.projectId ?? workspace().projects[0].id)
    setView("Threads")
    if (drawer()) toggleStudioPane(root, "sidebar", sidebar(), setSidebar)
    else if (!phone()) setSidebar("open")
    if (!id || !chatting()) setPane("diff")
    setWorkbench(id && wide() ? "open" : "closed")
    if (!id) setTerminal("closed")
    focusStudio(root, phone() && id && target === "composer" ? "toggle" : target)
  }

  function switchSpace(id: string) {
    navigate("Threads")
    props.onSpaceChange(id)
  }

  function attach(item: AgentStudioContext) {
    const id = thread().id
    setAttachments((current) => ({
      ...current,
      [id]: [...(current[id] ?? []).filter((entry) => entry.id !== item.id), item],
    }))
    if (!wide()) setWorkbench("closed")
    focusStudio(root, "composer")
  }

  function send(text: string, mode = props.composer.mode) {
    const active = thread()
    const items = context()
    drafts.delete(active.id)
    setAttachments((current) => ({ ...current, [active.id]: [] }))
    if (!active.turns.length && wide()) setWorkbench("open")
    updateQueue(() => props.onSubmit(active.id, text, { ...props.composer, mode, scope: active.scope, context: items }))
  }

  return (
    <div data-slot="agent-studio" ref={root}>
      <div data-sd-agent-shell="" data-view={view()} data-layout={layout()}>
        <Show when={doubleSidebar()}>
          <nav data-sd-agent-rail="" aria-label="Workspace">
            <div data-sd-agent-spaces="" role="group" aria-label="Spaces">
              <For each={props.spaces}>
                {(space) => (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={space.name}
                    title={space.name}
                    aria-pressed={space.id === workspace().space?.id ? "true" : "false"}
                    onClick={() => switchSpace(space.id)}
                  >
                    {space.id === workspace().space?.id ? <Icon name="mark" /> : space.monogram}
                  </Button>
                )}
              </For>
            </div>
            <ViewButtons view={view()} needs={needs().length} navigate={navigate} />
          </nav>
        </Show>
        <Show when={sidebar() !== "closed"}>
          <nav
            data-sd-agent-sidebar=""
            inert={sidebar() === "closing"}
            aria-label={chatting() ? "Project threads" : `${view()} navigation`}
          >
            <div data-sd-agent-space="">
              <Show when={doubleSidebar()}>
                <strong>{workspace().space?.name}</strong>
              </Show>
              <Show when={!doubleSidebar()}>
                <Picker
                  label="Space"
                  value={workspace().space?.id ?? ""}
                  options={props.spaces.map((space) => ({ value: space.id, label: space.name }))}
                  select={switchSpace}
                />
              </Show>
              <Show when={phone()}>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Close sidebar"
                  data-sd-agent-drawer-close=""
                  onClick={closeDrawer}
                >
                  <Icon name="close" />
                </Button>
              </Show>
            </div>
            <Show when={!doubleSidebar()}>
              <ViewButtons view={view()} needs={needs().length} navigate={navigate} />
            </Show>
            <Show when={chatting() || view() === "Fleet"}>
              <Button
                variant="ghost"
                data-sd-agent-new=""
                disabled={!workspace().projects.length}
                onClick={() => switchThread()}
              >
                <Icon name="compose" /> New thread
              </Button>
              <Show when={needs().length}>
                <section data-sd-agent-needs="" aria-label="Needs you">
                  <span data-sd-agent-need="heading">
                    Needs you
                    <AnimatedNumber label="Threads needing attention" value={needs().length} />
                  </span>
                  <For each={needs()} keyed={(item) => item.id}>
                    {(item) => (
                      <Button
                        variant="ghost"
                        data-sd-agent-need={`thread-${item().id}`}
                        aria-label={`Needs you: ${item().title} — ${item().detail}`}
                        onClick={() => switchThread(item().id, item().reason === "approval" ? "approval" : "composer")}
                      >
                        <StatusGlyph status="waiting" />
                        <span data-sd-agent-entry="">
                          <span data-sd-agent-name="">{item().title}</span>
                          <span data-sd-agent-project-name="">
                            {workspace().projects.find((project) => project.id === item().projectId)?.name}
                          </span>
                          <span data-sd-agent-byline="">
                            {item().detail}
                            <span data-sd-agent-time="">{item().updated}</span>
                          </span>
                        </span>
                      </Button>
                    )}
                  </For>
                </section>
              </Show>
              <div data-sd-agent-projects="projects">
                <span>Projects</span>
                <For each={workspace().projects}>
                  {(project) => (
                    <div data-sd-agent-project="">
                      <strong>
                        <Icon name="folder" />
                        {project.name}
                      </strong>
                      <For
                        each={workspace().threads.filter((item) => item.projectId === project.id)}
                        keyed={(item) => item.id}
                      >
                        {(item) => (
                          <ThreadButton
                            thread={item()}
                            selected={item().id === thread()?.id}
                            select={() => switchThread(item().id)}
                          />
                        )}
                      </For>
                    </div>
                  )}
                </For>
              </div>
            </Show>
            <Show when={view() === "Settings"}>
              <div data-sd-agent-links="" role="group" aria-label="Settings">
                <span>Settings</span>
                <For each={studioTabs}>
                  {(category) => (
                    <Button
                      variant="ghost"
                      aria-label={category === "Skills" ? "Skills settings" : category}
                      aria-current={tab() === category ? "page" : undefined}
                      onClick={() => {
                        setTab(category)
                        closeDrawer()
                      }}
                    >
                      <Icon name={category} />
                      {category}
                    </Button>
                  )}
                </For>
              </div>
            </Show>
            <Show when={view() === "Skills" || view() === "Automations"}>
              <div data-sd-agent-links="">
                <span>{view()}</span>
                <For each={filters()}>
                  {(choice) => (
                    <Button
                      variant="ghost"
                      aria-label={choice}
                      aria-current={filter() === choice ? "page" : undefined}
                      onClick={() => {
                        setFilter(choice)
                        closeDrawer()
                      }}
                    >
                      {choice}
                      <span>
                        {view() === "Skills"
                          ? props.skills.filter((skill) => choice === "All" || skill.scope === choice).length
                          : props.automations.filter(
                              (job) => choice === "All" || (job.enabled ? "Active" : "Paused") === choice,
                            ).length}
                      </span>
                    </Button>
                  )}
                </For>
              </div>
            </Show>
          </nav>
        </Show>
        <header data-slot="agent-studio-header" inert={drawer()}>
          <Button
            variant="ghost"
            size="icon"
            data-sd-agent-anchor="toggle"
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
            aria-pressed={sidebar() === "open" ? "true" : "false"}
            onClick={toggleSidebar}
          >
            <Icon name="sidebar" />
          </Button>
          <div data-sd-agent-heading="" data-sd-agent-anchor="title">
            <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="agent-studio-title" title={title()}>
              {title()}
            </Dynamic>
          </div>
          <Show when={chatting() && thread()}>
            {thread().issue && (
              <span data-sd-agent-issue="" data-sd-agent-anchor="issue" title="Linked issue">
                {thread().issue}
              </span>
            )}
            <div data-sd-agent-status="" data-sd-agent-anchor="status" role="status">
              <StatusGlyph status={summary().status} />
              {status()}
            </div>
            {!!thread().agent?.checksTotal && (
              <span data-sd-agent-checks="" title="CI checks">
                <StatusGlyph
                  status={thread().agent!.checksPassed === thread().agent!.checksTotal ? "complete" : "running"}
                />
                {thread().agent!.checksPassed}/{thread().agent!.checksTotal}
              </span>
            )}
            <Button
              ref={terminalButton}
              size="icon"
              variant="ghost"
              aria-label="Terminal"
              title="Terminal"
              aria-pressed={terminal() === "open" ? "true" : "false"}
              onClick={() => toggleStudioPane(root, "terminal", terminal(), setTerminal)}
            >
              <Icon name="terminal" />
            </Button>
            <Button
              ref={diffButton}
              variant="ghost"
              size="sm"
              aria-label="Toggle workbench"
              title="Toggle workbench"
              aria-description={summary().label}
              aria-pressed={workbench() === "open" ? "true" : "false"}
              data-sd-agent-diff=""
              onClick={() => toggleStudioPane(root, "review", workbench(), setWorkbench)}
            >
              <Icon name="diff" />
              <span>Diff</span>
              <Totals summary={summary()} />
            </Button>
            {summary().label === "Committed" ? (
              <Button
                size="sm"
                data-sd-agent-commit=""
                disabled={!!thread().pullRequest}
                onClick={() => props.onOpenPR(thread().id)}
              >
                <Icon name="pull" />
                {thread().pullRequest ? `PR ${thread().pullRequest}` : "Open PR"}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                data-sd-agent-commit=""
                aria-label="Commit"
                title={
                  !kept().length
                    ? "Keep changes to commit"
                    : props.settings.autoReview && summary().pending
                      ? "Review pending changes first"
                      : "Commit kept changes"
                }
                disabled={!kept().length || (props.settings.autoReview && !!summary().pending)}
                onClick={() => props.onCommit(thread().id, kept())}
              >
                <Icon name="Git" />
                <span>Commit</span>
              </Button>
            )}
          </Show>
          {view() === "Fleet" && <span data-sd-agent-space-name="">{workspace().space?.name}</span>}
        </header>
        {view() === "Fleet" && (
          <div data-sd-agent-page="" data-sd-agent-anchor="page" inert={drawer()}>
            <FleetBoard
              compact
              embedded
              tasks={tasks()}
              activeTaskId={thread()?.id}
              onOpenTask={switchThread}
              onMoveTask={props.onMoveTask}
              onCreateTask={
                workspace().projects.length
                  ? (title) => props.onCreateTask(thread()?.projectId ?? workspace().projects[0].id, title)
                  : undefined
              }
              onApproveTask={(id) => {
                const task = workspace().threads.find((item) => item.id === id)
                if (!task) return
                updateQueue(() => {
                  props.onDecisionsChange(id, approveStudioTask(task))
                  props.onMoveTask(id, "done")
                })
              }}
            />
          </div>
        )}
        <Show when={!chatting() && view() !== "Fleet"}>
          <div data-sd-agent-page="" data-sd-agent-anchor="page" inert={drawer()}>
            <div data-sd-agent-content="">
              <div data-sd-agent-page-heading="">
                <Dynamic
                  component={`h${(props.headingLevel ?? 1) + 1}` as "h2" | "h3" | "h4"}
                  data-slot="agent-studio-section"
                >
                  {view() === "Settings" ? tab() : view() === "Skills" ? "Installed skills" : "Scheduled tasks"}
                </Dynamic>
                <Show when={view() === "Automations" && !creating()}>
                  <Button
                    size="sm"
                    disabled={!props.projects.length}
                    onClick={() => {
                      setCreating(true)
                      focusStudio(root, "automation")
                    }}
                  >
                    <Icon name="add" />
                    New automation
                  </Button>
                </Show>
              </div>
              <Show when={view() === "Settings"}>
                <Settings studio={props} tab={tab()} />
              </Show>
              <Show when={view() === "Skills"}>
                <SkillList studio={props} filter={filter()} />
              </Show>
              <Show when={view() === "Automations"}>
                <Show when={creating()}>
                  <NewAutomation
                    studio={props}
                    close={(created) => {
                      setCreating(false)
                      if (created) setFilter("All")
                      focusStudio(root, "create")
                    }}
                  />
                </Show>
                <Automations studio={props} filter={filter()} />
              </Show>
            </div>
          </div>
        </Show>
        {chatting() && !thread() && <p data-sd-agent-empty="">No thread selected</p>}
        <div data-sd-agent-workspace="" inert={drawer()} hidden={!chatting() || !thread()}>
          <Resizable aria-label="Thread layout" data-workbench={workbench()} disabled={workbench() !== "open"}>
            <ResizablePanel minSize="352px">
              <Show when={chatting() && thread()?.id} keyed>
                {(id) => (
                  <div
                    data-sd-agent-chat=""
                    inert={!wide() && workbench() === "open"}
                    data-draft={!turns().length ? "" : undefined}
                  >
                    {turns().length ? (
                      <Conversation>
                        <For each={turns()} keyed={(turn) => turn.id}>
                          {(turn, index) => (
                            <Turn
                              number={index() + 1}
                              turn={turn()}
                              activeBranch={activity()?.worker?.branch}
                              decisions={thread().decisions}
                              review={review}
                            />
                          )}
                        </For>
                        <Show when={activity()}>
                          {(active) => <ThreadActivity clock={clock} activity={active()} />}
                        </Show>
                      </Conversation>
                    ) : (
                      <div data-sd-agent-welcome="" data-sd-agent-anchor="welcome">
                        <Icon name="mark" />
                        <Dynamic
                          component={`h${(props.headingLevel ?? 1) + 1}` as "h2" | "h3" | "h4"}
                          data-slot="agent-studio-prompt"
                        >
                          What should we build?
                        </Dynamic>
                        <div data-sd-agent-starters="">
                          <For each={props.starters}>
                            {(item) => (
                              <Button variant="outline" size="sm" onClick={() => send(item.prompt, item.mode)}>
                                {item.prompt}
                              </Button>
                            )}
                          </For>
                        </div>
                      </div>
                    )}
                    {terminal() !== "closed" && (
                      <Terminal
                        closing={terminal() === "closing"}
                        thread={thread()}
                        close={() => {
                          terminalButton.focus()
                          toggleStudioPane(root, "terminal", terminal(), setTerminal)
                        }}
                      />
                    )}
                    <Composer
                      studio={props}
                      thread={thread()}
                      draft={drafts.get(id)}
                      send={send}
                      attachments={context()}
                      remove={(key) =>
                        setAttachments((current) => ({
                          ...current,
                          [id]: current[id].filter((item) => item.id !== key),
                        }))
                      }
                    />
                  </div>
                )}
              </Show>
            </ResizablePanel>
            <ResizableHandle aria-label="Resize workbench" />
            <ResizablePanel defaultSize={44} minSize="352px">
              <Show when={chatting() && workbench() !== "closed" && thread()?.id} keyed>
                {(_id) => (
                  <Workbench
                    closing={workbench() === "closing"}
                    review={review}
                    studio={props}
                    thread={thread()}
                    pane={pane()}
                    select={setPane}
                    project={workspace().project?.name ?? ""}
                    attach={attach}
                    close={() => {
                      diffButton.focus()
                      toggleStudioPane(root, "review", workbench(), setWorkbench)
                    }}
                  />
                )}
              </Show>
            </ResizablePanel>
          </Resizable>
        </div>
      </div>
    </div>
  )
}
