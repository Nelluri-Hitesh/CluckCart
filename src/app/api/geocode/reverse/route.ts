import { NextRequest, NextResponse } from "next/server";

type NominatimAddress = {
  house_number?: string;
  building?: string;
  amenity?: string;
  road?: string;
  pedestrian?: string;
  footway?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  residential?: string;
  village?: string;
  hamlet?: string;
  town?: string;
  city_district?: string;
  county?: string;
  city?: string;
  state_district?: string;
  state?: string;
  postcode?: string;
};

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "Valid lat and lng are required" }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&zoom=18`,
      {
        headers: {
          "User-Agent": "CluckCart/1.0 (https://chickenmart.in)",
          "Accept-Language": "en",
        },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const addr: NominatimAddress = data.address || {};

      const roadParts = [
        addr.house_number,
        addr.building || addr.amenity,
        addr.road || addr.pedestrian || addr.footway,
      ].filter(Boolean);

      const area =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.village ||
        addr.hamlet ||
        addr.town ||
        addr.city_district ||
        addr.county ||
        "";

      const city = addr.city || addr.town || addr.state_district || "Hyderabad";
      const state = addr.state || "Telangana";
      const pincode = (addr.postcode || "").replace(/\D/g, "").slice(0, 6);

      return NextResponse.json({
        lat,
        lng,
        displayName: data.display_name || [roadParts.join(", "), area, city, pincode].filter(Boolean).join(", "),
        road: roadParts.join(", "),
        area,
        city,
        state,
        pincode,
      });
    }
  } catch {
    // Fall through to BigDataCloud fallback
  }

  // Secondary fallback via BigDataCloud (no key required)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: controller.signal, cache: "no-store" }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const area = data.locality || "";
      const city = data.city || "Hyderabad";
      const state = data.principalSubdivision || "Telangana";
      const pincode = (data.postcode || "").replace(/\D/g, "").slice(0, 6);
      return NextResponse.json({
        lat,
        lng,
        displayName: [area, city, state, pincode].filter(Boolean).join(", "),
        road: "",
        area,
        city,
        state,
        pincode,
      });
    }
  } catch {
    // Both providers failed
  }

  return NextResponse.json({ error: "Could not reverse-geocode coordinates" }, { status: 502 });
}
