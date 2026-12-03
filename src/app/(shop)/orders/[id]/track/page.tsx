import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderTrackingClient } from "@/components/order-tracking-client";
import { HYDERABAD_CENTER, HYDERABAD_LOCATIONS } from "@/lib/hyderabad-locations";
import { getOrderDetail } from "@/lib/order-queries";
import { requirePage } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Track Delivery" };

// Chicken Mart central dispatch hub (Madhapur / HITEC City)
const HUB_COORDS = { lat: 17.4483, lng: 78.3915 };

export default async function TrackOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requirePage(["customer"], `/orders/${id}/track`);
  const detail = isUuid(id) ? await getOrderDetail(id, user.id) : null;
  if (!detail) notFound();

  const { order, rider } = detail;
  const a = order.address;

  // Use saved address coordinates, or fall back to matching Hyderabad zone / center
  const matchedZone = HYDERABAD_LOCATIONS.find((l) => l.pincode === a.pincode);
  const destLat = a.latitude ?? matchedZone?.coords.lat ?? HYDERABAD_CENTER.lat;
  const destLng = a.longitude ?? matchedZone?.coords.lng ?? HYDERABAD_CENTER.lng;
  const destLabel = [a.line1, a.area, a.city, a.pincode].filter(Boolean).join(", ");

  return (
    <OrderTrackingClient
      orderId={order.id}
      orderNumber={order.orderNumber}
      initialStatus={order.status}
      paymentMethod={order.paymentMethod}
      deliveryDate={order.deliveryDate}
      slotLabel={order.slotLabel}
      placed={sp.placed === "1"}
      hubLat={HUB_COORDS.lat}
      hubLng={HUB_COORDS.lng}
      destLat={destLat}
      destLng={destLng}
      destLabel={destLabel}
      initialRider={rider ? { name: rider.name, phone: rider.phone } : null}
    />
  );
}
