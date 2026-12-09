import { For } from "solid-js"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import type { JSX } from "@solidjs/web"
import "./home-faq.css"

const questions = [
  {
    id: "what",
    question: "What is Sodium?",
    answer:
      "Sodium is a React component library that also supports SolidJS, with copy-paste UI components, application blocks and motion effects. Its typed actions make components usable by AI agents.",
  },
  {
    id: "free",
    question: "Is Sodium free and open source?",
    answer:
      "Sodium is free and open source: its components, blocks, examples and styles use the MIT license, and the underlying ui-sdk packages use Apache-2.0.",
  },
  {
    id: "install",
    question: "How do I install Sodium?",
    answer:
      "Sodium is a shadcn registry: install a React button with npx shadcn@latest add https://sodium-ui.dev/r/react/button.json, or copy the source directly into your project.",
  },
  {
    id: "shadcn",
    question: "Is Sodium a shadcn/ui alternative?",
    answer:
      "Sodium is an alternative to shadcn/ui that supports both React and SolidJS, with motion effects and typed agent actions. It is compatible with the shadcn CLI and registry format.",
  },
  {
    id: "next",
    question: "Does Sodium work with Next.js?",
    answer:
      'Sodium React components are marked "use client" for use in the Next.js App Router. Sodium also works with Vite.',
  },
  {
    id: "solid",
    question: "Does Sodium support SolidJS?",
    answer: "Sodium provides native Solid 2 components as well as React 19 components, with shared styles.",
  },
  {
    id: "typescript",
    question: "Does Sodium support TypeScript?",
    answer:
      "Sodium provides TypeScript source code for its React and SolidJS components, so you can use typed props and actions in your app.",
  },
  {
    id: "tailwind",
    question: "Does Sodium work with Tailwind CSS?",
    answer:
      "Sodium supports Tailwind CSS v4 and provides a plain CSS theme generated from the same design tokens, so Tailwind is optional.",
  },
  {
    id: "accessibility",
    question: "Are Sodium components accessible?",
    answer:
      "Sodium uses ui-sdk to provide keyboard navigation, WAI-ARIA patterns, and roles and states for assistive technologies such as screen readers.",
  },
  {
    id: "animation",
    question: "Does Sodium have animated components?",
    answer:
      "Sodium offers animated React and SolidJS components and motion effects without a Framer Motion dependency and respects prefers-reduced-motion.",
  },
  {
    id: "dark",
    question: "Does Sodium have dark mode?",
    answer:
      "Sodium includes light and dark themes with shared design tokens and supports the system dark mode preference.",
  },
  {
    id: "customize",
    question: "Can I customize Sodium's styles?",
    answer:
      "Sodium gives you the source code to customize in your own project, with CSS variables and design tokens for styling components.",
  },
  {
    id: "blocks",
    question: "What can I build with Sodium blocks?",
    answer:
      "Sodium blocks provide copy-paste UI for dashboards, admin panels, AI agent interfaces, ecommerce, sign-in flows and account settings.",
  },
  {
    id: "agents",
    question: "Can AI coding agents use Sodium?",
    answer:
      "Sodium exposes typed agent actions through its sodiumAgent.snapshot() and act bridge, publishes llms.txt and llms-full.txt, and provides an MCP server for AI coding agents.",
  },
]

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
  return (
    <section class="home-band home-faq" aria-labelledby="home-faq-title" data-agent-hidden>
      <div class="home-band-inner">
        <div class="home-editorial-head">
          <h2 id="home-faq-title">Frequently asked questions</h2>
        </div>
        <div class="home-faq-grid" onKeyDown={navigateQuestions}>
          <For each={[questions.slice(0, 7), questions.slice(7)]}>
            {(column, index) => (
              <Accordion multiple keepMounted hiddenUntilFound defaultValue={index() === 0 ? ["what"] : []}>
                <For each={column}>
                  {(item) => (
                    <AccordionItem value={item.id}>
                      <AccordionTrigger>{item.question}</AccordionTrigger>
                      <AccordionPanel>
                        <p>{item.answer}</p>
                      </AccordionPanel>
                    </AccordionItem>
                  )}
                </For>
              </Accordion>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
