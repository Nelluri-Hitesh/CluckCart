import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set("limit", "6");
    // Bias search toward Hyderabad metropolitan bounding box without strictly excluding nearby areas
    url.searchParams.set("viewbox", "78.15,17.65,78.75,17.15");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "CluckCart/1.0 (https://chickenmart.in)",
        "Accept-Language": "en",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({ results: [] });
    }

    const items = await res.json();
    const results = (Array.isArray(items) ? items : []).map((item) => {
      const addr = item.address || {};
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
      const road = [addr.house_number, addr.building || addr.amenity, addr.road].filter(Boolean).join(", ");

      return {
        placeId: String(item.place_id),
        displayName: String(item.display_name || ""),
        lat: Number(item.lat),
        lng: Number(item.lon),
        road,
        area,
        city: addr.city || addr.town || addr.state_district || "Hyderabad",
        state: addr.state || "Telangana",
        pincode: String(addr.postcode || "").replace(/\D/g, "").slice(0, 6),
      };
    });

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
