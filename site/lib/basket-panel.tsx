import { createEffect, For, Show } from "solid-js"
import { basket, basketCommand, clearBasket, pieces, takeSource, toggleBasket, type BasketItem } from "./basket"
import { usePageCommands } from "./commands"
import { CopyButton, SparkIcon } from "./copy"
import { focusPanel } from "./focus-panel"
import { framework, FrameworkSwitch } from "./framework"
import { ClearIcon } from "./icons"
import { prefersReducedMotion } from "./motion"
import { notifyCopy } from "./notify"
import { posterOf } from "./posters"
import { uiStill } from "./stills"
import { TextBlock } from "./text-block"
import { tokenSystem, TokenSystemSwitch } from "./token-system"
import "./basket.css"

const picture = (item: BasketItem) => (item.frame ? posterOf(item.name) : uiStill(item.name))
const command = () => basketCommand(framework(), tokenSystem())

function fly(item: BasketItem, from: DOMRect, to: DOMRect) {
  const src = picture(item)
  if (!src || prefersReducedMotion()) return
  const image = new Image()
  image.src = src
  image.alt = ""
  image.className = "basket-flight"
  Object.assign(image.style, {
    left: `${from.x}px`,
    top: `${from.y}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
  })
  document.body.append(image)
  const x = to.x + to.width / 2 - from.x - from.width / 2
  const y = to.y + to.height / 2 - from.y - from.height / 2
  const land = (width: number) => `translate(${x}px, ${y}px) scale(${width / from.width})`
  const flight = image.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: land(28), opacity: 1, offset: 0.88 },
      { transform: land(20), opacity: 0 },
    ],
    { duration: 520, easing: "cubic-bezier(0.3, 0, 0.1, 1)" },
  )
  flight.onfinish = flight.oncancel = () => image.remove()
}

function Contents() {
  let root!: HTMLElement
  focusPanel(() => root)
  const prompt = () =>
    `Add these Sodium pieces to this project: ${basket()
      .map((item) => item.title)
      .join(
        ", ",
      )}.\n\nRun this from the project folder:\n${command()}\n\nThen read ${location.origin}/llms.txt to wire them up.`
  return (
    <section class="bar-panel basket" id="basket" aria-label="Basket" ref={root}>
      <Show
        when={basket().length}
        fallback={
          <>
            <p class="basket-empty">Your basket is empty</p>
            <a class="basket-open" href="/library">
              Open library
            </a>
          </>
        }
      >
        <ul>
          <For each={basket()} keyed={(item) => item.id}>
            {(item) => (
              <li>
                <a href={item().href}>
                  <span class="basket-thumb" aria-hidden="true">
                    <Show when={picture(item())} fallback={<b>{item().title.slice(0, 2)}</b>}>
                      {(src) => <img src={src()} alt="" />}
                    </Show>
                  </span>
                  <strong>{item().title}</strong>
                </a>
                <button
                  type="button"
                  aria-label={`Remove ${item().title}`}
                  onClick={() => {
                    toggleBasket(item().id)
                    root.querySelector<HTMLElement>("li button, a")?.focus()
                  }}
                >
                  <ClearIcon />
                </button>
              </li>
            )}
          </For>
        </ul>
        <TextBlock text={command()} />
        <Show when={basket().some((item) => !item.frame)}>
          <div class="basket-options">
            <FrameworkSwitch />
            <TokenSystemSwitch />
          </div>
        </Show>
        <div class="basket-actions">
          <button
            type="button"
            class="basket-clear"
            onClick={() => {
              clearBasket()
              root.querySelector<HTMLElement>("a")?.focus()
            }}
          >
            Empty basket
          </button>
          <CopyButton label="Copy prompt" icon={<SparkIcon />} text={prompt} />
          <CopyButton label="Copy command" variant="primary" text={command} />
        </div>
      </Show>
    </section>
  )
}

export default function BasketPanel(props: { open: boolean; trigger: () => HTMLElement }) {
  usePageCommands(() =>
    basket().length
      ? [
          {
            id: "basket-command",
            label: "Copy basket command",
            detail: `Add ${pieces(basket().length)} with one command`,
            key: "b",
            keywords: ["basket", "install", "add", "command", "cli"],
            run: () => notifyCopy(command(), `Copied the command for ${pieces(basket().length)}`),
          },
        ]
      : [],
  )
  createEffect(basket, (items, before) => {
    const from = takeSource()
    const added = before && items.find((item) => !before.some(({ id }) => id === item.id))
    if (from && added) fly(added, from, props.trigger().getBoundingClientRect())
  })
  return (
    <Show when={props.open}>
      <Contents />
    </Show>
  )
}
