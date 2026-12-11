import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@ui-sdk/solid/navigation-menu"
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
  logo?: JSX.Element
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
  /** How the bar moves: expand into a panel, float as an island, or hide on scroll. Default "none". */
  motion?: NavbarMotion
  /** Accessible name of the navigation. Default "Site". */
  label?: string
}

const Chevron = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m4 6 4 4 4-4" />
  </svg>
)

/** A site's top bar: brand, links and sections, actions and presence. Folds into a menu when narrow. */
export function Navbar(props: NavbarProps) {
  const [open, setOpen] = createSignal<string | null>(null)
  const [menu, setMenu] = createSignal(false)
  const [scrolled, setScrolled] = createSignal(false)
  const [hidden, setHidden] = createSignal(false)
  const heights = new Map<string, number>()
  let root!: HTMLElement
  let frame: HTMLDivElement | undefined
  let cap: HTMLElement | undefined
  let panels: ResizeObserver | undefined
  let nav!: HTMLDivElement
  let pill: HTMLDivElement | undefined
  let pillCap: HTMLElement | undefined
  let hovered: HTMLElement | null = null

  /** The pill rests on the hovered item, then the open section, then the current link. */
  const syncPill = () => {
    if (!pill || !pillCap) return
    const target =
      hovered ??
      nav.querySelector<HTMLElement>("[data-sd-hover-item]:has(> [data-open])") ??
      nav.querySelector<HTMLElement>("[data-sd-hover-item]:has(> [aria-current], > [data-current-section])")
    placePill(nav, pill, pillCap, target)
  }
  const hover = hoverCollection((item) => {
    hovered = item
    syncPill()
  })

  const syncPanel = () => {
    const id = open()
    root.style.setProperty("--_navbar-panel-scale", String(panelScale(id ? (heights.get(id) ?? 0) : 0)))
  }
  const observePanel = (el: HTMLElement) => panels?.observe(el)

  onSettled(() => {
    const stopScroll = watchNavbarScroll(root, (state) => {
      setScrolled(state.scrolled)
      setHidden(state.hidden)
    })
    panels = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement
        if (el.isConnected) heights.set(el.dataset.section!, el.offsetHeight)
      }
      syncPanel()
    })
    const island = new ResizeObserver(() => {
      if (frame && cap) measureIsland(root, frame, cap)
      syncPill()
    })
    island.observe(root)
    return () => {
      stopScroll()
      panels?.disconnect()
      island.disconnect()
    }
  })
  createEffect(open, () => {
    if (props.motion === "expand") syncPanel()
    syncPill()
  })
  createEffect(
    () => props.current,
    () => syncPill(),
  )

  const motion = () => props.motion ?? "none"
  const themeKey = () => (typeof props.theme === "object" ? props.theme.storageKey : undefined)
  const linkCurrent = (link: NavbarLink) => (props.current === link.id ? currentKind(link) : undefined)
  const go = (link: NavbarLink, event: MouseEvent) => navigateWith(props.onNavigate, link.id, event)

  const SectionLinks = (sectionProps: { section: NavbarSection }) => (
    <ul data-slot="navbar-section-links">
      <For each={sectionProps.section.links}>
        {(link) => (
          <li>
            <NavigationMenuLink
              href={link.href}
              current={props.current === link.id}
              onClick={(event: MouseEvent) => go(link, event)}
            >
              <span data-slot="navbar-link-label">{link.label}</span>
              <Show when={link.description}>
                <span data-slot="navbar-link-description">{link.description}</span>
              </Show>
            </NavigationMenuLink>
          </li>
        )}
      </For>
    </ul>
  )

  const MenuLink = (linkProps: { link: NavbarLink }) => (
    <a
      data-slot="navbar-link"
      href={linkProps.link.href}
      aria-current={linkCurrent(linkProps.link)}
      onClick={(event) => {
        go(linkProps.link, event)
        setMenu(false)
      }}
    >
      {linkProps.link.label}
    </a>
  )

  const Actions = (actionProps: { menu?: boolean }) => (
    <For each={props.actions ?? []}>
      {(action) => (
        <a
          {...buttonAttrs(action.variant ?? "primary", actionProps.menu ? "md" : "sm")}
          data-sd-navbar-action={action.variant ?? "primary"}
          href={action.href}
          onClick={(event) => {
            if (navigateWith(props.onNavigate, action.id, event) || actionProps.menu) setMenu(false)
          }}
        >
          {action.label}
        </a>
      )}
    </For>
  )

  const Presence = () => (
    <>
      <Show when={props.status}>
        {(status) => <StatusIndicator status={status().status ?? "success"} label={status().label} />}
      </Show>
      <Show when={props.time}>{(time) => <LocalTime timeZone={time().timeZone} city={time().city} />}</Show>
    </>
  )

  return (
    <header
      ref={root}
      data-slot="navbar"
      data-motion={motion()}
      data-scrolled={scrolled() ? "" : undefined}
      data-hidden={hidden() && open() === null && !menu() ? "" : undefined}
      data-open={open() !== null ? "" : undefined}
    >
      <Show when={motion() === "island"}>
        <div data-slot="navbar-surface" data-kind="island" aria-hidden="true">
          <i data-piece="flat" />
          <i data-piece="start" ref={cap} />
          <i data-piece="middle" />
          <i data-piece="end" />
        </div>
        <div data-sd-navbar-island-frame="" ref={frame} aria-hidden="true" />
      </Show>
      <Show when={motion() === "expand"}>
        <div data-slot="navbar-surface" data-kind="panel" aria-hidden="true">
          <i data-piece="body" />
          <i data-piece="edge" />
        </div>
      </Show>
      <div data-slot="navbar-bar">
        <a data-slot="navbar-brand" href={props.href ?? "/"}>
          <Show when={props.logo}>
            <span data-slot="navbar-logo">{props.logo}</span>
          </Show>
          <Show when={props.avatar}>
            {(avatar) => (
              <Avatar size="sm">
                <AvatarImage src={avatar().src} alt={avatar().alt ?? ""} />
                <AvatarFallback>{initials(props.name)}</AvatarFallback>
              </Avatar>
            )}
          </Show>
          <span data-slot="navbar-name">{props.name}</span>
        </a>
        <div data-slot="navbar-nav" ref={nav}>
          <Show when={motion() === "pill"}>
            <div data-slot="navbar-pill" ref={pill} aria-hidden="true">
              <i data-piece="start" ref={pillCap} />
              <i data-piece="middle" />
              <i data-piece="end" />
            </div>
          </Show>
          <NavigationMenu aria-label={props.label ?? "Site"} value={open()} onValueChange={setOpen}>
            <NavigationMenuList {...hover}>
              <For each={props.items}>
                {(item) => (
                  <NavigationMenuItem value={item.id} data-sd-hover-item="">
                    {isSection(item) ? (
                      <>
                        <NavigationMenuTrigger
                          data-current-section={sectionHasCurrent(item, props.current) ? "" : undefined}
                        >
                          {item.label}
                          <Chevron />
                        </NavigationMenuTrigger>
                        {motion() === "expand" ? (
                          <NavigationMenuContent anchor={root} side="bottom" align="start" sideOffset={0}>
                            <div data-sd-navbar-panel-body="" data-section={item.id} ref={observePanel}>
                              <SectionLinks section={item} />
                            </div>
                          </NavigationMenuContent>
                        ) : (
                          <NavigationMenuContent side="bottom" align="start" sideOffset={8}>
                            <SectionLinks section={item} />
                          </NavigationMenuContent>
                        )}
                      </>
                    ) : (
                      <NavigationMenuLink
                        href={item.href}
                        current={props.current === item.id}
                        onClick={(event: MouseEvent) => go(item, event)}
                      >
                        {item.label}
                      </NavigationMenuLink>
                    )}
                  </NavigationMenuItem>
                )}
              </For>
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        <Show when={props.status || props.time}>
          <div data-slot="navbar-presence">
            <Presence />
          </div>
        </Show>
        <div data-slot="navbar-actions">
          <Show when={props.theme}>
            <div data-slot="navbar-theme">
              <ThemeSwitch storageKey={themeKey()} />
            </div>
          </Show>
          <Actions />
          <div data-slot="navbar-menu">
            <Popover open={menu()} onOpenChange={setMenu}>
              <PopoverTrigger variant="secondary" size="sm" aria-label={`${props.label ?? "Site"} menu`}>
                Menu
              </PopoverTrigger>
              <PopoverContent align="end" data-sd-navbar-sheet="">
                <nav aria-label={props.label ?? "Site"}>
                  <ul data-slot="navbar-sheet-links">
                    <For each={props.items}>
                      {(item) => (
                        <li>
                          {isSection(item) ? (
                            <>
                              <span data-slot="navbar-sheet-heading">{item.label}</span>
                              <ul>
                                <For each={item.links}>
                                  {(link) => (
                                    <li>
                                      <MenuLink link={link} />
                                    </li>
                                  )}
                                </For>
                              </ul>
                            </>
                          ) : (
                            <MenuLink link={item} />
                          )}
                        </li>
                      )}
                    </For>
                  </ul>
                </nav>
                <Show when={props.actions?.length}>
                  <div data-slot="navbar-sheet-actions">
                    <Actions menu />
                  </div>
                </Show>
                <Show when={props.status || props.time || props.theme}>
                  <div data-slot="navbar-sheet-presence">
                    <Presence />
                    <Show when={props.theme}>
                      <ThemeSwitch storageKey={themeKey()} label="Theme in menu" />
                    </Show>
                  </div>
                </Show>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>
    </header>
  )
}
