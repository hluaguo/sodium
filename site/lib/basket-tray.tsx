import { createSignal, For, onSettled, Show } from "solid-js"
import { basket, basketCommand, clearBasket, takeSource, toggleBasket, type BasketItem } from "./basket"
import { usePageCommands } from "./commands"
import { CopyButton, SparkIcon } from "./copy"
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

function Thumb(props: { item: BasketItem }) {
  let node!: HTMLSpanElement
  onSettled(() => {
    const from = takeSource()
    if (!from || prefersReducedMotion()) return
    const to = node.getBoundingClientRect()
    const scale = Math.min(from.width / to.width, 8)
    node.animate(
      [
        {
          transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${scale})`,
        },
        { transform: "none" },
      ],
      { duration: 520, easing: "cubic-bezier(0.3, 0, 0.1, 1)" },
    )
  })
  return (
    <span class="basket-thumb" ref={node}>
      <Show when={picture(props.item)} fallback={<b>{props.item.title.slice(0, 2)}</b>}>
        {(src) => <img src={src()} alt="" />}
      </Show>
    </span>
  )
}

export default function BasketTray(props: { hidden: boolean }) {
  const [open, setOpen] = createSignal(false)
  let root!: HTMLElement
  let toggle!: HTMLButtonElement
  const command = () => basketCommand(framework(), tokenSystem())
  const prompt = () =>
    `Add these Sodium pieces to this project: ${basket()
      .map((item) => item.title)
      .join(
        ", ",
      )}.\n\nRun this from the project folder:\n${command()}\n\nThen read ${location.origin}/llms.txt to wire them up.`
  const count = () => `${basket().length} ${basket().length === 1 ? "piece" : "pieces"}`
  usePageCommands(() =>
    basket().length
      ? [
          {
            id: "basket-command",
            label: "Copy basket command",
            detail: `Add ${count()} with one command`,
            key: "b",
            keywords: ["basket", "install", "add", "command", "cli"],
            run: () => notifyCopy(command(), `Copied the command for ${count()}`),
          },
        ]
      : [],
  )
  onSettled(() => {
    const events = new AbortController()
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!root.contains(event.target as Node)) setOpen(false)
      },
      { signal: events.signal },
    )
    root.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || !open()) return
        setOpen(false)
        toggle.focus()
      },
      { signal: events.signal },
    )
    return () => events.abort()
  })
  return (
    <section class="basket" aria-label="Basket" ref={root} data-agent-hidden hidden={props.hidden || !basket().length}>
      <Show when={open() && basket().length}>
        <div class="basket-sheet" id="basket-sheet">
          <ul>
            <For each={basket()} keyed={(item) => item.id}>
              {(item) => (
                <li>
                  <a href={item().href}>
                    <strong>{item().title}</strong>
                  </a>
                  <button
                    type="button"
                    aria-label={`Remove ${item().title}`}
                    onClick={() => {
                      toggleBasket(item().id)
                      toggle.focus()
                    }}
                  >
                    <ClearIcon />
                  </button>
                </li>
              )}
            </For>
          </ul>
          <TextBlock text={command()} />
          <div class="basket-options">
            <Show when={basket().some((item) => !item.frame)}>
              <FrameworkSwitch />
              <TokenSystemSwitch />
            </Show>
            <button type="button" class="basket-clear" onClick={clearBasket}>
              Empty basket
            </button>
          </div>
        </div>
      </Show>
      <div class="basket-bar">
        <button
          type="button"
          class="basket-toggle"
          ref={toggle}
          aria-expanded={open() ? "true" : "false"}
          aria-controls="basket-sheet"
          onClick={() => setOpen((value) => !value)}
        >
          <span class="basket-thumbs" aria-hidden="true">
            <For each={basket().slice(-4)} keyed={(item) => item.id}>
              {(item) => <Thumb item={item()} />}
            </For>
          </span>
          <span>{count()}</span>
        </button>
        <CopyButton label="Copy prompt" icon={<SparkIcon />} text={prompt} />
        <CopyButton label="Copy command" variant="primary" text={command} />
      </div>
    </section>
  )
}
