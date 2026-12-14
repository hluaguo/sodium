"use client"
import { useEffect, useRef, useState } from "react"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import {
  portfolioSections,
  type PortfolioProfile,
  type PortfolioRole,
  type PortfolioSectionLabels,
} from "@/lib/sodium-portfolio"
import { CopyButton } from "./copy-button"
import { LocalTime } from "./local-time"
import { Navbar, type NavbarProps } from "./navbar"
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "./timeline"
import { WorkGrid, type WorkGridProject } from "./work-grid"
import "./portfolio.css"

export type { PortfolioProfile, PortfolioRole, PortfolioSectionLabels } from "@/lib/sodium-portfolio"
export type PortfolioProps = {
  headingLevel?: 1 | 2 | 3
  profile: PortfolioProfile
  projects: WorkGridProject[]
  experience: PortfolioRole[]
  status?: NavbarProps["status"]
  time?: NavbarProps["time"]
  theme?: NavbarProps["theme"]
  labels?: PortfolioSectionLabels
  idPrefix?: string
}

export function Portfolio(props: PortfolioProps) {
  const Heading = `h${props.headingLevel ?? 1}` as const
  const sectionLevel = props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2
  const SectionHeading = `h${sectionLevel}` as const
  const sections = portfolioSections(props.idPrefix, props.labels)
  const section = (key: string) => sections.find((item) => item.key === key)!
  const [active, setActive] = useState(sections[0].id)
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
      />
      <div data-slot="portfolio-main">
        <section id={intro} data-slot="portfolio-intro" aria-labelledby={`${intro}-title`}>
          <Heading data-slot="portfolio-title" id={`${intro}-title`}>
            {props.profile.name}
          </Heading>
          <p data-sd-portfolio-role="">{props.profile.role}</p>
          {props.profile.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
        <section id={section("work").id}>
          <WorkGrid headingLevel={sectionLevel} projects={props.projects} title={section("work").label} />
        </section>
        <section id={experience.id} aria-labelledby={`${experience.id}-title`}>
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
        </section>
        <section id={contact.id} data-slot="portfolio-contact" aria-labelledby={`${contact.id}-title`}>
          <SectionHeading data-slot="portfolio-heading" id={`${contact.id}-title`}>
            {contact.label}
          </SectionHeading>
          {props.profile.email && (
            <p data-sd-portfolio-email="">
              <a href={`mailto:${props.profile.email}`}>{props.profile.email}</a>
              <CopyButton text={props.profile.email} label="Copy email" variant="ghost" size="icon" />
            </p>
          )}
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
        </section>
      </div>
    </div>
  )
}
