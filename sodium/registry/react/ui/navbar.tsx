"use client"
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react"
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
  previewedLink,
  sectionHasCurrent,
  watchNavbarScroll,
  type NavbarAction,
  type NavbarItem as Item,
  type NavbarLink as Link,
  type NavbarMotion,
  type NavbarSection as Section,
} from "@/lib/sodium-navbar"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { buttonAttrs } from "./button"
import { LocalTime } from "./local-time"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"
import { StatusIndicator, type Status } from "./status-indicator"
import { ThemeSwitch } from "./theme-switch"
import "./navbar.css"

export type { NavbarAction, NavbarMotion } from "@/lib/sodium-navbar"
export type NavbarItem = Item<ReactNode>
export type NavbarLink = Link<ReactNode>
export type NavbarSection = Section<ReactNode>
export type NavbarProps = {
  name: string
  href?: string
  logo?: ReactNode
  avatar?: { src: string; alt?: string }
  items: NavbarItem[]
  current?: string
  onNavigate?: (id: string) => void
  actions?: NavbarAction[]
  status?: { label: string; status?: Status }
  time?: { timeZone: string; city?: string }
  theme?: boolean | { storageKey?: string | null }
  motion?: NavbarMotion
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

export function Navbar(props: NavbarProps) {
  const [open, setOpen] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [pointed, setPointed] = useState<string>()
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

  const openSection = (id: string | null) => {
    setPointed(undefined)
    setOpen(id)
  }
  const point = (event: SyntheticEvent) =>
    setPointed((event.target as Element).closest<HTMLElement>("[data-sd-navbar-link]")?.dataset.sdNavbarLink)

  const sectionLinks = (section: NavbarSection) => {
    const previewed = previewedLink(section, pointed, props.current)
    return (
      <div data-slot="navbar-section" data-preview={previewed ? "" : undefined}>
        <ul data-slot="navbar-section-links" onPointerOver={point} onFocus={point}>
          {section.links.map((link) => (
            <li key={link.id} data-sd-navbar-link={link.id} data-previewed={previewed === link.id ? "" : undefined}>
              <NavigationMenuLink
                href={link.href}
                current={props.current === link.id}
                onClick={(event: ReactMouseEvent) => go(link, event)}
              >
                {link.icon && (
                  <span data-slot="navbar-link-icon" aria-hidden="true">
                    {link.icon()}
                  </span>
                )}
                <span data-slot="navbar-link-label">{link.label}</span>
                {link.description && <span data-slot="navbar-link-description">{link.description}</span>}
              </NavigationMenuLink>
            </li>
          ))}
        </ul>
        {previewed && (
          <div data-slot="navbar-section-preview" aria-hidden="true" inert>
            {section.links.map(
              (link) =>
                link.preview && (
                  <div key={link.id} data-shown={previewed === link.id ? "" : undefined}>
                    {link.preview()}
                  </div>
                ),
            )}
          </div>
        )}
      </div>
    )
  }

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
      {link.icon && (
        <span data-slot="navbar-link-icon" aria-hidden="true">
          {link.icon()}
        </span>
      )}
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
          <NavigationMenu aria-label={props.label ?? "Site"} value={open} onValueChange={openSection}>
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
                            <ul data-icons={item.links.some((link) => link.icon) ? "" : undefined}>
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
