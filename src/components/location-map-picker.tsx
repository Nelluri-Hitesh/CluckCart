"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type LType from "leaflet";

type Props = {
  deliveryLat: number;
  deliveryLng: number;
  currentLat?: number | null;
  currentLng?: number | null;
  currentAccuracy?: number | null;
  onSelectLocation: (lat: number, lng: number) => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
};

export function LocationMapPicker({
  deliveryLat,
  deliveryLng,
  currentLat,
  currentLng,
  currentAccuracy,
  onSelectLocation,
  onUseCurrentLocation,
  locating,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const deliveryMarkerRef = useRef<LType.Marker | null>(null);
  const currentMarkerRef = useRef<LType.Marker | null>(null);
  const accuracyCircleRef = useRef<LType.Circle | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [deliveryLat, deliveryLng],
        zoom: 16,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const deliveryIcon = L.divIcon({
        className: "",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#e11d48;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);margin-bottom:2px;">Deliver here</div>
          <div style="width:20px;height:20px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([deliveryLat, deliveryLng], {
        icon: deliveryIcon,
        draggable: true,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onSelectRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on("click", (e: LType.LeafletMouseEvent) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([lat, lng]);
        onSelectRef.current(lat, lng);
      });

      mapRef.current = map;
      deliveryMarkerRef.current = marker;
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        deliveryMarkerRef.current = null;
        currentMarkerRef.current = null;
        accuracyCircleRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update delivery pin when coordinates change externally (search / autofill)
  useEffect(() => {
    const map = mapRef.current;
    const marker = deliveryMarkerRef.current;
    if (!map || !marker) return;
    const current = marker.getLatLng();
    if (Math.abs(current.lat - deliveryLat) > 0.00001 || Math.abs(current.lng - deliveryLng) > 0.00001) {
      marker.setLatLng([deliveryLat, deliveryLng]);
      map.setView([deliveryLat, deliveryLng], Math.max(map.getZoom(), 16), { animate: true });
    }
  }, [deliveryLat, deliveryLng]);

  // Show/update user's exact current GPS location blue dot + accuracy circle
  useEffect(() => {
    let cancelled = false;
    async function updateCurrentDot() {
      const map = mapRef.current;
      if (!map || currentLat == null || currentLng == null) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;

      if (!currentMarkerRef.current) {
        const gpsIcon = L.divIcon({
          className: "",
          html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,.25);transform:translate(-50%,-50%);"></div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        currentMarkerRef.current = L.marker([currentLat, currentLng], {
          icon: gpsIcon,
          interactive: false,
        })
          .bindTooltip("Your current location", { direction: "top" })
          .addTo(map);
      } else {
        currentMarkerRef.current.setLatLng([currentLat, currentLng]);
      }

      if (currentAccuracy && currentAccuracy > 0 && currentAccuracy < 5000) {
        if (!accuracyCircleRef.current) {
          accuracyCircleRef.current = L.circle([currentLat, currentLng], {
            radius: currentAccuracy,
            color: "#2563eb",
            weight: 1,
            fillColor: "#3b82f6",
            fillOpacity: 0.12,
            interactive: false,
          }).addTo(map);
        } else {
          accuracyCircleRef.current.setLatLng([currentLat, currentLng]);
          accuracyCircleRef.current.setRadius(currentAccuracy);
        }
      }
    }
    updateCurrentDot();
    return () => {
      cancelled = true;
    };
  }, [currentLat, currentLng, currentAccuracy]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-slate-100">
      <div ref={containerRef} className="h-64 w-full z-0" />
      {onUseCurrentLocation && (
        <button
          type="button"
          onClick={onUseCurrentLocation}
          disabled={locating}
          className="absolute right-2.5 top-2.5 z-[400] flex items-center gap-1.5 rounded-full border border-line bg-white/95 px-3 py-1.5 text-xs font-bold text-ink shadow-md backdrop-blur transition hover:bg-white disabled:opacity-60 cursor-pointer"
        >
          <span>📍</span>
          <span>{locating ? "Locating…" : "My exact location"}</span>
        </button>
      )}
      <div className="border-t border-line bg-white px-3 py-1.5 text-[11px] text-muted flex flex-wrap items-center justify-between gap-2">
        <span>Tap anywhere or drag the red pin to choose where to deliver.</span>
        <span className="font-mono text-[10px]">
          {deliveryLat.toFixed(5)}, {deliveryLng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
