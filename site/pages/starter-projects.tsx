import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { downloadText } from "@/lib/sodium-download-text"
import { FRAMEWORK_INFO, TOKEN_SYSTEM_INFO } from "../lib/catalog"
import { CopyButton } from "../lib/copy"
import { ToolIcon } from "../lib/icons"
import { isTyping } from "../lib/keys"
import { starterLink, type Starter } from "../lib/starter"
import {
  parseProject,
  projectConfig,
  projectFilename,
  projectName,
  projectNameLimit,
  projectStarter,
  type Project,
} from "../lib/starter-config"
import "./starter-projects.css"

const key = "sodium:projects"
let temporary: Project[] | undefined

function readProjects() {
  if (temporary) return temporary
  try {
    const list: unknown = JSON.parse(localStorage.getItem(key) ?? "[]")
    if (Array.isArray(list)) return list.map(parseProject).filter((p): p is Project => !!p)
  } catch {
    temporary = []
  }
  return []
}

function uniqueName(name: string, projects: Project[]) {
  const taken = new Set(projects.map((p) => p.name.toLowerCase()))
  let next = name.slice(0, projectNameLimit)
  for (let i = 2; taken.has(next.toLowerCase()); i++) {
    const suffix = " " + i
    next = name.slice(0, projectNameLimit - suffix.length).trimEnd() + suffix
  }
  return next
}

function ProjectLayout(props: { starter: Starter }) {
  return (
    <span class="projects-sketch" aria-hidden="true" data-page={props.starter.page ? "" : undefined}>
      <For each={props.starter.items.slice(0, 4)}>
        {(id) => <span style={{ "grid-column": "span " + (props.starter.page?.widths[id] ?? 12) / 2 }} />}
      </For>
    </span>
  )
}

export default function StarterProjects(props: { starter: Starter; onOpen: (starter: Starter, name: string) => void }) {
  const [projects, setProjects] = createSignal(readProjects)
  const [volatile, setVolatile] = createSignal(!!temporary)
  const [prior, setPrior] = createSignal<Project[]>()
  const [status, setStatus] = createSignal("")
  const [error, setError] = createSignal("")
  const [expanded, setExpanded] = createSignal<Project>()
  const [rename, setRename] = createSignal("")
  const [name, setName] = createSignal(() => uniqueName(projectName(props.starter), projects()))
  const current = createMemo(() => starterLink(props.starter))
  const entries = createMemo(() => projects().map((project) => ({ project, starter: projectStarter(project) })))
  const available = (value: string, except?: Project) =>
    !!value.trim() && !projects().some((p) => p !== except && p.name.toLowerCase() === value.trim().toLowerCase())
  let feedback!: HTMLParagraphElement
  let file!: HTMLInputElement
  let list: HTMLUListElement | undefined
  let ticket = 0
  const write = (next: Project[], message: string, undo = false) => {
    setPrior(undo ? undefined : projects())
    setProjects(next)
    setExpanded(undefined)
    setStatus(message)
    setError("")
    try {
      localStorage.setItem(key, JSON.stringify(next))
      temporary = undefined
    } catch {
      temporary = next
    }
    setVolatile(!!temporary)
    feedback.focus({ preventScroll: true })
    if (list) list.scrollTop = 0
  }
  const undo = () => {
    const last = prior()
    if (last) write(last, "Change undone", true)
  }
  const save = () => {
    if (!props.starter.items.length || !available(name())) return
    const project = projectConfig(props.starter, name())
    const next = [project, ...projects()]
    write(next, "Saved “" + project.name + "”")
    setName(uniqueName(project.name, next))
  }
  const except = (project: Project) => projects().filter((p) => p !== project)
  const importFile = async (source?: File) => {
    if (!source) return
    const id = ++ticket
    setError("")
    if (source.size > 65536) {
      setError("Choose a project JSON file under 64 KB.")
      return
    }
    let project: Project | undefined
    try {
      project = parseProject(JSON.parse(await source.text()))
    } catch {}
    if (id !== ticket) return
    if (!project) {
      setError("Choose a valid Sodium project file with available examples.")
      return
    }
    project.name = uniqueName(project.name, projects())
    write([project, ...projects()], "Imported “" + project.name + "”")
  }
  onSettled(() => {
    const sync = (event: StorageEvent) => {
      if (temporary || (event.key !== key && event.key !== null)) return
      setProjects(readProjects())
      setPrior(undefined)
      setExpanded(undefined)
      setStatus("Projects updated in another tab")
    }
    window.addEventListener("storage", sync)
    return () => {
      ticket++
      window.removeEventListener("storage", sync)
    }
  })
  return (
    <div
      class="projects-library"
      onKeyDown={(event) => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "z")
          return
        if (!prior() || isTyping(event.target)) return
        event.preventDefault()
        undo()
      }}
      onDragOver={(event) => {
        if (event.dataTransfer?.types.includes("Files")) event.preventDefault()
      }}
      onDrop={(event) => {
        if (!event.dataTransfer?.types.includes("Files")) return
        event.preventDefault()
        if (event.dataTransfer.files.length === 1) void importFile(event.dataTransfer.files[0])
        else setError("Drop one project file at a time.")
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <Input
          aria-label="Project name"
          placeholder="Project name"
          maxlength={projectNameLimit}
          value={name()}
          onValueChange={setName}
        />
        <Button type="submit" disabled={!props.starter.items.length || !available(name())}>
          Save
        </Button>
      </form>
      <Show when={!available(name()) && name().trim()}>
        <p>Name already in use.</p>
      </Show>
      <Show when={volatile()}>
        <p role="alert">Storage is unavailable. Export any projects you want to keep before reloading.</p>
      </Show>
      <Show
        when={entries().length}
        fallback={
          <p class="projects-empty">
            Drop <code>sodium.project.json</code> here
          </p>
        }
      >
        <ul ref={list} aria-label="Saved projects">
          <For each={entries()}>
            {({ project, starter }) => (
              <li>
                <div class="projects-row">
                  <button
                    type="button"
                    class="projects-open"
                    aria-label={"Open " + project.name}
                    aria-current={project.href === current() ? "true" : undefined}
                    onClick={() => props.onOpen(starter, project.name)}
                  >
                    <ProjectLayout starter={starter} />
                    <span>
                      <strong>{project.name}</strong>
                      <span>
                        {starter.items.length} {starter.items.length === 1 ? "example" : "examples"} ·{" "}
                        {FRAMEWORK_INFO[starter.framework].label} · {TOKEN_SYSTEM_INFO[starter.tokens].label}
                      </span>
                    </span>
                    <Show when={project.href === current()}>
                      <ToolIcon name="check" />
                    </Show>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Manage"
                    aria-label={"Manage " + project.name}
                    aria-expanded={expanded() === project ? "true" : "false"}
                    onClick={() => {
                      setRename(project.name)
                      setExpanded(expanded() === project ? undefined : project)
                    }}
                  >
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <circle cx="3" cy="8" r="1.25" />
                      <circle cx="8" cy="8" r="1.25" />
                      <circle cx="13" cy="8" r="1.25" />
                    </svg>
                  </Button>
                </div>
                <Show when={expanded() === project}>
                  <div class="projects-edit">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (!available(rename(), project) || rename().trim() === project.name) return
                        write([{ ...project, name: rename().trim() }, ...except(project)], "Project renamed")
                      }}
                    >
                      <Input
                        aria-label="New project name"
                        maxlength={projectNameLimit}
                        value={rename()}
                        onValueChange={setRename}
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={!available(rename(), project) || rename().trim() === project.name}
                      >
                        Rename
                      </Button>
                    </form>
                    <div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Replace with current"
                        title="Replace with current project"
                        disabled={!props.starter.items.length || project.href === current()}
                        onClick={() =>
                          write(
                            [projectConfig(props.starter, project.name), ...except(project)],
                            "Updated “" + project.name + "”",
                          )
                        }
                      >
                        Update
                      </Button>
                      <CopyButton ariaLabel="Copy link" size="icon" text={() => location.origin + project.href} />
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Export JSON"
                        aria-label="Export JSON"
                        onClick={() =>
                          downloadText(projectFilename, JSON.stringify(project, null, 2) + "\n", "application/json")
                        }
                      >
                        <ToolIcon name="download" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete"
                        aria-label="Delete"
                        onClick={() => write(except(project), "Deleted “" + project.name + "”")}
                      >
                        <ToolIcon name="trash" />
                      </Button>
                    </div>
                  </div>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={error()}>
        <p role="alert">{error()}</p>
      </Show>
      <footer>
        <input
          type="file"
          hidden
          accept=".json,application/json"
          ref={file}
          onChange={(event) => {
            void importFile(event.currentTarget.files?.[0])
            event.currentTarget.value = ""
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          aria-label="Import JSON"
          title="Import sodium.project.json"
          onClick={() => file.click()}
        >
          <ToolIcon name="upload" /> Import
        </Button>
        <p class="sr-only" role="status" ref={feedback} tabindex={-1}>
          {status()}
        </p>
        <Show when={prior()}>
          <Button variant="ghost" size="sm" onClick={undo}>
            <ToolIcon name="undo" />
            Undo
          </Button>
        </Show>
      </footer>
    </div>
  )
}
