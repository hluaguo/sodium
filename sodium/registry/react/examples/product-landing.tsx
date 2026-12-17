"use client"

import { ProductLanding } from "@/components/ui/product-landing"
import type { ProductOption } from "@/components/ui/product-configurator"
import { downloadText } from "@/lib/sodium-download-text"
import { drawSpeaker } from "@/lib/sodium-speaker"

const options: ProductOption[] = [
  {
    id: "finish",
    label: "Finish",
    display: "swatch",
    choices: [
      { value: "silver", label: "Silver", swatch: "#bdbdbd" },
      { value: "graphite", label: "Graphite", swatch: "#333", price: 30 },
      { value: "chalk", label: "Chalk", swatch: "#f9f9f9", price: 20 },
    ],
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <ProductLanding
      headingLevel={props.headingLevel}
      brand="Morrow"
      inside="A floating aluminum dial sits above twin drivers. The perforated shell disperses sound in every direction."
      logo={
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="1" y="7" width="6" height="10" rx="3" />
          <rect x="9" y="2" width="6" height="20" rx="3" />
          <rect x="17" y="5" width="6" height="14" rx="3" />
        </svg>
      }
      product={{
        name: "Studio One",
        description: "Wireless stereo in spun aluminum. One dial for the whole room.",
        basePrice: 349,
        locale: "en-US",
        options,
        addOns: [{ id: "stand", label: "Desk stand", detail: "Tilts the speaker up by 12°", price: 45 }],
        maxQuantity: 8,
        preview: (state) => (
          <span
            data-sd-speaker=""
            data-finish={state.selections.finish}
            role="img"
            aria-label={`Studio One in ${state.choices.finish.label}`}
          >
            <canvas data-speaker-part="shadow" width={560} height={560} ref={drawSpeaker} />
            <span data-sd-speaker-shell="">
              <canvas data-speaker-part="silver" width={1080} height={1080} ref={drawSpeaker} />
              <canvas data-speaker-part="graphite" width={1080} height={1080} ref={drawSpeaker} />
              <canvas data-speaker-part="chalk" width={1080} height={1080} ref={drawSpeaker} />
            </span>
            <canvas data-speaker-part="driver" width={840} height={840} ref={drawSpeaker} />
            <canvas data-speaker-part="cap" width={1080} height={1080} ref={drawSpeaker} />
          </span>
        ),
        actionLabel: "Download quote",
        onAction: (quote, { configuration }) => {
          const finish = options[0].choices.find((choice) => choice.value === configuration.selections.finish)
          const lines = quote.lines.map((line) => `${line.label}  $${line.amount}`)
          if (finish && !finish.price) lines.push(`Finish: ${finish.label}  $0`)
          const text = [
            "Morrow Studio One",
            "Price per speaker",
            ...lines,
            `Quantity  ${quote.quantity}`,
            `Total  USD ${quote.total}`,
          ]
          downloadText("studio-one.txt", text.join("\n"), "text/plain;charset=utf-8")
          return "Quote downloaded"
        },
      }}
      headline="Stereo on a single shelf."
      questions={[
        {
          question: "Can I use Studio One without Wi-Fi?",
          answer: "Yes. Hold the dial for three seconds to pair over Bluetooth, or use the 3.5 mm input on the back.",
        },
        {
          question: "Where should I place the speaker?",
          answer:
            "Leave a hand’s width between the speaker and the wall. On a low desk, the optional stand angles the drivers toward your ears.",
        },
        {
          question: "What comes in the box?",
          answer:
            "Each speaker comes with a braided power cable and a quick start guide. The desk stand is sold separately.",
        },
      ]}
      specs={[
        { label: "Stereo output", value: "2 × 30 W" },
        { label: "Driver diameter", value: "80 mm" },
        { label: "Cabinet diameter", value: "21 cm" },
      ]}
    />
  )
}
