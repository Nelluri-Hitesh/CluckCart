"use client";

import { useState, type FormEvent } from "react";
import { findNearestHyderabadLocation } from "@/lib/hyderabad-locations";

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

  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);

  // Autofill current location (matches video 2 & screenshot 3)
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
        setCoords({ lat, lng });

        let detectedArea = "";
        let detectedPincode = "";
        let detectedRoad = "";
        let detectedCity = "Hyderabad";
        let detectedState = "Telangana";

        // Try client-side reverse geocoding via Nominatim
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 4000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
            { signal: controller.signal }
          );
          clearTimeout(timeoutId);
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            detectedPincode = addr.postcode || "";
            detectedArea = addr.suburb || addr.neighbourhood || addr.residential || addr.city_district || "";
            detectedRoad = addr.road || addr.pedestrian || "";
            if (addr.city || addr.town) detectedCity = addr.city || addr.town;
            if (addr.state) detectedState = addr.state;
          }
        } catch {
          // Ignore reverse geocode network error and fall back to local zone calculation
        }

        // Fallback / refinement with Hyderabad geographic zones
        const nearestZone = findNearestHyderabadLocation(lat, lng);
        if (!detectedArea) detectedArea = nearestZone.name;
        if (!detectedPincode) detectedPincode = nearestZone.pincode;

        if (detectedArea) setArea(detectedArea);
        if (detectedPincode) setPincode(detectedPincode.replace(/\D/g, "").slice(0, 6));
        if (detectedCity) setCity(detectedCity);
        if (detectedState) setState(detectedState);
        if (detectedRoad && !line1) setLine1(detectedRoad);

        setAutofillSuccess(true);
        setAutofilling(false);
      },
      (geoErr) => {
        setAutofilling(false);
        setErr(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission was denied. Please allow location access or fill in manually."
            : "Could not read GPS location. You can still fill in your address manually."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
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

      {/* Save time. Autofill your current location banner (matches video 2) */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#a2e3eb] bg-gradient-to-r from-[#e7f8fa] to-[#d8f3f6] p-3 sm:px-4 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm">📍</span>
          <span className="text-xs font-bold text-[#0f1111] sm:text-sm truncate">
            Save time. Autofill your current location.
          </span>
        </div>
        <button
          type="button"
          onClick={autofillLocation}
          disabled={autofilling}
          className="shrink-0 rounded-full border border-[#d5d9d9] bg-white px-4 py-1.5 text-xs font-bold text-[#0f1111] shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-60 cursor-pointer"
        >
          {autofilling ? "Autofilling…" : "Autofill"}
        </button>
      </div>

      {autofillSuccess && (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          <span>✓</span> Location autofilled successfully
          {coords.lat && <span className="text-muted font-normal">({coords.lat}, {coords.lng})</span>}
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

      {/* Submit / Cancel Actions (bottom of form matching screenshot 3) */}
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
