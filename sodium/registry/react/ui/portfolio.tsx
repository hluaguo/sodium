"use client"
import { useEffect, useRef, useState, type MouseEvent } from "react"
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
  const [selected, setSelected] = useState("")
  const index = Math.max(
    0,
    props.projects.findIndex((project) => project.id === selected),
  )
  const current = props.projects[index]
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
        {props.projects.map((project, position) => (
          <div
            key={project.id}
            data-sd-portfolio-plate={position === index ? "active" : position < index ? "previous" : "next"}
          >
            {project.planes.map((src, plane) => (
              <img key={plane} src={src} alt="" />
            ))}
          </div>
        ))}
        <div data-sd-portfolio-frame="">
          <span>Fig. 0{index + 1}</span>
          <span>{current.meta}</span>
        </div>
      </div>
      <a
        data-sd-portfolio-inspect=""
        data-project={current.id}
        href={current.href}
        aria-haspopup={current.caseStudy ? "dialog" : undefined}
        onClick={props.inspect}
      >
        <span aria-live="polite">{current.title}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M3 13 13 3M3 3h10v10" />
        </svg>
      </a>
      {props.projects.length > 1 && (
        <SegmentedControl
          aria-label="Featured project"
          value={current.id}
          onValueChange={(id) => id && setSelected(id)}
        >
          {props.projects.map((project, position) => (
            <SegmentedControlItem key={project.id} value={project.id} aria-label={project.title}>
              0{position + 1}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      )}
    </div>
  )
}

export function Portfolio(props: PortfolioProps) {
  const Heading = `h${props.headingLevel ?? 1}` as const
  const sectionLevel = props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2
  const SectionHeading = `h${sectionLevel}` as const
  const sections = portfolioSections(props.idPrefix, props.labels)
  const section = (key: string) => sections.find((item) => item.key === key)!
  const features = portfolioFeatures(props.projects, props.featured)
  const ledgers = portfolioLedgers(props.capabilities, props.recognition)
  const [active, setActive] = useState(sections[0].id)
  const [detail, setDetail] = useState<ReturnType<typeof portfolioStudy>>()
  const [open, setOpen] = useState(false)
  const inspect = (event: MouseEvent) => {
    const next = portfolioStudy(event, props.projects)
    if (!next) return
    setDetail(next)
    setOpen(true)
  }
  const root = useRef<HTMLDivElement>(null)
  const ids = sections.map((item) => item.id).join(" ")
  useEffect(() => {
    const el = root.current
    return el ? scrollSpy(ids.split(" "), setActive, { document: el.ownerDocument }) : undefined
  }, [ids])
  const go = (target: string) => {
    setActive(target)
    scrollToSection(target, { document: root.current?.ownerDocument })
  }
  const intro = section("intro").id
  const experience = section("experience")
  const contact = section("contact")
  return (
    <div ref={root} data-slot="portfolio">
      <Navbar
        name={props.profile.name}
        href={`#${intro}`}
        avatar={props.profile.avatar}
        items={sections
          .filter((item) => item.key !== "intro")
          .map((item) => ({ id: item.id, label: item.label, href: `#${item.id}` }))}
        current={active}
        onNavigate={go}
        status={props.status}
        time={props.time}
        theme={props.theme ?? true}
        motion="pill"
      />
      <div data-slot="portfolio-main">
        <section id={intro} data-slot="portfolio-intro" aria-labelledby={`${intro}-title`}>
          <div data-sd-portfolio-bio="">
            <Heading data-slot="portfolio-title" id={`${intro}-title`}>
              {props.profile.name}
            </Heading>
            <p data-sd-portfolio-role="">{props.profile.role}</p>
            {props.profile.bio.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {!!props.profile.disciplines?.length && (
              <ul data-sd-portfolio-disciplines="">
                {props.profile.disciplines.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            )}
            <div data-sd-portfolio-actions="">
              <Button size="lg" onClick={() => go(section("work").id)}>
                View work
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M8 2v12m-5-5 5 5 5-5" />
                </svg>
              </Button>
              {props.profile.email && (
                <span data-sd-portfolio-email="">
                  <a href={`mailto:${props.profile.email}`}>{props.profile.email}</a>
                  <CopyButton text={props.profile.email} label="Copy email" variant="ghost" size="icon" />
                </span>
              )}
            </div>
          </div>
          {!!features.length && <FeaturedWork projects={features} inspect={inspect} />}
        </section>
        {!!props.metrics?.length && (
          <dl data-slot="portfolio-metrics">
            {props.metrics.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>
                  <AnimatedNumber value={metric.value} suffix={metric.suffix} label={metric.label} />
                </dd>
              </div>
            ))}
          </dl>
        )}
        <section id={section("work").id} onClick={inspect}>
          <WorkGrid headingLevel={sectionLevel} projects={props.projects} title={section("work").label} />
        </section>
        <section id={experience.id} data-slot="portfolio-practice" aria-labelledby={`${experience.id}-title`}>
          <div>
            <SectionHeading data-slot="portfolio-heading" id={`${experience.id}-title`}>
              {experience.label}
            </SectionHeading>
            <Timeline aria-label={experience.label}>
              {props.experience.map((role, index) => (
                <TimelineItem key={role.id} value={role.id} status={role.current ? "current" : "complete"}>
                  <TimelineMarker />
                  {index < props.experience.length - 1 && <TimelineConnector />}
                  <TimelineTitle>
                    {role.org} <span data-sd-portfolio-muted="">· {role.role}</span>
                  </TimelineTitle>
                  <TimelineTime>{role.period}</TimelineTime>
                  {role.summary && <TimelineDescription>{role.summary}</TimelineDescription>}
                </TimelineItem>
              ))}
            </Timeline>
          </div>
          {!!ledgers.length && (
            <div data-sd-portfolio-ledgers="">
              {ledgers.map((group) => (
                <div key={group.label}>
                  <SectionHeading data-slot="portfolio-heading">{group.label}</SectionHeading>
                  <ul data-slot="portfolio-ledger">
                    {group.entries.map((entry) => (
                      <li key={entry.title}>
                        <span>{entry.title}</span>
                        <span data-sd-portfolio-muted="">{entry.detail}</span>
                        {entry.year && <span data-sd-portfolio-year="">{entry.year}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
        <section id={contact.id} data-slot="portfolio-contact" aria-labelledby={`${contact.id}-title`}>
          <SectionHeading data-slot="portfolio-heading" id={`${contact.id}-title`}>
            {contact.label}
          </SectionHeading>
          {props.profile.email && (
            <p data-sd-portfolio-email="">
              <a href={`mailto:${props.profile.email}`}>{props.profile.email}</a>
              <CopyButton text={props.profile.email} label="Copy contact email" variant="ghost" size="icon" />
            </p>
          )}
          <footer data-sd-portfolio-colophon="">
            {!!props.profile.links?.length && (
              <ul data-sd-portfolio-links="">
                {props.profile.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>
                      {link.label}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {props.time && <LocalTime timeZone={props.time.timeZone} city={props.time.city} offset="always" />}
            {props.status && <StatusIndicator status={props.status.status ?? "success"} label={props.status.label} />}
          </footer>
        </section>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-sd-portfolio-study="" initialFocus="content" finalFocus={() => detail?.link}>
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{detail.project.title}</DialogTitle>
                <span data-sd-portfolio-muted="">
                  {detail.study.role} · {detail.study.year}
                </span>
              </DialogHeader>
              {detail.project.media.kind === "video" ? (
                <video
                  controls
                  playsInline
                  src={detail.project.media.src}
                  poster={detail.project.media.poster}
                  aria-label={detail.project.media.alt}
                />
              ) : (
                <img src={detail.project.media.src} alt={detail.project.media.alt} />
              )}
              <div data-sd-portfolio-notes="">
                <strong>{detail.study.impact}</strong>
                <DialogDescription>{detail.study.notes}</DialogDescription>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
