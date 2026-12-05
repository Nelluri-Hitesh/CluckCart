"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { STATUS_FLOW, STATUS_LABEL, statusTone } from "@/lib/order-status";
import { DeliveryTrackingMap } from "./delivery-tracking-map";
import { useToast } from "./providers";

type OrderStatus = keyof typeof statusTone;

type Props = {
  orderId: string;
  orderNumber: string;
  initialStatus: OrderStatus;
  paymentMethod: string;
  deliveryDate: string;
  slotLabel: string;
  placed?: boolean;
  hubLat: number;
  hubLng: number;
  destLat: number;
  destLng: number;
  destLabel: string;
  initialRider: { name: string; phone: string } | null;
};

export function OrderTrackingClient({
  orderId,
  orderNumber,
  initialStatus,
  paymentMethod,
  deliveryDate,
  slotLabel,
  placed,
  hubLat,
  hubLng,
  destLat,
  destLng,
  destLabel,
  initialRider,
}: Props) {
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [rider, setRider] = useState(initialRider);
  const toast = useToast();

  // Show notification popup when arriving right after placing an order
  useEffect(() => {
    if (placed && initialStatus !== "cancelled") {
      toast(`Order ${orderNumber} placed! Live delivery tracking is active.`, "ok");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll live order status & rider assignment every 10 seconds
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data.order?.status) setStatus(data.order.status);
        if (data.rider !== undefined) setRider(data.rider);
      } catch {
        // Ignore transient network errors
      }
    }, 10000);
    return () => clearInterval(id);
  }, [orderId]);

  const flow = STATUS_FLOW.filter((s) => paymentMethod === "online" || s !== "payment_confirmed");
  const currentIdx = Math.max(0, (flow as readonly string[]).indexOf(status));

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      {placed && status !== "cancelled" && (
        <div className="anim-pop rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
          <p className="text-lg font-extrabold text-emerald-900">🎉 Payment &amp; Order Confirmed!</p>
          <p className="mt-1 text-sm text-emerald-800">
            Order <b>{orderNumber}</b> is confirmed. Track your delivery partner below.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Live delivery tracking</h1>
          <p className="text-sm text-muted">
            Order {orderNumber} · {deliveryDate} ({slotLabel})
          </p>
        </div>
        <span className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ${statusTone[status]}`}>
          {STATUS_LABEL[status]}
        </span>
      </div>

      {/* Live Delivery Boy Map */}
      <DeliveryTrackingMap
        hubLat={hubLat}
        hubLng={hubLng}
        destLat={destLat}
        destLng={destLng}
        status={status}
        riderName={rider?.name}
        destLabel={destLabel}
      />

      {/* Delivery Boy Info */}
      <div className="card p-5">
        {rider ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-xl">🛵</div>
              <div>
                <p className="font-extrabold text-ink">{rider.name}</p>
                <p className="text-xs text-muted">Your Chicken Mart delivery partner</p>
              </div>
            </div>
            <a href={`tel:+91${rider.phone}`} className="btn-dark">
              Call delivery partner
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-surface text-xl">🛵</div>
            <div>
              <p className="font-bold text-ink">Assigning a delivery partner</p>
              <p className="text-xs text-muted">
                As soon as your fresh chicken is packed, a rider near {destLabel} will pick it up.
              </p>
            </div>
          </div>
        )}

        {/* Compact Progress Steps */}
        {status !== "cancelled" && (
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {flow.map((s, idx) => {
              const done = idx <= currentIdx;
              return (
                <div
                  key={s}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    done ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-line bg-surface/50 text-muted"
                  }`}
                >
                  {done ? "✓ " : `${idx + 1}. `}
                  {STATUS_LABEL[s]}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Navigation to User Dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link href="/account" className="btn-primary flex-1 justify-center py-3 text-center">
          Go to User Dashboard
        </Link>
        <Link href={`/orders/${orderId}`} className="btn-outline py-3">
          View order details
        </Link>
      </div>
    </div>
  );
}
