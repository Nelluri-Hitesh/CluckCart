import type { Metadata } from "next";
import Link from "next/link";
import { HyderabadMap } from "@/components/hyderabad-map";
import { HYDERABAD_LOCATIONS } from "@/lib/hyderabad-locations";
import { ClockIcon, ShieldIcon, TruckIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Live Hyderabad Delivery Coverage & Google Map | CluckCart",
  description:
    "Explore CluckCart's real-world delivery coverage across Hyderabad, Telangana, India. Interactive Google Maps showing HITEC City, Gachibowli, Madhapur, Jubilee Hills, Banjara Hills, Charminar, Secunderabad, and RGIA Airport.",
};

export default function DeliveryCoveragePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <span className="text-ink">Hyderabad Delivery Map</span>
      </div>

      {/* Header Banner */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">
            <span>🗺️</span> Official Google Maps Platform
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Hyderabad Delivery Coverage
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Real geographical map of Hyderabad, Telangana, India (17.3850° N, 78.4867° E).
            Same-day farm-fresh chicken delivered to your door across all major IT corridors, residential neighborhoods, and historical landmarks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-forest">
            <TruckIcon size={16} /> 19+ Hubs Active
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-brand">
            <ClockIcon size={16} /> 30–45 Mins Express
          </span>
        </div>
      </div>

      {/* Interactive Map Component */}
      <HyderabadMap height="640px" className="mb-10" />

      {/* Landmark & Zone Directory */}
      <div className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink">
            Key Service Hubs Across Hyderabad
          </h2>
          <p className="mt-1 text-sm text-muted">
            Click any area on the map above or explore neighborhood delivery schedules below.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HYDERABAD_LOCATIONS.map((loc) => (
            <div
              key={loc.id}
              className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:shadow-md hover:border-brand/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-muted uppercase">
                    {loc.tag}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700">
                    ⚡ {loc.deliveryTime}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-ink">{loc.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {loc.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {loc.highlights.map((h) => (
                    <span
                      key={h}
                      className="rounded-lg bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink/75"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
                <span className="text-xs font-bold text-muted">
                  PIN: <span className="text-ink">{loc.pincode}</span>
                </span>
                <Link
                  href="/products"
                  className="rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand/90"
                >
                  Order in {loc.name.split(" ")[0]}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delivery Guarantee and Quality Section */}
      <div className="rounded-3xl bg-forest-dark p-6 text-white sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldIcon size={14} /> 100% Farm Fresh Guarantee
          </span>
          <h2 className="mt-3 text-2xl font-black sm:text-3xl">
            Cold-Chain Delivery Right to Your Kitchen Door
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
            Every order is freshly butchered and packaged in food-grade insulated thermal bags.
            Our dedicated in-house delivery fleet navigates Hyderabad&apos;s roads, flyovers, and expressways daily to ensure your chicken arrives at peak freshness.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary px-6 py-3 text-sm">
              Explore Fresh Cuts
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
