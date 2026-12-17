import { Dynamic, type JSX } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import { productOverview } from "@/lib/sodium-product-landing"
import { scrollToSection } from "@/lib/sodium-scroll-spy"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "./accordion"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Navbar } from "./navbar"
import { ProductConfigurator, type ProductConfiguration, type ProductConfiguratorProps } from "./product-configurator"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import "./landing-page.css"
import "./product-landing.css"

export type ProductLandingProps = {
  brand: string
  logo?: JSX.Element
  product: Omit<ProductConfiguratorProps, "value" | "onValueChange"> &
    Required<Pick<ProductConfiguratorProps, "onAction">>
  inside?: string
  questions?: { question: string; answer: string }[]
  headline: string
  specs: { label: string; value: string }[]
  onChange?: (value: ProductConfiguration) => void
  headingLevel?: 1 | 2 | 3
  idPrefix?: string
}

export function ProductLanding(props: ProductLandingProps) {
  const id = (section: string) => `${props.idPrefix ?? "product"}-${section}`
  const [inside, setInside] = createSignal(false)
  const [selection, setSelection] = createSignal<ProductConfiguration>()
  const overview = createMemo(() => productOverview(props.product, selection()))
  const preview = {
    get selections() {
      return overview().preview.selections
    },
    get choices() {
      return overview().preview.choices
    },
    get addOns() {
      return overview().preview.addOns
    },
    get quantity() {
      return overview().preview.quantity
    },
  }
  function update(value: ProductConfiguration) {
    setSelection(value)
    props.onChange?.(value)
  }
  return (
    <div data-slot="product-landing" data-sd-landing="">
      <Navbar
        motion="hide"
        name={props.brand}
        logo={props.logo}
        href={`#${id("overview")}`}
        items={[
          { id: id("overview"), label: "Overview", href: `#${id("overview")}` },
          { id: id("specs"), label: "Specs", href: `#${id("specs")}` },
          { id: id("configure"), label: "Configure", href: `#${id("configure")}` },
        ]}
        onNavigate={scrollToSection}
      />
      <section
        id={id("overview")}
        data-slot="product-landing-hero"
        data-inside={inside() && props.inside ? "" : undefined}
        aria-labelledby={id("title")}
      >
        <Dynamic
          component={`h${props.headingLevel ?? 1}` as const}
          id={id("title")}
          data-slot="product-landing-title"
          data-sd-landing-title=""
        >
          <span data-sd-landing-line="">
            <span>{props.product.name}</span>
          </span>
        </Dynamic>
        <div data-sd-product-figure="">
          <div data-sd-product-image="">{props.product.preview(preview)}</div>
          <Show when={props.inside}>
            <Button
              size="sm"
              variant="ghost"
              data-sd-product-inside=""
              aria-label={`Inside ${props.product.name}`}
              aria-pressed={inside() ? "true" : "false"}
              onClick={() => setInside((current) => !current)}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="M2 8h12M8 2v12" />
              </svg>
              Inside
            </Button>
          </Show>
        </div>
        <div data-sd-product-buy="" data-sd-landing-inner="">
          <p data-sd-landing-copy="">{inside() && props.inside ? props.inside : props.product.description}</p>
          <div data-sd-product-actions="">
            <Show when={overview().option}>
              {(option) => (
                <SegmentedControl
                  aria-label={`Preview ${option().label}`}
                  value={option().selected}
                  onValueChange={(choice) => {
                    if (choice) update(overview().choose(choice))
                  }}
                >
                  <For each={option().choices} keyed={(choice) => choice.value}>
                    {(choice) => (
                      <SegmentedControlItem value={choice().value} disabled={choice().disabled}>
                        <span data-sd-choice-name="">
                          <Show when={choice().swatch}>
                            <span aria-hidden="true" style={{ background: choice().swatch }} />
                          </Show>
                          {choice().label}
                        </span>
                      </SegmentedControlItem>
                    )}
                  </For>
                </SegmentedControl>
              )}
            </Show>
            <Button
              size="lg"
              aria-label={`Configure · ${overview().price}`}
              onClick={() => scrollToSection(id("configure"))}
            >
              Configure ·{" "}
              <AnimatedNumber
                label="Configuration total"
                value={overview().total}
                prefix={overview().money.prefix}
                suffix={overview().money.suffix}
                locale={props.product.locale}
                fractionDigits={overview().digits}
              />
            </Button>
          </div>
        </div>
      </section>
      <section
        id={id("specs")}
        data-slot="product-landing-specs"
        data-sd-landing-inner=""
        aria-labelledby={id("details")}
      >
        <Dynamic
          component={`h${(props.headingLevel ?? 1) + 1}` as "h2" | "h3" | "h4"}
          id={id("details")}
          data-slot="product-landing-heading"
          data-sd-landing-heading=""
        >
          {props.headline}
        </Dynamic>
        <dl>
          <For each={props.specs}>
            {(spec) => (
              <div>
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            )}
          </For>
        </dl>
      </section>
      <section id={id("configure")} data-sd-landing-inner="" aria-label="Configure">
        <ProductConfigurator {...props.product} value={overview().value} onValueChange={update} />
      </section>
      <Show when={!!props.questions?.length}>
        <section data-slot="product-landing-questions" data-sd-landing-inner="" aria-labelledby={id("questions")}>
          <Dynamic
            component={`h${(props.headingLevel ?? 1) + 1}` as "h2" | "h3" | "h4"}
            id={id("questions")}
            data-slot="product-landing-heading"
            data-sd-landing-heading=""
          >
            Before you order
          </Dynamic>
          <Accordion aria-label="Product questions" multiple>
            <For each={props.questions}>
              {(item) => (
                <AccordionItem value={item.question}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionPanel>{item.answer}</AccordionPanel>
                </AccordionItem>
              )}
            </For>
          </Accordion>
        </section>
      </Show>
      <footer data-sd-landing-footer="" data-sd-landing-inner="">
        {props.brand}
        <Button variant="ghost" onClick={() => scrollToSection(id("overview"))}>
          Back to top ↑
        </Button>
      </footer>
    </div>
  )
}
