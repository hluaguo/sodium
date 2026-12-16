import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { resetMediaTilt, tiltMedia } from "@/lib/sodium-media-link"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import {
  portfolioFeatures,
  portfolioLedgers,
  portfolioSections,
  portfolioStudy,
  type PortfolioContent,
} from "@/lib/sodium-portfolio"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog"
import { LocalTime } from "./local-time"
import { Navbar, type NavbarProps } from "./navbar"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { StatusIndicator } from "./status-indicator"
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "./timeline"
import { WorkGrid } from "./work-grid"
import "./portfolio.css"

export type {
  PortfolioEntry,
  PortfolioMetric,
  PortfolioProfile,
  PortfolioProject,
  PortfolioRole,
  PortfolioSectionLabels,
} from "@/lib/sodium-portfolio"
export type PortfolioProps = PortfolioContent & {
  status?: NavbarProps["status"]
  time?: NavbarProps["time"]
  theme?: NavbarProps["theme"]
}

function FeaturedWork(props: { projects: ReturnType<typeof portfolioFeatures>; inspect: (event: MouseEvent) => void }) {
  const [selected, setSelected] = createSignal("")
  const index = () =>
    Math.max(
      0,
      props.projects.findIndex((project) => project.id === selected()),
    )
  const current = () => props.projects[index()]
  return (
    <div
      data-slot="portfolio-stage"
      role="group"
      aria-label="Featured work"
      onPointerMove={tiltMedia}
      onPointerLeave={resetMediaTilt}
      onPointerCancel={resetMediaTilt}
    >
      <div data-sd-portfolio-scene="" aria-hidden="true">
        <For each={props.projects}>
          {(project, position) => (
            <div
              data-sd-portfolio-plate={position() === index() ? "active" : position() < index() ? "previous" : "next"}
            >
              <For each={project.planes}>{(src) => <img src={src} alt="" />}</For>
            </div>
          )}
        </For>
        <div data-sd-portfolio-frame="">
          <span>Fig. 0{index() + 1}</span>
          <span>{current().meta}</span>
        </div>
      </div>
      <a
        data-sd-portfolio-inspect=""
        data-project={current().id}
        href={current().href}
        aria-haspopup={current().caseStudy ? "dialog" : undefined}
        onClick={props.inspect}
      >
        <span aria-live="polite">{current().title}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M3 13 13 3M3 3h10v10" />
        </svg>
      </a>
      <Show when={props.projects.length > 1}>
        <SegmentedControl
          aria-label="Featured project"
          value={current().id}
          onValueChange={(id) => id && setSelected(id)}
        >
          <For each={props.projects}>
            {(project, position) => (
              <SegmentedControlItem value={project.id} aria-label={project.title}>
                0{position() + 1}
              </SegmentedControlItem>
            )}
          </For>
        </SegmentedControl>
      </Show>
    </div>
  )
}

export function Portfolio(props: PortfolioProps) {
  const sectionLevel = () => (props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2)
  const sections = createMemo(() => portfolioSections(props.idPrefix, props.labels))
  const section = (key: string) => sections().find((item) => item.key === key)!
  const features = createMemo(() => portfolioFeatures(props.projects, props.featured))
  const ledgers = createMemo(() => portfolioLedgers(props.capabilities, props.recognition))
  const [active, setActive] = createSignal(() => sections()[0].id)
  const [detail, setDetail] = createSignal<ReturnType<typeof portfolioStudy>>(undefined)
  const video = () => {
    const media = detail()?.project.media
    return media?.kind === "video" && media
  }
  const [open, setOpen] = createSignal(false)
  const inspect = (event: MouseEvent) => {
    const next = portfolioStudy(event, props.projects)
    if (!next) return
    setDetail(next)
    setOpen(true)
  }
  let root!: HTMLDivElement
  onSettled(() =>
    scrollSpy(
      sections().map((item) => item.id),
      setActive,
      { document: root.ownerDocument },
    ),
  )
  const go = (target: string) => {
    setActive(target)
    scrollToSection(target, { document: root.ownerDocument })
  }
  return (
    <div ref={root} data-slot="portfolio">
      <Navbar
        name={props.profile.name}
        href={`#${section("intro").id}`}
        avatar={props.profile.avatar}
        items={sections()
          .filter((item) => item.key !== "intro")
          .map((item) => ({ id: item.id, label: item.label, href: `#${item.id}` }))}
        current={active()}
        onNavigate={go}
        status={props.status}
        time={props.time}
        theme={props.theme ?? true}
        motion="pill"
      />
      <div data-slot="portfolio-main">
        <section id={section("intro").id} data-slot="portfolio-intro" aria-labelledby={`${section("intro").id}-title`}>
          <div data-sd-portfolio-bio="">
            <Dynamic
              component={`h${props.headingLevel ?? 1}` as const}
              data-slot="portfolio-title"
              id={`${section("intro").id}-title`}
            >
              {props.profile.name}
            </Dynamic>
            <p data-sd-portfolio-role="">{props.profile.role}</p>
            <For each={props.profile.bio}>{(paragraph) => <p>{paragraph}</p>}</For>
            <Show when={props.profile.disciplines?.length}>
              <ul data-sd-portfolio-disciplines="">
                <For each={props.profile.disciplines}>{(label) => <li>{label}</li>}</For>
              </ul>
            </Show>
            <div data-sd-portfolio-actions="">
              <Button size="lg" onClick={() => go(section("work").id)}>
                View work
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                  <path d="M8 2v12m-5-5 5 5 5-5" />
                </svg>
              </Button>
              <Show when={props.profile.email}>
                {(email) => (
                  <span data-sd-portfolio-email="">
                    <a href={`mailto:${email()}`}>{email()}</a>
                    <CopyButton text={email()} label="Copy email" variant="ghost" size="icon" />
                  </span>
                )}
              </Show>
            </div>
          </div>
          <Show when={features().length}>
            <FeaturedWork projects={features()} inspect={inspect} />
          </Show>
        </section>
        <Show when={props.metrics?.length}>
          <dl data-slot="portfolio-metrics">
            <For each={props.metrics}>
              {(metric) => (
                <div>
                  <dt>{metric.label}</dt>
                  <dd>
                    <AnimatedNumber value={metric.value} suffix={metric.suffix} label={metric.label} />
                  </dd>
                </div>
              )}
            </For>
          </dl>
        </Show>
        <section id={section("work").id} onClick={inspect}>
          <WorkGrid headingLevel={sectionLevel()} projects={props.projects} title={section("work").label} />
        </section>
        <section
          id={section("experience").id}
          data-slot="portfolio-practice"
          aria-labelledby={`${section("experience").id}-title`}
        >
          <div>
            <Dynamic
              component={`h${sectionLevel()}` as const}
              data-slot="portfolio-heading"
              id={`${section("experience").id}-title`}
            >
              {section("experience").label}
            </Dynamic>
            <Timeline aria-label={section("experience").label}>
              <For each={props.experience}>
                {(role, index) => (
                  <TimelineItem value={role.id} status={role.current ? "current" : "complete"}>
                    <TimelineMarker />
                    <Show when={index() < props.experience.length - 1}>
                      <TimelineConnector />
                    </Show>
                    <TimelineTitle>
                      {role.org} <span data-sd-portfolio-muted="">· {role.role}</span>
                    </TimelineTitle>
                    <TimelineTime>{role.period}</TimelineTime>
                    <Show when={role.summary}>
                      <TimelineDescription>{role.summary}</TimelineDescription>
                    </Show>
                  </TimelineItem>
                )}
              </For>
            </Timeline>
          </div>
          <Show when={ledgers().length}>
            <div data-sd-portfolio-ledgers="">
              <For each={ledgers()}>
                {(group) => (
                  <div>
                    <Dynamic component={`h${sectionLevel()}` as const} data-slot="portfolio-heading">
                      {group.label}
                    </Dynamic>
                    <ul data-slot="portfolio-ledger">
                      <For each={group.entries}>
                        {(entry) => (
                          <li>
                            <span>{entry.title}</span>
                            <span data-sd-portfolio-muted="">{entry.detail}</span>
                            <Show when={entry.year}>
                              <span data-sd-portfolio-year="">{entry.year}</span>
                            </Show>
                          </li>
                        )}
                      </For>
                    </ul>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </section>
        <section
          id={section("contact").id}
          data-slot="portfolio-contact"
          aria-labelledby={`${section("contact").id}-title`}
        >
          <Dynamic
            component={`h${sectionLevel()}` as const}
            data-slot="portfolio-heading"
            id={`${section("contact").id}-title`}
          >
            {section("contact").label}
          </Dynamic>
          <Show when={props.profile.email}>
            {(email) => (
              <p data-sd-portfolio-email="">
                <a href={`mailto:${email()}`}>{email()}</a>
                <CopyButton text={email()} label="Copy contact email" variant="ghost" size="icon" />
              </p>
            )}
          </Show>
          <footer data-sd-portfolio-colophon="">
            <Show when={props.profile.links?.length}>
              <ul data-sd-portfolio-links="">
                <For each={props.profile.links}>
                  {(link) => (
                    <li>
                      <a href={link.href}>
                        {link.label}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
            <Show when={props.time}>
              {(time) => <LocalTime timeZone={time().timeZone} city={time().city} offset="always" />}
            </Show>
            <Show when={props.status}>
              {(status) => <StatusIndicator status={status().status ?? "success"} label={status().label} />}
            </Show>
          </footer>
        </section>
      </div>
      <Dialog open={open()} onOpenChange={setOpen}>
        <DialogContent data-sd-portfolio-study="" initialFocus="content" finalFocus={() => detail()?.link}>
          <Show when={detail()}>
            {(data) => (
              <>
                <DialogHeader>
                  <DialogTitle>{data().project.title}</DialogTitle>
                  <span data-sd-portfolio-muted="">
                    {data().study.role} · {data().study.year}
                  </span>
                </DialogHeader>
                <Show when={video()} fallback={<img src={data().project.media.src} alt={data().project.media.alt} />}>
                  {(media) => (
                    <video controls playsinline src={media().src} poster={media().poster} aria-label={media().alt} />
                  )}
                </Show>
                <div data-sd-portfolio-notes="">
                  <strong>{data().study.impact}</strong>
                  <DialogDescription>{data().study.notes}</DialogDescription>
                </div>
              </>
            )}
          </Show>
        </DialogContent>
      </Dialog>
    </div>
  )
}
