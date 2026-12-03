"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type LType from "leaflet";

type Props = {
  hubLat: number;
  hubLng: number;
  destLat: number;
  destLng: number;
  status: string;
  riderName?: string | null;
  destLabel: string;
};

function riderProgressForStatus(status: string): number {
  switch (status) {
    case "placed":
    case "payment_confirmed":
      return 0.05;
    case "preparing":
      return 0.15;
    case "packed":
      return 0.28;
    case "out_for_delivery":
      return 0.68;
    case "delivered":
      return 1;
    default:
      return 0.1;
  }
}

export function DeliveryTrackingMap({
  hubLat,
  hubLng,
  destLat,
  destLng,
  status,
  riderName,
  destLabel,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const riderMarkerRef = useRef<LType.Marker | null>(null);

  const progress = riderProgressForStatus(status);
  const riderLat = hubLat + (destLat - hubLat) * progress;
  const riderLng = hubLng + (destLng - hubLng) * progress;

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [(hubLat + destLat) / 2, (hubLng + destLng) / 2],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      // Route line
      const route = L.polyline(
        [
          [hubLat, hubLng],
          [destLat, destLng],
        ],
        { color: "#e11d48", weight: 3, dashArray: "6 8", opacity: 0.75 }
      ).addTo(map);

      // Store / Dispatch Hub Marker
      const hubIcon = L.divIcon({
        className: "",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#0f172a;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);margin-bottom:2px;">🍗 Chicken Mart Hub</div>
          <div style="width:14px;height:14px;border-radius:9999px;background:#0f172a;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker([hubLat, hubLng], { icon: hubIcon }).addTo(map);

      // Customer Destination Marker
      const destIcon = L.divIcon({
        className: "",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#059669;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);margin-bottom:2px;">📍 Your location</div>
          <div style="width:16px;height:16px;border-radius:9999px;background:#059669;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker([destLat, destLng], { icon: destIcon })
        .bindPopup(`<b>Delivery address</b><br/>${destLabel}`)
        .addTo(map);

      // Delivery Boy Live Marker
      const riderIcon = L.divIcon({
        className: "",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="background:#e11d48;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 8px rgba(225,29,72,.45);margin-bottom:2px;">🛵 ${riderName || "Delivery Partner"}</div>
          <div style="width:22px;height:22px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 0 0 5px rgba(225,29,72,.22);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      riderMarkerRef.current = L.marker([riderLat, riderLng], { icon: riderIcon }).addTo(map);

      map.fitBounds(route.getBounds().pad(0.25));
      mapRef.current = map;
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        riderMarkerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (riderMarkerRef.current) {
      riderMarkerRef.current.setLatLng([riderLat, riderLng]);
    }
  }, [riderLat, riderLng]);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-slate-100">
      <div ref={containerRef} className="h-80 w-full z-0" />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-white px-4 py-2 text-xs text-muted">
        <span>Live route from Chicken Mart Hub to your delivery address</span>
        <span className="font-semibold text-ink">
          {status === "delivered"
            ? "Arrived at your doorstep"
            : status === "out_for_delivery"
              ? "Rider is on the way"
              : "Preparing at Chicken Mart Hub"}
        </span>
      </div>
    </div>
  );
}
