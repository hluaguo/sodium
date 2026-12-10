import { createEffect, For } from "solid-js"
import { Toggle } from "@ui-sdk/solid/toggle"
import { drawShelf } from "@/lib/sodium-tessel-shelf"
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
  { id: "doors", label: "Cabinet doors", price: 90, detail: "Click a door to swing it open or closed" },
  { id: "back", label: "Back panel", price: 35, detail: "For freestanding use in open rooms" },
]

function Shelf(props: { state: ProductPreviewState }) {
  let root!: HTMLDivElement
  createEffect(
    () => ({
      width: Number(props.state.selections.width),
      finish: props.state.selections.finish,
      base: props.state.selections.base,
      doors: props.state.addOns.includes("doors"),
      back: props.state.addOns.includes("back"),
    }),
    (options) => drawShelf(root, options),
  )
  return (
    <div ref={root} data-tessel-shelf="">
      <canvas
        width={840}
        height={600}
        role="img"
        aria-label={`${props.state.choices.finish?.label} shelf, ${props.state.choices.width?.label} wide, ${props.state.choices.base?.label}${props.state.addOns.includes("doors") ? ", hinged cabinet doors" : ""}${props.state.addOns.includes("back") ? ", back panel" : ""}`}
      />
      <For
        each={
          props.state.addOns.includes("doors") ? [0, 1, 2, 3].slice(0, Number(props.state.selections.width) / 40) : []
        }
      >
        {(bay) => (
          <Toggle data-tessel-door={bay} aria-label={`Bay ${bay + 1} door open`}>
            <span data-tessel-leaf="" aria-hidden="true">
              <canvas />
            </span>
          </Toggle>
        )}
      </For>
    </div>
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
        defaultValue={{ selections: { finish: "oak", width: "120", base: "legs" }, addOns: ["doors"] }}
        delivery="Ships in 2–3 weeks"
        preview={(state) => <Shelf state={state} />}
        onAction={(quote) =>
          new Promise<string>((resolve) => setTimeout(() => resolve(`Added ${quote.quantity} to cart`), 600))
        }
      />
    </div>
  )
}
