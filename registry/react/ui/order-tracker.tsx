"use client"
import { useId, useState } from "react"
import { Button } from "./button"
import { Toggle } from "./toggle"
import {
  orderItemCount,
  orderSelected,
  orderStageHeadline,
  orderStageIndex,
  orderStageLabel,
  orderStages,
  type OrderShipment,
  type OrderTrackerProps,
} from "@/lib/sodium-order-tracker"
import "./order-tracker.css"

export type {
  OrderTrackerProps,
  OrderShipment,
  OrderItem,
  OrderCheckpoint,
  OrderStage,
} from "@/lib/sodium-order-tracker"

function ParcelIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 7 9-4 9 4v10l-9 4-9-4V7Z" />
      <path d="m3 7 9 4 9-4M12 11v10m-4.5-16 9 4" />
    </svg>
  )
}
function TickIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4 8 2.5 2.5L12 5" />
    </svg>
  )
}
function Chevron() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 4 4 4-4 4" />
    </svg>
  )
}

export function OrderTracker(props: OrderTrackerProps) {
  const id = useId()
  const [selected, setSelected] = useState<string | undefined>(() => props.defaultShipmentId)
  const [item, setItem] = useState<string | null>(() => props.defaultItemId ?? null)
  const [pending, setPending] = useState<string[]>([])
  const [notices, setNotices] = useState<Record<string, { message: string; error?: boolean }>>({})
  const current = orderSelected(props.shipments, props.shipmentId ?? selected)
  const currentItem = current?.items.find((value) => value.id === (props.itemId !== undefined ? props.itemId : item))
  const position = current ? orderStageIndex(current.stage) : 0

  function selectShipment(shipmentId: string) {
    if (props.shipmentId === undefined) setSelected(shipmentId)
    if (props.itemId === undefined) setItem(null)
    props.onShipmentChange?.(shipmentId)
    props.onItemChange?.(null)
  }
  function selectItem(itemId: string) {
    const next = currentItem?.id === itemId ? null : itemId
    if (props.itemId === undefined) setItem(next)
    props.onItemChange?.(next)
  }
  async function request(current: OrderShipment) {
    if (!props.onRequestUpdate || pending.includes(current.id)) return
    setPending((ids) => [...ids, current.id])
    try {
      const response = await props.onRequestUpdate(current)
      setNotices((old) => ({
        ...old,
        [current.id]: { message: typeof response === "string" && response ? response : "Update requested" },
      }))
    } catch {
      setNotices((old) => ({
        ...old,
        [current.id]: { message: "Could not request an update. Try again.", error: true },
      }))
    } finally {
      setPending((ids) => ids.filter((value) => value !== current.id))
    }
  }

  return (
    <section data-slot="order-tracker" data-sodium-block="" aria-labelledby={`${id}-title`}>
      <header data-slot="order-tracker-header">
        <div>
          <h2 data-slot="order-tracker-title" id={`${id}-title`}>
            Order {props.orderNumber}
          </h2>
          {props.placed ? <span data-sd-order-muted="">Ordered {props.placed}</span> : null}
        </div>
        <span data-sd-order-count="">
          {props.shipments.length} {props.shipments.length === 1 ? "parcel" : "parcels"}
        </span>
      </header>
      {props.shipments.length > 1 ? (
        <div data-slot="order-tracker-parcels" role="group" aria-label="Shipments">
          {props.shipments.map((value) => (
            <Toggle
              key={value.id}
              size="md"
              pressed={current?.id === value.id}
              onPressedChange={() => selectShipment(value.id)}
              aria-label={value.label}
            >
              <ParcelIcon />
              <span>{value.label}</span>
              <span data-sd-order-item-count="">{orderItemCount(value)}</span>
            </Toggle>
          ))}
        </div>
      ) : null}
      {current ? (
        <>
          <div data-slot="order-tracker-status" data-stage={current.stage} data-alert={current.alert ? "" : undefined}>
            <div data-sd-order-status-icon="">{current.stage === "delivered" ? <TickIcon /> : <ParcelIcon />}</div>
            <div data-sd-order-status-copy="">
              <p data-sd-order-muted="">{current.stage === "delivered" ? "Delivered" : "Estimated delivery"}</p>
              <h3 data-sd-order-arrival="">{current.arrival}</h3>
              {current.stage !== "delivered" ? (
                <p data-sd-order-status-headline="">{orderStageHeadline[current.stage]}</p>
              ) : null}
              {current.alert ? <p data-sd-order-alert="">{current.alert}</p> : null}
            </div>
            {props.onRequestUpdate ? (
              <Button
                size="sm"
                variant="outline"
                aria-label={props.requestLabel ?? "Request delivery update"}
                disabled={pending.includes(current.id)}
                onClick={() => request(current)}
              >
                {props.requestLabel ?? "Request update"}
              </Button>
            ) : null}
          </div>
          <ol
            data-slot="order-tracker-progress"
            aria-label="Shipment progress"
            style={{ "--sd-order-progress": position / (orderStages.length - 1) } as React.CSSProperties}
          >
            {orderStages.map((stage, index) => (
              <li
                key={stage}
                data-sd-order-step=""
                data-state={index < position ? "complete" : index === position ? "active" : "upcoming"}
                aria-current={index === position ? "step" : undefined}
              >
                <span data-sd-order-step-mark="" aria-hidden="true">
                  <TickIcon />
                </span>
                <span>{orderStageLabel[stage]}</span>
              </li>
            ))}
          </ol>
          {notices[current.id] ? (
            <div data-slot="order-tracker-notice" data-error={notices[current.id].error ? "" : undefined} role="status">
              {notices[current.id].message}
            </div>
          ) : null}
          <div data-slot="order-tracker-body">
            <div data-slot="order-tracker-history">
              <h3 data-slot="order-tracker-subtitle">Tracking history</h3>
              {current.checkpoints.length > 0 ? (
                <ol data-sd-order-history="" aria-label="Tracking checkpoints">
                  {current.checkpoints.map((entry, index) => (
                    <li key={entry.id} data-sd-order-checkpoint="" data-latest={index === 0 ? "" : undefined}>
                      <span data-sd-order-checkpoint-dot="" aria-hidden="true" />
                      <div>
                        <strong>{entry.title}</strong>
                        <span data-sd-order-muted="">
                          {entry.time}
                          {entry.location ? <> · {entry.location}</> : null}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p data-slot="order-tracker-empty">No tracking history yet</p>
              )}
              <dl data-sd-order-shipping="">
                {current.carrier ? (
                  <div>
                    <dt>Carrier</dt>
                    <dd>{current.carrier}</dd>
                  </div>
                ) : null}
                {current.trackingNumber ? (
                  <div>
                    <dt>Tracking number</dt>
                    <dd data-sd-order-tracking-number="">{current.trackingNumber}</dd>
                  </div>
                ) : null}
                {current.destination ? (
                  <div>
                    <dt>Destination</dt>
                    <dd>{current.destination}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
            <div data-slot="order-tracker-items">
              <h3 data-slot="order-tracker-subtitle">
                In this parcel <span data-sd-order-count="">{orderItemCount(current)}</span>
              </h3>
              <ul data-sd-order-items="">
                {current.items.length ? (
                  current.items.map((entry) => (
                    <li key={entry.id}>
                      <Toggle
                        size="md"
                        pressed={currentItem?.id === entry.id}
                        aria-label={`View item: ${entry.name}`}
                        onPressedChange={() => selectItem(entry.id)}
                        data-sd-order-item=""
                      >
                        <span data-sd-order-thumb="">
                          {entry.image ? <img src={entry.image} alt="" /> : <ParcelIcon />}
                        </span>
                        <span data-sd-order-item-text="">
                          <strong>{entry.name}</strong>
                          <span data-sd-order-muted="">
                            {entry.variant ?? "Standard"} · Qty {entry.quantity}
                          </span>
                        </span>
                        <span data-sd-order-chevron="">
                          <Chevron />
                        </span>
                      </Toggle>
                    </li>
                  ))
                ) : (
                  <li data-slot="order-tracker-empty">No items in this parcel</li>
                )}
              </ul>
              {currentItem ? (
                <div key={currentItem.id} data-sd-order-item-details="" aria-live="polite">
                  <strong>{currentItem.name}</strong>
                  <p>{currentItem.detail ?? `Quantity ${currentItem.quantity}`}</p>
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <p data-slot="order-tracker-empty">No shipments yet</p>
      )}
    </section>
  )
}
