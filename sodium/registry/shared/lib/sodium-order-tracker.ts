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
  arrival: string
  carrier?: string
  trackingNumber?: string
  destination?: string
  alert?: string
  checkpoints: OrderCheckpoint[]
  items: OrderItem[]
}
export type OrderTrackerProps = {
  orderNumber: string
  placed?: string
  shipments: OrderShipment[]
  shipmentId?: string
  defaultShipmentId?: string
  onShipmentChange?: (id: string) => void
  itemId?: string | null
  defaultItemId?: string | null
  onItemChange?: (id: string | null) => void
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
