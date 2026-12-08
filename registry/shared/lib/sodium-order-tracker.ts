/** Pure display and selection helpers for the OrderTracker composition. */
export const orderStages = ["processing", "shipped", "out-for-delivery", "delivered"] as const
export type OrderStage = (typeof orderStages)[number]
export const orderStageLabel: Record<OrderStage, string> = {
  processing: "Preparing",
  shipped: "Shipped",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
}
export const orderStageHeadline: Record<OrderStage, string> = {
  processing: "Preparing your parcel",
  shipped: "On the way",
  "out-for-delivery": "Arriving today",
  delivered: "Delivered",
}

export type OrderItem = {
  id: string
  name: string
  quantity: number
  variant?: string
  detail?: string
  /** Optional image URL. Without it, a neutral package glyph is shown. */
  image?: string
}
export type OrderCheckpoint = {
  id: string
  title: string
  time: string
  location?: string
}
export type OrderShipment = {
  id: string
  label: string
  stage: OrderStage
  /** Human-readable arrival window; e.g. "Tue, 8 Dec". */
  arrival: string
  carrier?: string
  trackingNumber?: string
  /** Non-sensitive delivery destination label supplied by the application. */
  destination?: string
  /** Delay or exception message; does not change the last confirmed stage. */
  alert?: string
  /** In most-recent-first order. */
  checkpoints: OrderCheckpoint[]
  items: OrderItem[]
}
export type OrderTrackerProps = {
  orderNumber: string
  placed?: string
  shipments: OrderShipment[]
  /** Controlled selected shipment. */
  shipmentId?: string
  defaultShipmentId?: string
  onShipmentChange?: (id: string) => void
  /** Controlled selected item within the active shipment. */
  itemId?: string | null
  defaultItemId?: string | null
  onItemChange?: (id: string | null) => void
  /** Optional local or application-provided action. Return a Promise to show pending state. */
  onRequestUpdate?: (shipment: OrderShipment) => unknown
  requestLabel?: string
}
export function orderStageIndex(stage: OrderStage) {
  return Math.max(0, orderStages.indexOf(stage))
}
export function orderItemCount(shipment: OrderShipment) {
  return shipment.items.reduce((count, item) => count + Math.max(0, item.quantity), 0)
}
export function orderSelected(shipments: OrderShipment[], preferred?: string) {
  return shipments.find((shipment) => shipment.id === preferred) ?? shipments[0]
}
