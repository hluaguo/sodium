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
export type NavbarItem = Item<JSX.Element>
export type NavbarLink = Link<JSX.Element>
export type NavbarSection = Section<JSX.Element>
export type NavbarProps = {
  name: string
  href?: string
  logo?: JSX.Element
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
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m4 6 4 4 4-4" />
  </svg>
)

export function Navbar(props: NavbarProps) {
  const [open, setOpen] = createSignal<string | null>(null)
  const [menu, setMenu] = createSignal(false)
  const [pointed, setPointed] = createSignal<string>()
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

  const syncPanel = (id: string | null) => {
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
      syncPanel(open())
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
  createEffect(
    () => ({ id: open(), motion: props.motion }),
    (state) => {
      if (state.motion === "expand") syncPanel(state.id)
      syncPill()
    },
  )
  createEffect(
    () => props.current,
    () => syncPill(),
  )

  const motion = () => props.motion ?? "none"
  const themeKey = () => (typeof props.theme === "object" ? props.theme.storageKey : undefined)
  const linkCurrent = (link: NavbarLink) => (props.current === link.id ? currentKind(link) : undefined)
  const go = (link: NavbarLink, event: MouseEvent) => navigateWith(props.onNavigate, link.id, event)

  const openSection = (id: string | null) => {
    setPointed(undefined)
    setOpen(id)
  }
  const point = (event: Event) =>
    setPointed((event.target as Element).closest<HTMLElement>("[data-sd-navbar-link]")?.dataset.sdNavbarLink)

  const SectionLinks = (sectionProps: { section: NavbarSection }) => {
    const previewed = () => previewedLink(sectionProps.section, pointed(), props.current)
    return (
      <div data-slot="navbar-section" data-preview={previewed() ? "" : undefined}>
        <ul data-slot="navbar-section-links" onPointerOver={point} onFocusIn={point}>
          <For each={sectionProps.section.links}>
            {(link) => (
              <li data-sd-navbar-link={link.id} data-previewed={previewed() === link.id ? "" : undefined}>
                <NavigationMenuLink
                  href={link.href}
                  current={props.current === link.id}
                  onClick={(event: MouseEvent) => go(link, event)}
                >
                  <Show when={link.icon}>
                    <span data-slot="navbar-link-icon" aria-hidden="true">
                      {link.icon!()}
                    </span>
                  </Show>
                  <span data-slot="navbar-link-label">{link.label}</span>
                  <Show when={link.description}>
                    <span data-slot="navbar-link-description">{link.description}</span>
                  </Show>
                </NavigationMenuLink>
              </li>
            )}
          </For>
        </ul>
        <Show when={previewed()}>
          <div data-slot="navbar-section-preview" aria-hidden="true" inert>
            <For each={sectionProps.section.links.filter((link) => link.preview)}>
              {(link) => <div data-shown={previewed() === link.id ? "" : undefined}>{link.preview!()}</div>}
            </For>
          </div>
        </Show>
      </div>
    )
  }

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
      <Show when={linkProps.link.icon}>
        <span data-slot="navbar-link-icon" aria-hidden="true">
          {linkProps.link.icon!()}
        </span>
      </Show>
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
          <NavigationMenu aria-label={props.label ?? "Site"} value={open()} onValueChange={openSection}>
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
                              <ul data-icons={item.links.some((link) => link.icon) ? "" : undefined}>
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
