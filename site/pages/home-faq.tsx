import { createEffect, createSignal, For, onSettled } from "solid-js"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import type { JSX } from "@solidjs/web"
import { joinJourney } from "../lib/journey"
import { FAQ } from "../lib/faq"
import "./home-faq.css"

const middle = Math.ceil(FAQ.length / 2)
const columns = [FAQ.slice(0, middle), FAQ.slice(middle)]

function navigateQuestions(event: Parameters<JSX.EventHandler<HTMLDivElement, KeyboardEvent>>[0]) {
  const trigger = event.target instanceof Element && event.target.closest('[data-slot="accordion-trigger"]')
  if (!trigger) return

  const triggers = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]'),
  )
  const index = triggers.indexOf(trigger as HTMLButtonElement)
  if (index < 0) return

  let next: number
  switch (event.key) {
    case "ArrowDown":
    case "ArrowRight":
      next = (index + 1) % triggers.length
      break
    case "ArrowUp":
    case "ArrowLeft":
      next = (index - 1 + triggers.length) % triggers.length
      break
    case "Home":
      next = 0
      break
    case "End":
      next = triggers.length - 1
      break
    default:
      return
  }
  event.preventDefault()
  triggers[next]?.focus()
}

export function HomeFaq() {
  const [value, setValue] = createSignal<string[]>(matchMedia("(max-width: 800px)").matches ? [] : ["what"])
  let root!: HTMLElement
  let journey: ReturnType<typeof joinJourney> | undefined
  onSettled(() => {
    journey = joinJourney(root, {
      locate() {
        const row = (
          root.querySelector('[data-slot="accordion-trigger"][aria-expanded="true"]') ??
          root.querySelector('[data-slot="accordion-trigger"]')
        )?.getBoundingClientRect()
        return row && { x: row.left - Math.min(14, row.left / 2), y: row.top + row.height / 2, width: 12 }
      },
    })
    return () => journey?.leave()
  })
  createEffect(value, () => journey?.nudge())
  return (
    <section class="home-band home-faq" ref={root} aria-labelledby="home-faq-title" data-agent-hidden>
      <div class="home-band-inner">
        <div class="home-heading">
          <h2 id="home-faq-title">Frequently asked questions</h2>
        </div>
        <div class="home-faq-grid" onKeyDown={navigateQuestions}>
          <Accordion value={value()} onValueChange={setValue} keepMounted hiddenUntilFound>
            <For each={columns}>
              {(column) => (
                <div class="faq-column">
                  <For each={column}>
                    {(item) => (
                      <AccordionItem value={item.id}>
                        <AccordionTrigger>
                          {item.question}
                          <span class="faq-toggle" aria-hidden="true" />
                        </AccordionTrigger>
                        <AccordionPanel>
                          <p>{item.answer}</p>
                        </AccordionPanel>
                      </AccordionItem>
                    )}
                  </For>
                </div>
              )}
            </For>
          </Accordion>
        </div>
      </div>
    </section>
  )
}
