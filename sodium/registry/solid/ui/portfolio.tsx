import { Dynamic } from "@solidjs/web"
import { createSignal, For, onSettled, Show } from "solid-js"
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
  const sectionLevel = () => (props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2)
  const sections = () => portfolioSections(props.idPrefix, props.labels)
  const section = (key: string) => sections().find((item) => item.key === key)!
  const [active, setActive] = createSignal(() => sections()[0].id)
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
      />
      <div data-slot="portfolio-main">
        <section id={section("intro").id} data-slot="portfolio-intro" aria-labelledby={`${section("intro").id}-title`}>
          <Dynamic
            component={`h${props.headingLevel ?? 1}` as const}
            data-slot="portfolio-title"
            id={`${section("intro").id}-title`}
          >
            {props.profile.name}
          </Dynamic>
          <p data-sd-portfolio-role="">{props.profile.role}</p>
          <For each={props.profile.bio}>{(paragraph) => <p>{paragraph}</p>}</For>
        </section>
        <section id={section("work").id}>
          <WorkGrid headingLevel={sectionLevel()} projects={props.projects} title={section("work").label} />
        </section>
        <section id={section("experience").id} aria-labelledby={`${section("experience").id}-title`}>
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
                <CopyButton text={email()} label="Copy email" variant="ghost" size="icon" />
              </p>
            )}
          </Show>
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
        </section>
      </div>
    </div>
  )
}
