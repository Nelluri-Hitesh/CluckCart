"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useToast } from "@/components/providers";
import {
  type HyderabadLocation,
  HYDERABAD_CENTER,
  HYDERABAD_DEFAULT_ZOOM,
  HYDERABAD_LOCATIONS,
} from "@/lib/hyderabad-locations";

export {
  type HyderabadLocation,
  HYDERABAD_CENTER,
  HYDERABAD_DEFAULT_ZOOM,
  HYDERABAD_LOCATIONS,
};

interface HyderabadMapProps {
  height?: string;
  className?: string;
  interactive?: boolean;
  showLandmarkChips?: boolean;
  showCoverageStats?: boolean;
  showControls?: boolean;
  selectedLocationId?: string;
  onSelectLocation?: (loc: HyderabadLocation) => void;
}

export function HyderabadMap({
  height = "520px",
  className = "",
  interactive = true,
  showLandmarkChips = true,
  showCoverageStats = true,
  showControls = true,
  selectedLocationId,
  onSelectLocation,
}: HyderabadMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const [activeLocation, setActiveLocation] = useState<HyderabadLocation | null>(null);
  const [mapMode, setMapMode] = useState<"roadmap" | "satellite">("roadmap");
  const [currentZoom, setCurrentZoom] = useState(HYDERABAD_DEFAULT_ZOOM);
  const [apiKeyAvailable, setApiKeyAvailable] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isApiLoaded, setIsApiLoaded] = useState(false);

  const { setLoc } = useLocation();
  const toast = useToast();

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";

  // Initialize or focus on location
  const focusOnLocation = useCallback(
    (loc: HyderabadLocation | null) => {
      setActiveLocation(loc);
      if (loc && onSelectLocation) {
        onSelectLocation(loc);
      }

      if (mapInstanceRef.current) {
        if (loc) {
          mapInstanceRef.current.panTo(loc.coords);
          mapInstanceRef.current.setZoom(loc.zoom);

          // Find matching marker and trigger click
          const marker = markersRef.current.find(
            (m) => m.getTitle() === loc.name
          );
          if (marker && infoWindowRef.current) {
            infoWindowRef.current.setContent(createInfoWindowContent(loc));
            infoWindowRef.current.open(mapInstanceRef.current, marker);
          }
        } else {
          mapInstanceRef.current.panTo(HYDERABAD_CENTER);
          mapInstanceRef.current.setZoom(HYDERABAD_DEFAULT_ZOOM);
          infoWindowRef.current?.close();
        }
      }
    },
    [onSelectLocation]
  );

  // Sync external selectedLocationId
  useEffect(() => {
    if (selectedLocationId) {
      const match = HYDERABAD_LOCATIONS.find((l) => l.id === selectedLocationId);
      if (match) focusOnLocation(match);
    }
  }, [selectedLocationId, focusOnLocation]);

  // Create InfoWindow HTML content
  function createInfoWindowContent(loc: HyderabadLocation) {
    const highlightsHtml = loc.highlights
      .map(
        (h) =>
          `<span style="display:inline-block;background:#f3f4f6;border-radius:9999px;padding:2px 8px;font-size:11px;font-weight:600;color:#374151;margin:2px;">${h}</span>`
      )
      .join("");

    return `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:260px;padding:4px 0;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
          <span style="font-size:16px;">🍗</span>
          <strong style="font-size:15px;color:#111827;font-weight:700;">${loc.name}</strong>
        </div>
        <p style="font-size:12px;color:#4b5563;margin:0 0 6px 0;line-height:1.4;">${loc.description}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:6px 8px;margin-bottom:8px;">
          <span style="font-size:12px;color:#065f46;font-weight:600;">⚡ ${loc.deliveryTime}</span>
          <span style="font-size:11px;color:#047857;font-weight:500;">PIN: ${loc.pincode}</span>
        </div>
        <div style="margin-bottom:8px;">${highlightsHtml}</div>
        <div style="display:flex;gap:6px;">
          <a href="/products" style="flex:1;background:#e11d48;color:#ffffff;text-align:center;padding:7px 10px;border-radius:8px;font-size:12px;font-weight:700;text-decoration:none;display:block;">
            Order in ${loc.name.split(" ")[0]}
          </a>
        </div>
      </div>
    `;
  }

  // Load Google Maps JavaScript API via Loader
  useEffect(() => {
    let isMounted = true;

    if (!apiKey) {
      setApiKeyAvailable(false);
      return;
    }

    setApiKeyAvailable(true);

    async function loadGoogleMaps() {
      try {
        const { importLibrary, setOptions } = await import("@googlemaps/js-api-loader");
        setOptions({
          key: apiKey,
          v: "weekly",
        });

        const [{ Map, InfoWindow }, markerLib] = await Promise.all([
          importLibrary("maps"),
          importLibrary("marker"),
        ]);

        if (!isMounted || !mapContainerRef.current) return;

        // Create Google Map instance centered at Hyderabad (17.3850° N, 78.4867° E)
        const map = new Map(mapContainerRef.current, {
          center: HYDERABAD_CENTER,
          zoom: HYDERABAD_DEFAULT_ZOOM,
          mapTypeId: mapMode,
          disableDefaultUI: !showControls,
          zoomControl: showControls,
          mapTypeControl: false, // We render custom modern toggle
          scaleControl: true,
          streetViewControl: showControls,
          rotateControl: true,
          fullscreenControl: showControls,
          gestureHandling: interactive ? "greedy" : "none",
          styles: [
            {
              featureType: "poi.business",
              stylers: [{ visibility: "simplified" }],
            },
            {
              featureType: "transit",
              elementType: "labels.icon",
              stylers: [{ visibility: "on" }],
            },
          ],
        });

        mapInstanceRef.current = map;
        const infoWindow = new InfoWindow();
        infoWindowRef.current = infoWindow;

        // Listen for zoom changes
        map.addListener("zoom_changed", () => {
          const z = map.getZoom();
          if (typeof z === "number") setCurrentZoom(z);
        });

        // Add Markers for Hyderabad Landmarks
        markersRef.current.forEach((m) => m.setMap(null));
        markersRef.current = [];

        const MarkerClass = markerLib.Marker || google.maps.Marker;

        HYDERABAD_LOCATIONS.forEach((loc) => {
          const marker = new MarkerClass({
            position: loc.coords,
            map,
            title: loc.name,
            animation: google.maps.Animation.DROP,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: "#e11d48", // CluckCart brand red
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2.5,
            },
          });

          marker.addListener("click", () => {
            setActiveLocation(loc);
            if (onSelectLocation) onSelectLocation(loc);
            if (infoWindowRef.current) {
              infoWindowRef.current.setContent(createInfoWindowContent(loc));
              infoWindowRef.current.open(map, marker);
            }
          });

          markersRef.current.push(marker);
        });

        setIsApiLoaded(true);
      } catch (err) {
        console.warn("Failed to load Google Maps JavaScript API:", err);
        if (isMounted) {
          setLoadError(err instanceof Error ? err.message : "Map load error");
        }
      }
    }

    loadGoogleMaps();

    return () => {
      isMounted = false;
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
    };
  }, [apiKey, interactive, showControls, onSelectLocation]);

  // Handle map mode switch (Roadmap vs Satellite)
  const toggleMapMode = (mode: "roadmap" | "satellite") => {
    setMapMode(mode);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setMapTypeId(
        mode === "satellite"
          ? google.maps.MapTypeId.HYBRID
          : google.maps.MapTypeId.ROADMAP
      );
    }
  };

  const handleSelectAreaForDelivery = (loc: HyderabadLocation) => {
    setLoc({ pincode: loc.pincode, area: loc.name });
    toast(`Delivering fresh chicken to ${loc.name} (${loc.pincode})`);
  };

  return (
    <div className={`relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-sm ${className}`}>
      {/* Top Header / Status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/70 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
          </span>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
              Live Hyderabad Geographical Map
            </h2>
            <p className="text-xs text-muted">
              Hyderabad, Telangana, India · 17.3850° N, 78.4867° E · Real-time Google Maps
            </p>
          </div>
        </div>

        {/* View Controls & Reset */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-line bg-white p-0.5 shadow-sm text-xs font-semibold">
            <button
              type="button"
              onClick={() => toggleMapMode("roadmap")}
              className={`rounded-lg px-2.5 py-1 transition ${
                mapMode === "roadmap" ? "bg-forest-dark text-white" : "text-muted hover:text-ink"
              }`}
            >
              Roadmap
            </button>
            <button
              type="button"
              onClick={() => toggleMapMode("satellite")}
              className={`rounded-lg px-2.5 py-1 transition ${
                mapMode === "satellite" ? "bg-forest-dark text-white" : "text-muted hover:text-ink"
              }`}
            >
              Satellite
            </button>
          </div>

          <button
            type="button"
            onClick={() => focusOnLocation(null)}
            className="rounded-xl border border-line bg-white px-3 py-1 text-xs font-bold text-ink shadow-sm hover:bg-surface transition"
            title="Reset map view to full Hyderabad metropolitan area"
          >
            All Hyderabad
          </button>
        </div>
      </div>

      {/* Quick Landmark Navigator Chips */}
      {showLandmarkChips && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-line bg-cream/40 px-4 py-2 text-xs scrollbar-none sm:px-6">
          <span className="shrink-0 font-bold uppercase tracking-wider text-muted text-[11px] mr-1">
            Explore:
          </span>
          <button
            type="button"
            onClick={() => focusOnLocation(null)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
              !activeLocation
                ? "bg-brand text-white shadow-sm"
                : "bg-white text-ink border border-line hover:border-brand"
            }`}
          >
            📍 All Zones
          </button>
          {HYDERABAD_LOCATIONS.map((loc) => {
            const isSelected = activeLocation?.id === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => focusOnLocation(loc)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-brand text-white shadow-sm"
                    : "bg-white text-ink border border-line hover:border-brand"
                }`}
              >
                {loc.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Map Viewport Container */}
      <div className="relative w-full" style={{ height }}>
        {/* If Google Maps JavaScript API is initialized */}
        {apiKey && !loadError ? (
          <div ref={mapContainerRef} className="h-full w-full" />
        ) : (
          /* Interactive Official Google Maps Embed when API key is not yet set or during loading */
          <div className="relative h-full w-full bg-slate-100">
            <iframe
              title="Official Google Map of Hyderabad, Telangana, India"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${
                activeLocation
                  ? `${activeLocation.coords.lat},${activeLocation.coords.lng}`
                  : "17.3850,78.4867"
              }&z=${activeLocation ? activeLocation.zoom : HYDERABAD_DEFAULT_ZOOM}&t=${
                mapMode === "satellite" ? "k" : "m"
              }&output=embed`}
            />

            {/* In-map Quick Location Overlay Pin Bar */}
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 sm:left-6 sm:right-6">
              <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur border border-line">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white font-bold text-sm">
                  🍗
                </span>
                <div>
                  <p className="text-xs font-extrabold text-ink">
                    {activeLocation ? activeLocation.name : "Hyderabad Metropolitan Area"}
                  </p>
                  <p className="text-[11px] text-muted">
                    {activeLocation
                      ? `${activeLocation.tag} · PIN ${activeLocation.pincode}`
                      : "Same-day fresh chicken delivery across all Hyderabad"}
                  </p>
                </div>
              </div>

              {activeLocation && (
                <button
                  type="button"
                  onClick={() => handleSelectAreaForDelivery(activeLocation)}
                  className="pointer-events-auto rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-brand/90"
                >
                  Deliver to {activeLocation.name}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Informational overlay if API key needs to be configured in .env */}
        {!apiKey && (
          <div className="absolute top-3 right-3 z-20 max-w-xs rounded-xl bg-forest-dark/90 px-3 py-2 text-[11px] text-white shadow-md backdrop-blur border border-white/20">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <span>⚡ Google Maps API Key</span>
            </div>
            <p className="mt-1 text-white/90 leading-tight">
              Using official interactive Google Maps. Add <code className="rounded bg-black/40 px-1 py-0.5 text-[10px]">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to enable custom client overlays.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Area Detail & Service Highlights */}
      {showCoverageStats && (
        <div className="grid gap-3 border-t border-line bg-white p-4 sm:grid-cols-3 sm:px-6">
          <div className="rounded-2xl border border-line bg-surface p-3">
            <span className="text-xs font-bold uppercase text-muted">Central Hub</span>
            <p className="mt-0.5 text-sm font-extrabold text-ink">Hyderabad Central · 17.3850° N</p>
            <p className="text-xs text-muted">Hub covers GHMC limits & Outer Ring Road (ORR)</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <span className="text-xs font-bold uppercase text-muted">Delivery Speed</span>
            <p className="mt-0.5 text-sm font-extrabold text-emerald-700">30 – 45 Minutes Express</p>
            <p className="text-xs text-muted">Temperature-controlled insulated transport bags</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <span className="text-xs font-bold uppercase text-muted">Active Hubs</span>
            <p className="mt-0.5 text-sm font-extrabold text-ink">19+ Pincodes Covered</p>
            <p className="text-xs text-muted">HITEC City, Gachibowli, Secunderabad & more</p>
          </div>
        </div>
      )}
    </div>
  );
}
