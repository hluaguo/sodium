import { Dynamic, type JSX } from "@solidjs/web"
import { createMemo, createSignal, onSettled, Show } from "solid-js"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { scrollToSection } from "@/lib/sodium-scroll-spy"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Navbar } from "./navbar"
import { ScheduleNavigator, scheduleProgram } from "./schedule-navigator"
import { SessionAgenda, type AgendaSession, type SessionAgendaProps } from "./session-agenda"
import "./landing-page.css"
import "./event-landing.css"

export type EventLandingProps = {
  brand: string
  logo?: JSX.Element
  title: string
  subtitle: string
  animated?: boolean
  artwork: JSX.Element
  dates: string
  city: string
  introduction: string
  description: string
  program: Omit<SessionAgendaProps, "date" | "saved" | "onSavedChange">
  onCalendar: (sessions: readonly AgendaSession[]) => void
  venue: string
  address: string
  directions: string
  headingLevel?: 1 | 2 | 3
  idPrefix?: string
}

export function EventLanding(props: EventLandingProps) {
  const [paused, setPaused] = createSignal(false)
  let art!: HTMLDivElement
  onSettled(() => observeMotion(art))
  const id = (section: string) => `${props.idPrefix ?? "event"}-${section}`
  const sectionHeading = () => `h${(props.headingLevel ?? 1) + 1}` as "h2" | "h3" | "h4"
  const [date, setDate] = createSignal<string>()
  const program = createMemo(() =>
    scheduleProgram(props.program.sessions, {
      zones: [props.program.timeZone],
      timeZone: props.program.timeZone,
      locale: props.program.locale,
      hour12: props.program.hour12,
    }),
  )
  const [saved, setSaved] = createSignal<readonly string[]>(() => props.program.defaultSaved ?? [])
  const picks = createMemo(() => props.program.sessions.filter((session) => saved().includes(session.id)))
  const calendar = () => (picks().length ? picks() : props.program.sessions)
  return (
    <div data-slot="event-landing" data-sd-landing="">
      <Navbar
        motion="island"
        name={props.brand}
        logo={props.logo}
        href={`#${id("overview")}`}
        items={[
          { id: id("overview"), label: "Overview", href: `#${id("overview")}` },
          { id: id("program"), label: "Program", href: `#${id("program")}` },
          { id: id("visit"), label: "Visit", href: `#${id("visit")}` },
        ]}
        onNavigate={scrollToSection}
      />
      <section id={id("overview")} data-slot="event-landing-hero" aria-labelledby={id("title")}>
        <div
          data-sd-event-poster=""
          ref={art}
          data-sd-landing-art=""
          data-offscreen=""
          data-paused={paused() ? "" : undefined}
          aria-hidden="true"
        >
          {props.artwork}
        </div>
        <Show when={props.animated}>
          <Button
            data-sd-landing-playback=""
            size="icon"
            variant="ghost"
            aria-label={paused() ? "Play animation" : "Pause animation"}
            onClick={() => setPaused((value) => !value)}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={paused() ? "M4 2.5 13 8 4 13.5Z" : "M4 3h2.5v10H4zM9.5 3H12v10H9.5z"} />
            </svg>
          </Button>
        </Show>
        <div data-sd-event-name="" data-sd-landing-inner="">
          <Dynamic
            component={`h${props.headingLevel ?? 1}` as const}
            data-slot="event-landing-title"
            data-sd-landing-title=""
            id={id("title")}
          >
            {props.title}
          </Dynamic>
          <p>{props.subtitle}</p>
        </div>
        <div data-sd-event-meta="">
          <div>
            <strong>{props.dates}</strong>
            <span>{props.city}</span>
          </div>
          <Button size="lg" onClick={() => scrollToSection(id("program"))}>
            View program
            <svg
              data-sd-button-arrow=""
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path data-sd-arrow-stem="" d="M3.5 8h8" />
              <path data-sd-arrow-head="" d="M8 4.5 11.5 8 8 11.5" />
            </svg>
          </Button>
        </div>
      </section>
      <section
        id={id("program")}
        data-slot="event-landing-program"
        data-sd-landing-inner=""
        aria-labelledby={id("intro")}
      >
        <div data-sd-event-intro="">
          <Dynamic
            component={sectionHeading()}
            data-slot="event-landing-heading"
            data-sd-landing-heading=""
            id={id("intro")}
          >
            {props.introduction}
          </Dynamic>
          <p data-sd-landing-copy="">{props.description}</p>
          <Button variant="outline" disabled={!calendar().length} onClick={() => props.onCalendar(calendar())}>
            {picks().length ? `Download saved calendar (${picks().length})` : "Download full calendar"}
          </Button>
          <ScheduleNavigator
            program={program()}
            date={date()}
            saved={saved()}
            onDateChange={setDate}
            headingLevel={props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2}
          />
        </div>
        <SessionAgenda {...props.program} date={date()} saved={saved()} onSavedChange={setSaved} />
      </section>
      <section id={id("visit")} data-slot="event-landing-visit" aria-labelledby={id("venue")}>
        <div data-sd-landing-inner="">
          <Dynamic
            component={sectionHeading()}
            data-slot="event-landing-heading"
            data-sd-landing-heading=""
            id={id("venue")}
          >
            {props.venue}
          </Dynamic>
          <div>
            <div data-sd-event-address="">
              {props.address}
              <CopyButton text={props.address} label="Copy address" variant="ghost" size="icon" />
            </div>
            <p data-sd-landing-copy="">{props.directions}</p>
          </div>
        </div>
      </section>
      <footer data-sd-landing-footer="" data-sd-landing-inner="">
        {props.brand}
        <Button variant="ghost" onClick={() => scrollToSection(id("overview"))}>
          Back to top ↑
        </Button>
      </footer>
    </div>
  )
}
