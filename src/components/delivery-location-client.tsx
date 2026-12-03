"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HYDERABAD_CENTER, findNearestHyderabadLocation } from "@/lib/hyderabad-locations";
import { LocationMapPicker } from "./location-map-picker";
import { useLocation, useToast } from "./providers";

type SearchResult = {
  placeId: string;
  displayName: string;
  lat: number;
  lng: number;
  road: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
};

export function DeliveryLocationClient() {
  const router = useRouter();
  const { loc, setLoc } = useLocation();
  const toast = useToast();

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: HYDERABAD_CENTER.lat,
    lng: HYDERABAD_CENTER.lng,
  });
  const [currentGps, setCurrentGps] = useState<{ lat: number; lng: number; accuracy: number | null } | null>(null);
  const [locating, setLocating] = useState(false);

  const [area, setArea] = useState(loc?.area ?? "");
  const [pincode, setPincode] = useState(loc?.pincode ?? "");
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [serviceable, setServiceable] = useState<boolean | null>(loc ? true : null);
  const [err, setErr] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  async function checkServiceability(pin: string, fallbackArea: string) {
    if (!/^\d{6}$/.test(pin)) {
      setServiceable(null);
      return;
    }
    try {
      const res = await fetch(`/api/service-check?pincode=${encodeURIComponent(pin)}`);
      const data = await res.json();
      if (res.ok) {
        setServiceable(Boolean(data.serviceable));
        if (data.area && !fallbackArea) setArea(data.area);
      }
    } catch {
      setServiceable(null);
    }
  }

  async function reverseGeocode(lat: number, lng: number) {
    setCoords({ lat, lng });
    setErr(null);

    let detectedArea = "";
    let detectedPincode = "";
    let fullDisplay = "";

    try {
      const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        detectedArea = data.area || "";
        detectedPincode = data.pincode || "";
        fullDisplay = data.displayName || "";
      }
    } catch {
      // Fallback handled below
    }

    if (!detectedArea || !detectedPincode) {
      const nearest = findNearestHyderabadLocation(lat, lng);
      if (!detectedArea) detectedArea = nearest.name;
      if (!detectedPincode) detectedPincode = nearest.pincode;
    }

    const cleanPin = detectedPincode.replace(/\D/g, "").slice(0, 6);
    setArea(detectedArea);
    setPincode(cleanPin);
    setDisplayName(fullDisplay || `${detectedArea}, Hyderabad ${cleanPin}`);
    await checkServiceability(cleanPin, detectedArea);
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setErr("Location is not supported by your browser or device.");
      return;
    }
    setLocating(true);
    setErr(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;
        setCurrentGps({ lat, lng, accuracy });
        await reverseGeocode(lat, lng);
        setLocating(false);
      },
      (geoErr) => {
        setLocating(false);
        setErr(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission was denied. Please search or tap on the map to choose your delivery location."
            : "Could not read GPS location. Search or tap on the map to choose your delivery location."
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
  }

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }

  async function selectResult(r: SearchResult) {
    setCoords({ lat: r.lat, lng: r.lng });
    setArea(r.area || r.city || "Hyderabad");
    setPincode(r.pincode);
    setDisplayName(r.displayName);
    setSearchQuery(r.displayName);
    setSearchResults([]);
    await checkServiceability(r.pincode, r.area);
  }

  function confirmLocation() {
    if (!pincode || !serviceable) return;
    const chosenArea = area.trim() || "Hyderabad";
    setLoc({ pincode, area: chosenArea });
    toast(`Delivery location set to ${chosenArea} · ${pincode}`);
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Delivery location</h1>
          <p className="text-sm text-muted">Use your current GPS location, search an area, or pin your exact spot on the map.</p>
        </div>
        <Link href="/" className="text-sm font-semibold text-brand hover:underline">
          ← Back to shop
        </Link>
      </div>

      {err && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {err}
        </p>
      )}

      {/* Autofill banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#a2e3eb] bg-gradient-to-r from-[#e7f8fa] to-[#d8f3f6] p-3.5 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base">📍</span>
          <span className="text-xs font-bold text-[#0f1111] sm:text-sm">
            Save time. Autofill your current location.
          </span>
        </div>
        <button
          type="button"
          onClick={locateMe}
          disabled={locating}
          className="shrink-0 rounded-full border border-[#d5d9d9] bg-white px-4 py-1.5 text-xs font-bold text-[#0f1111] shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-60 cursor-pointer"
        >
          {locating ? "Detecting…" : "Autofill"}
        </button>
      </div>

      {/* Search bar */}
      <div className="relative">
        <label className="label">Search street, hostel, apartment, or area in Hyderabad</label>
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="e.g. Madhapur, Dundigal, KPHB, Banjara Hills…"
            className="input pr-20"
          />
          {searching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
              Searching…
            </span>
          )}
        </div>
        {searchResults.length > 0 && (
          <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-white shadow-lg divide-y divide-line">
            {searchResults.map((r) => (
              <li key={r.placeId}>
                <button
                  type="button"
                  onClick={() => selectResult(r)}
                  className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-surface transition cursor-pointer"
                >
                  <p className="font-semibold text-ink line-clamp-1">{r.displayName}</p>
                  {(r.area || r.pincode) && (
                    <p className="mt-0.5 text-[11px] text-muted">
                      {[r.area, r.city, r.pincode].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Interactive Map */}
      <LocationMapPicker
        deliveryLat={coords.lat}
        deliveryLng={coords.lng}
        currentLat={currentGps?.lat}
        currentLng={currentGps?.lng}
        currentAccuracy={currentGps?.accuracy}
        onSelectLocation={(lat, lng) => reverseGeocode(lat, lng)}
        onUseCurrentLocation={locateMe}
        locating={locating}
      />

      {/* Selected Location Summary */}
      {(displayName || pincode) && (
        <div className={`rounded-2xl border p-4 text-sm ${serviceable === false ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50/70"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-ink">
              {area || "Selected location"} {pincode ? `· ${pincode}` : ""}
            </p>
            {serviceable === true && (
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Deliverable
              </span>
            )}
            {serviceable === false && (
              <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Outside delivery area
              </span>
            )}
          </div>
          {displayName && <p className="mt-1 text-xs text-muted">{displayName}</p>}
          {serviceable === false && (
            <p className="mt-2 text-xs font-medium text-red-700">
              Sorry, we only deliver to approved Hyderabad &amp; Secunderabad PIN codes. Move the pin or search a Hyderabad location.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={confirmLocation}
          disabled={!pincode || serviceable !== true}
          className="btn-primary disabled:opacity-50"
        >
          Confirm delivery location
        </button>
        {loc && (
          <button
            type="button"
            onClick={() => {
              setLoc(null);
              setArea("");
              setPincode("");
              setDisplayName(null);
              setServiceable(null);
              toast("Delivery location cleared");
            }}
            className="btn-outline"
          >
            Clear saved location
          </button>
        )}
      </div>
    </div>
  );
}
