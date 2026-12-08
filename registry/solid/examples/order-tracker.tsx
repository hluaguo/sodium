import { OrderTracker, type OrderShipment } from "@/components/ui/order-tracker"

const shipments: OrderShipment[] = [
  {
    id: "parcel-1",
    label: "Parcel 1",
    stage: "shipped",
    arrival: "Tue, 8 Dec",
    carrier: "Parcel service",
    trackingNumber: "PX 8420 3196",
    destination: "Studio reception",
    checkpoints: [
      { id: "c3", title: "Departed sorting facility", time: "Today, 09:20", location: "North depot" },
      { id: "c2", title: "Collected by carrier", time: "Sat, 16:42" },
      { id: "c1", title: "Order packed", time: "Sat, 14:10" },
    ],
    items: [
      {
        id: "lamp",
        name: "Desk lamp",
        quantity: 1,
        variant: "Graphite",
        detail: "Adjustable task light with a matte finish. Packed in a protective sleeve.",
      },
      {
        id: "tray",
        name: "Stationery tray",
        quantity: 2,
        variant: "Stone",
        detail: "Stackable desk organizer. Both pieces ship together.",
      },
    ],
  },
  {
    id: "parcel-2",
    label: "Parcel 2",
    stage: "delivered",
    arrival: "Sun, 6 Dec",
    carrier: "Parcel service",
    trackingNumber: "PX 8420 3197",
    destination: "Studio reception",
    checkpoints: [
      { id: "d4", title: "Delivered to reception", time: "Sun, 11:04" },
      { id: "d3", title: "Out for delivery", time: "Sun, 08:10" },
      { id: "d2", title: "Departed sorting facility", time: "Sat, 18:30", location: "South depot" },
    ],
    items: [
      {
        id: "notebook",
        name: "Grid notebook",
        quantity: 1,
        variant: "A5 · Soft cover",
        detail: "96 dot-grid pages with a lay-flat binding.",
      },
    ],
  },
]

export function Example() {
  return (
    <OrderTracker
      orderNumber="#4816"
      placed="4 Dec"
      shipments={shipments}
      onRequestUpdate={(shipment) => `Delivery status checked for ${shipment.label.toLowerCase()}`}
    />
  )
}
