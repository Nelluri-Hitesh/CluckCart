"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { HYDERABAD_CENTER, findNearestHyderabadLocation } from "@/lib/hyderabad-locations";
import { LocationMapPicker } from "./location-map-picker";

export type Address = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  area: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
};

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

export function AddressForm({
  initial,
  defaults,
  onSaved,
  onCancel,
}: {
  initial?: Address;
  defaults?: { name: string; phone: string };
  onSaved: (a: Address) => void;
  onCancel?: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? "Home");
  const [recipientName, setRecipientName] = useState(initial?.recipientName ?? defaults?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? defaults?.phone ?? "");
  const [line1, setLine1] = useState(initial?.line1 ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [landmark, setLandmark] = useState(initial?.landmark ?? "");
  const [city, setCity] = useState(initial?.city ?? "Hyderabad");
  const [state, setState] = useState(initial?.state ?? "Telangana");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [coords, setCoords] = useState<{ lat: number | null; lng: number | null }>({
    lat: initial?.latitude ?? null,
    lng: initial?.longitude ?? null,
  });

  const [currentGps, setCurrentGps] = useState<{ lat: number; lng: number; accuracy: number | null } | null>(null);
  const [detectedAddress, setDetectedAddress] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  async function reverseGeocodeAndFill(lat: number, lng: number, overwriteLine1IfEmpty = true) {
    setCoords({ lat, lng });

    let detectedArea = "";
    let detectedPincode = "";
    let detectedRoad = "";
    let detectedCity = "Hyderabad";
    let detectedState = "Telangana";
    let displayName = "";

    try {
      const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        detectedArea = data.area || "";
        detectedPincode = data.pincode || "";
        detectedRoad = data.road || "";
        detectedCity = data.city || "Hyderabad";
        detectedState = data.state || "Telangana";
        displayName = data.displayName || "";
      }
    } catch {
      // Fallback handled below
    }

    // Only use nearest Hyderabad zone if reverse geocoding couldn't determine PIN or area
    if (!detectedArea || !detectedPincode) {
      const nearestZone = findNearestHyderabadLocation(lat, lng);
      if (!detectedArea) detectedArea = nearestZone.name;
      if (!detectedPincode) detectedPincode = nearestZone.pincode;
    }

    if (detectedArea) setArea(detectedArea);
    if (detectedPincode) setPincode(detectedPincode.replace(/\D/g, "").slice(0, 6));
    if (detectedCity) setCity(detectedCity);
    if (detectedState) setState(detectedState);
    if (detectedRoad && overwriteLine1IfEmpty && !line1.trim()) setLine1(detectedRoad);
    if (displayName) setDetectedAddress(displayName);
    setAutofillSuccess(true);
  }

  async function autofillLocation() {
    if (!navigator.geolocation) {
      setErr("Location is not supported by your browser or device");
      return;
    }

    setAutofilling(true);
    setErr(null);
    setAutofillSuccess(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;

        setCurrentGps({ lat, lng, accuracy });
        setShowMap(true);
        await reverseGeocodeAndFill(lat, lng, true);
        setAutofilling(false);
      },
      (geoErr) => {
        setAutofilling(false);
        setErr(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission was denied. Please allow location access, or search / choose your location on the map below."
            : "Could not read GPS location. You can search or pin your delivery location on the map below."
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

  function selectSearchResult(r: SearchResult) {
    setCoords({ lat: r.lat, lng: r.lng });
    setDetectedAddress(r.displayName);
    if (r.area) setArea(r.area);
    if (r.pincode) setPincode(r.pincode);
    if (r.city) setCity(r.city);
    if (r.state) setState(r.state);
    if (r.road && !line1.trim()) setLine1(r.road);
    setAutofillSuccess(true);
    setShowMap(true);
    setSearchResults([]);
    setSearchQuery(r.displayName);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(initial ? `/api/addresses/${initial.id}` : "/api/addresses", {
        method: initial ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          recipientName,
          phone,
          line1,
          area: area || null,
          landmark: landmark || null,
          city,
          state,
          pincode,
          latitude: coords.lat,
          longitude: coords.lng,
          isDefault: initial?.isDefault,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSaved(data.address);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save address");
    } finally {
      setBusy(false);
    }
  }

  const mapLat = coords.lat ?? currentGps?.lat ?? HYDERABAD_CENTER.lat;
  const mapLng = coords.lng ?? currentGps?.lng ?? HYDERABAD_CENTER.lng;

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {err}
        </p>
      )}

      {/* Address Type Chips (Home / Work / Other) */}
      <div className="flex gap-2">
        {["Home", "Work", "Other"].map((l) => (
          <button
            type="button"
            key={l}
            onClick={() => setLabel(l)}
            className={`chip ${label === l ? "chip-active" : ""}`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Save time. Autofill your current location banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#a2e3eb] bg-gradient-to-r from-[#e7f8fa] to-[#d8f3f6] p-3 sm:px-4 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm">📍</span>
          <span className="text-xs font-bold text-[#0f1111] sm:text-sm truncate">
            Save time. Autofill your current location.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="rounded-full border border-[#d5d9d9] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0f1111] shadow-sm transition hover:bg-slate-50 active:scale-95 cursor-pointer"
          >
            {showMap ? "Hide map" : "Choose on map"}
          </button>
          <button
            type="button"
            onClick={autofillLocation}
            disabled={autofilling}
            className="rounded-full border border-[#d5d9d9] bg-white px-4 py-1.5 text-xs font-bold text-[#0f1111] shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {autofilling ? "Detecting…" : "Autofill"}
          </button>
        </div>
      </div>

      {/* Search & Choose Delivery Location */}
      <div className="relative">
        <label className="label">Search or choose delivery location</label>
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search street, hostel, apartment, or area in Hyderabad…"
            className="input pr-20"
          />
          {searching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
              Searching…
            </span>
          )}
        </div>
        {searchResults.length > 0 && (
          <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-line bg-white shadow-lg divide-y divide-line">
            {searchResults.map((r) => (
              <li key={r.placeId}>
                <button
                  type="button"
                  onClick={() => selectSearchResult(r)}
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

      {/* Interactive Map Picker */}
      {showMap && (
        <LocationMapPicker
          deliveryLat={mapLat}
          deliveryLng={mapLng}
          currentLat={currentGps?.lat}
          currentLng={currentGps?.lng}
          currentAccuracy={currentGps?.accuracy}
          onSelectLocation={(lat, lng) => reverseGeocodeAndFill(lat, lng, false)}
          onUseCurrentLocation={autofillLocation}
          locating={autofilling}
        />
      )}

      {/* Exact Detected Location Banner */}
      {autofillSuccess && (
        <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900 space-y-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span>✓ Delivery location set</span>
            {coords.lat && coords.lng && (
              <span className="font-mono text-[11px] font-normal text-emerald-700">
                {coords.lat}, {coords.lng}
                {currentGps?.accuracy ? ` (±${currentGps.accuracy}m)` : ""}
              </span>
            )}
          </div>
          {detectedAddress && (
            <p className="text-[11px] text-emerald-800 leading-snug">{detectedAddress}</p>
          )}
        </div>
      )}

      {/* Name and Mobile number */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Receiver&apos;s name</label>
          <input
            name="recipientName"
            required
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            className="input"
            autoComplete="name"
          />
        </div>
        <div>
          <label className="label">Mobile number</label>
          <input
            name="phone"
            required
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input"
            autoComplete="tel-national"
          />
        </div>
      </div>

      {/* Flat / house no. / building / street */}
      <div>
        <label className="label">Flat / house no. / building / street</label>
        <input
          name="line1"
          required
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
          className="input"
          autoComplete="address-line1"
        />
      </div>

      {/* Area / locality & Landmark */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Area / locality</label>
          <input
            name="area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">Landmark (optional)</label>
          <input
            name="landmark"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            className="input"
          />
        </div>
      </div>

      {/* City, State, PIN code */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">City</label>
          <input
            name="city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">State</label>
          <input
            name="state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">PIN code</label>
          <input
            name="pincode"
            required
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="input"
            autoComplete="postal-code"
          />
        </div>
      </div>

      {/* Submit / Cancel Actions */}
      <div className="flex gap-2 pt-2">
        <button className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save address"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-outline">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
