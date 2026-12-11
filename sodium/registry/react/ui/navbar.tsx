"use client"
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@ui-sdk/react/navigation-menu"
import {
  currentKind,
  initials,
  isSection,
  measureIsland,
  navigateWith,
  panelScale,
  placePill,
  sectionHasCurrent,
  watchNavbarScroll,
  type NavbarAction,
  type NavbarItem,
  type NavbarLink,
  type NavbarMotion,
  type NavbarSection,
} from "@/lib/sodium-navbar"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { buttonAttrs } from "./button"
import { LocalTime } from "./local-time"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"
import { StatusIndicator, type Status } from "./status-indicator"
import { ThemeSwitch } from "./theme-switch"
import "./navbar.css"

export type { NavbarAction, NavbarItem, NavbarLink, NavbarMotion, NavbarSection } from "@/lib/sodium-navbar"
export type NavbarProps = {
  /** The site or product name, shown beside the logo or avatar. */
  name: string
  /** Where the name links to. Default "/". */
  href?: string
  /** A mark drawn before the name. */
  logo?: ReactNode
  /** A portrait drawn before the name, for a personal site. */
  avatar?: { src: string; alt?: string }
  /** Links, and sections whose links open from one trigger. */
  items: NavbarItem[]
  /** Id of the link for the current page or section. */
  current?: string
  /** Handle a plain click on a link, for example to scroll to a section or route on the client. */
  onNavigate?: (id: string) => void
  /** Button-styled links at the end of the bar, like "Sign in" and "Get started". */
  actions?: NavbarAction[]
  /** Availability, like { label: "Available for work", status: "success" }. */
  status?: { label: string; status?: Status }
  /** Local time shown beside the status. */
  time?: { timeZone: string; city?: string }
  /** Show the theme switch. Pass an object to set its storage key. Default false. */
  theme?: boolean | { storageKey?: string | null }
  /** How the bar moves: glide a pill, expand into a panel, float as an island, or hide on scroll. Default "none". */
  motion?: NavbarMotion
  /** Accessible name of the navigation. Default "Site". */
  label?: string
}

const Chevron = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m4 6 4 4 4-4" />
  </svg>
)

/** A site's top bar: brand, links and sections, actions and presence. Folds into a menu when narrow. */
export function Navbar(props: NavbarProps) {
  const [open, setOpen] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const root = useRef<HTMLElement>(null)
  const nav = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const cap = useRef<HTMLElement>(null)
  const pill = useRef<HTMLDivElement>(null)
  const pillCap = useRef<HTMLElement>(null)
  const hovered = useRef<HTMLElement | null>(null)
  const heights = useRef(new Map<string, number>())
  const panels = useRef<ResizeObserver | null>(null)
  const openRef = useRef(open)
  openRef.current = open
  const motion = props.motion ?? "none"

  /** The pill rests on the hovered item, then the open section, then the current link. */
  const syncPill = () => {
    if (!nav.current || !pill.current || !pillCap.current) return
    const target =
      hovered.current ??
      nav.current.querySelector<HTMLElement>("[data-sd-hover-item]:has(> [data-open])") ??
      nav.current.querySelector<HTMLElement>("[data-sd-hover-item]:has(> [aria-current], > [data-current-section])")
    placePill(nav.current, pill.current, pillCap.current, target)
  }
  const syncPillRef = useRef(syncPill)
  syncPillRef.current = syncPill
  const syncPanel = () => {
    const id = openRef.current
    root.current?.style.setProperty(
      "--_navbar-panel-scale",
      String(panelScale(id ? (heights.current.get(id) ?? 0) : 0)),
    )
  }
  const hover = hoverCollection((item) => {
    hovered.current = item
    syncPill()
  })

  useEffect(() => {
    const el = root.current!
    const stopScroll = watchNavbarScroll(el, (state) => {
      setScrolled(state.scrolled)
      setHidden(state.hidden)
    })
    panels.current = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement
        if (target.isConnected) heights.current.set(target.dataset.section!, target.offsetHeight)
      }
      syncPanel()
    })
    const island = new ResizeObserver(() => {
      if (frame.current && cap.current) measureIsland(el, frame.current, cap.current)
      syncPillRef.current()
    })
    island.observe(el)
    return () => {
      stopScroll()
      panels.current?.disconnect()
      island.disconnect()
    }
  }, [])
  useEffect(() => {
    if (motion === "expand") syncPanel()
    syncPill()
  }, [open, props.current, motion])

  const observePanel = (el: HTMLDivElement | null) => {
    if (el) panels.current?.observe(el)
  }
  const themeKey = typeof props.theme === "object" ? props.theme.storageKey : undefined
  const linkCurrent = (link: NavbarLink) => (props.current === link.id ? currentKind(link) : undefined)
  const go = (link: NavbarLink, event: ReactMouseEvent) => navigateWith(props.onNavigate, link.id, event.nativeEvent)

  const sectionLinks = (section: NavbarSection) => (
    <ul data-slot="navbar-section-links">
      {section.links.map((link) => (
        <li key={link.id}>
          <NavigationMenuLink
            href={link.href}
            current={props.current === link.id}
            onClick={(event: ReactMouseEvent) => go(link, event)}
          >
            <span data-slot="navbar-link-label">{link.label}</span>
            {link.description && <span data-slot="navbar-link-description">{link.description}</span>}
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  )

  const menuLink = (link: NavbarLink) => (
    <a
      data-slot="navbar-link"
      href={link.href}
      aria-current={linkCurrent(link)}
      onClick={(event) => {
        go(link, event)
        setMenu(false)
      }}
    >
      {link.label}
    </a>
  )

  const actions = (inMenu: boolean) =>
    (props.actions ?? []).map((action) => (
      <a
        key={action.id}
        {...buttonAttrs(action.variant ?? "primary", inMenu ? "md" : "sm")}
        data-sd-navbar-action={action.variant ?? "primary"}
        href={action.href}
        onClick={(event) => {
          if (navigateWith(props.onNavigate, action.id, event.nativeEvent) || inMenu) setMenu(false)
        }}
      >
        {action.label}
      </a>
    ))

  const presence = (
    <>
      {props.status && <StatusIndicator status={props.status.status ?? "success"} label={props.status.label} />}
      {props.time && <LocalTime timeZone={props.time.timeZone} city={props.time.city} />}
    </>
  )

  return (
    <header
      ref={root}
      data-slot="navbar"
      data-motion={motion}
      data-scrolled={scrolled ? "" : undefined}
      data-hidden={hidden && open === null && !menu ? "" : undefined}
      data-open={open !== null ? "" : undefined}
    >
      {motion === "island" && (
        <>
          <div data-slot="navbar-surface" data-kind="island" aria-hidden="true">
            <i data-piece="flat" />
            <i data-piece="start" ref={cap} />
            <i data-piece="middle" />
            <i data-piece="end" />
          </div>
          <div data-sd-navbar-island-frame="" ref={frame} aria-hidden="true" />
        </>
      )}
      {motion === "expand" && (
        <div data-slot="navbar-surface" data-kind="panel" aria-hidden="true">
          <i data-piece="body" />
          <i data-piece="edge" />
        </div>
      )}
      <div data-slot="navbar-bar">
        <a data-slot="navbar-brand" href={props.href ?? "/"}>
          {props.logo && <span data-slot="navbar-logo">{props.logo}</span>}
          {props.avatar && (
            <Avatar size="sm">
              <AvatarImage src={props.avatar.src} alt={props.avatar.alt ?? ""} />
              <AvatarFallback>{initials(props.name)}</AvatarFallback>
            </Avatar>
          )}
          <span data-slot="navbar-name">{props.name}</span>
        </a>
        <div data-slot="navbar-nav" ref={nav}>
          {motion === "pill" && (
            <div data-slot="navbar-pill" ref={pill} aria-hidden="true">
              <i data-piece="start" ref={pillCap} />
              <i data-piece="middle" />
              <i data-piece="end" />
            </div>
          )}
          <NavigationMenu aria-label={props.label ?? "Site"} value={open} onValueChange={setOpen}>
            <NavigationMenuList {...hover}>
              {props.items.map((item) => (
                <NavigationMenuItem key={item.id} value={item.id} data-sd-hover-item="">
                  {isSection(item) ? (
                    <>
                      <NavigationMenuTrigger
                        data-current-section={sectionHasCurrent(item, props.current) ? "" : undefined}
                      >
                        {item.label}
                        <Chevron />
                      </NavigationMenuTrigger>
                      {motion === "expand" ? (
                        <NavigationMenuContent anchor={root.current} side="bottom" align="start" sideOffset={0}>
                          <div data-sd-navbar-panel-body="" data-section={item.id} ref={observePanel}>
                            {sectionLinks(item)}
                          </div>
                        </NavigationMenuContent>
                      ) : (
                        <NavigationMenuContent side="bottom" align="start" sideOffset={8}>
                          {sectionLinks(item)}
                        </NavigationMenuContent>
                      )}
                    </>
                  ) : (
                    <NavigationMenuLink
                      href={item.href}
                      current={props.current === item.id}
                      onClick={(event: ReactMouseEvent) => go(item, event)}
                    >
                      {item.label}
                    </NavigationMenuLink>
                  )}
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        {(props.status || props.time) && <div data-slot="navbar-presence">{presence}</div>}
        <div data-slot="navbar-actions">
          {props.theme && (
            <div data-slot="navbar-theme">
              <ThemeSwitch storageKey={themeKey} />
            </div>
          )}
          {actions(false)}
          <div data-slot="navbar-menu">
            <Popover open={menu} onOpenChange={(next) => setMenu(next)}>
              <PopoverTrigger variant="secondary" size="sm" aria-label={`${props.label ?? "Site"} menu`}>
                Menu
              </PopoverTrigger>
              <PopoverContent align="end" data-sd-navbar-sheet="">
                <nav aria-label={props.label ?? "Site"}>
                  <ul data-slot="navbar-sheet-links">
                    {props.items.map((item) => (
                      <li key={item.id}>
                        {isSection(item) ? (
                          <>
                            <span data-slot="navbar-sheet-heading">{item.label}</span>
                            <ul>
                              {item.links.map((link) => (
                                <li key={link.id}>{menuLink(link)}</li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          menuLink(item)
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
                {!!props.actions?.length && <div data-slot="navbar-sheet-actions">{actions(true)}</div>}
                {(props.status || props.time || props.theme) && (
                  <div data-slot="navbar-sheet-presence">
                    {presence}
                    {props.theme && <ThemeSwitch storageKey={themeKey} label="Theme in menu" />}
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>
    </header>
  )
}
