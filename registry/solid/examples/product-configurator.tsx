import { For } from "solid-js"
import {
  ProductConfigurator,
  type ProductAddOn,
  type ProductOption,
  type ProductPreviewState,
} from "@/components/ui/product-configurator"

const options: ProductOption[] = [
  {
    id: "finish",
    label: "Finish",
    display: "swatch",
    choices: [
      { value: "chalk", label: "Chalk", swatch: "#E8E5DE", detail: "Matte lacquer over birch ply" },
      {
        value: "oak",
        label: "Oak",
        swatch: "#C89B6A",
        price: 60,
        detail: "Oiled oak veneer, grain matched across bays",
      },
      {
        value: "walnut",
        label: "Walnut",
        swatch: "#6E4B34",
        price: 120,
        stock: 3,
        detail: "Hand-finished walnut veneer",
        unavailableWith: { width: ["160"] },
      },
      { value: "graphite", label: "Graphite", swatch: "#3A3A3C", detail: "Powder-coated steel frame" },
    ],
  },
  {
    id: "width",
    label: "Width",
    choices: [
      { value: "80", label: "80 cm" },
      { value: "120", label: "120 cm", price: 140 },
      { value: "160", label: "160 cm", price: 260 },
    ],
  },
  {
    id: "base",
    label: "Base",
    choices: [
      { value: "plinth", label: "Plinth" },
      { value: "legs", label: "Steel legs", price: 40 },
      { value: "wall", label: "Wall rail", price: 20 },
    ],
  },
]

const addOns: ProductAddOn[] = [
  { id: "doors", label: "Sliding doors", price: 90, detail: "Closes the lower shelf of every bay" },
  { id: "back", label: "Back panel", price: 35, detail: "For freestanding use in open rooms" },
]

const edges: Record<string, string> = { chalk: "#A39E93", oak: "#8C6540", walnut: "#3F2A1D", graphite: "#18181A" }
const BAY = 60
const BAYS = [0, 1, 2, 3]

function Shelf(props: { state: ProductPreviewState }) {
  const count = () => Number(props.state.selections.width) / 40
  const left = () => 160 - (count() * BAY) / 2
  const fill = () => props.state.choices.finish?.swatch ?? "#E8E5DE"
  const edge = () => edges[props.state.selections.finish] ?? "#A39E93"
  const base = () => props.state.selections.base
  const has = (id: string) => props.state.addOns.includes(id)
  const x = (bay: number) => left() + Math.min(bay, count() - 1) * BAY
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      role="img"
      aria-label={`${props.state.choices.finish?.label} shelf, ${props.state.choices.width?.label} wide`}
    >
      <line x1="24" y1="176.75" x2="296" y2="176.75" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5" />
      <g data-sd-piece="" data-off={base() === "wall" ? undefined : ""}>
        <line
          x1="40"
          y1="34.75"
          x2="280"
          y2="34.75"
          stroke="currentColor"
          stroke-opacity="0.32"
          stroke-width="1.5"
          stroke-dasharray="4 4"
        />
      </g>
      <g data-sd-piece="" style={{ transform: `translate(0px, ${base() === "wall" ? -16 : 0}px)` }}>
        <For each={BAYS}>
          {(bay) => (
            <g
              data-sd-piece=""
              data-off={bay < count() ? undefined : ""}
              style={{ transform: `translate(${x(bay)}px, 50px)` }}
            >
              <g data-sd-piece="" data-off={base() === "plinth" ? undefined : ""}>
                <rect x="0" y="110" width={BAY} height="16" fill={edge()} />
              </g>
              <g data-sd-piece="" data-off={base() === "legs" ? undefined : ""}>
                <rect x="5" y="110" width="3" height="16" rx="1.5" fill="currentColor" />
                <rect x="52" y="110" width="3" height="16" rx="1.5" fill="currentColor" />
              </g>
              <rect
                x="0.75"
                y="0.75"
                width={BAY - 1.5}
                height="108.5"
                rx="2"
                fill={fill()}
                stroke={edge()}
                stroke-width="1.5"
              />
              <g data-sd-piece="" data-off={has("back") ? undefined : ""}>
                <rect x="5" y="5" width={BAY - 10} height="46" fill={edge()} fill-opacity="0.22" />
                <rect x="5" y="59" width={BAY - 10} height="46" fill={edge()} fill-opacity="0.22" />
              </g>
              <line x1="0.75" y1="55" x2={BAY - 0.75} y2="55" stroke={edge()} stroke-width="1.5" />
              <g data-sd-piece="" data-off={has("doors") ? undefined : ""}>
                <rect
                  x="3.75"
                  y="58.75"
                  width={BAY - 7.5}
                  height="47.5"
                  rx="1.5"
                  fill={fill()}
                  stroke={edge()}
                  stroke-width="1.5"
                />
                <line
                  x1={BAY / 2}
                  y1="76"
                  x2={BAY / 2}
                  y2="88"
                  stroke={edge()}
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </g>
            </g>
          )}
        </For>
      </g>
    </svg>
  )
}

export function Example() {
  return (
    <div style={{ width: "min(100%, 56rem)", "min-width": "0" }}>
      <ProductConfigurator
        name="Tessel Shelf"
        description="Modular bays that grow with the room."
        basePrice={480}
        options={options}
        addOns={addOns}
        discounts={[
          { minQuantity: 2, percent: 5 },
          { minQuantity: 4, percent: 10 },
        ]}
        maxQuantity={6}
        defaultValue={{ selections: { finish: "oak", width: "120", base: "legs" } }}
        delivery="Ships in 2–3 weeks"
        preview={(state) => <Shelf state={state} />}
        onAction={(quote) =>
          new Promise<string>((resolve) => setTimeout(() => resolve(`Added ${quote.quantity} to cart`), 600))
        }
      />
    </div>
  )
}
