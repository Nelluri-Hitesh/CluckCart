import { DeliveryLocationClient } from "@/components/delivery-location-client";

export const metadata = {
  title: "Delivery Location — Chicken Mart",
};

export default function DeliveryLocationPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <DeliveryLocationClient />
    </main>
  );
}
