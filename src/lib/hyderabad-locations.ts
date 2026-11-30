export interface HyderabadLocation {
  id: string;
  name: string;
  category: "it-hub" | "commercial" | "heritage" | "transport" | "residential";
  tag: string;
  coords: { lat: number; lng: number };
  zoom: number;
  pincode: string;
  description: string;
  deliveryTime: string;
  highlights: string[];
}

export const HYDERABAD_CENTER = { lat: 17.3850, lng: 78.4867 };
export const HYDERABAD_DEFAULT_ZOOM = 11;

export const HYDERABAD_LOCATIONS: HyderabadLocation[] = [
  {
    id: "hitec-city",
    name: "HITEC City",
    category: "it-hub",
    tag: "IT & Tech Hub",
    coords: { lat: 17.4474, lng: 78.3762 },
    zoom: 14,
    pincode: "500081",
    description: "Cyber Towers, Mindspace IT Park, Tech Campuses & Inorbit Mall",
    deliveryTime: "30-45 mins",
    highlights: ["Cyber Towers", "Mindspace", "Inorbit Mall", "Durgam Cheruvu Cable Bridge"],
  },
  {
    id: "gachibowli",
    name: "Gachibowli",
    category: "it-hub",
    tag: "Financial District",
    coords: { lat: 17.4401, lng: 78.3489 },
    zoom: 14,
    pincode: "500032",
    description: "Gachibowli Stadium, ISB, Financial District, Waverock & DLF Cyber City",
    deliveryTime: "35-50 mins",
    highlights: ["Financial District", "Gachibowli Stadium", "ISB", "DLF Street Food"],
  },
  {
    id: "madhapur",
    name: "Madhapur",
    category: "it-hub",
    tag: "Tech & Food Hub",
    coords: { lat: 17.4483, lng: 78.3915 },
    zoom: 14,
    pincode: "500081",
    description: "Avasa, 100 Feet Road, Metro Station & CluckCart Central Hub",
    deliveryTime: "25-40 mins",
    highlights: ["100 Feet Road", "Avasa", "Metro Station", "Durgam Cheruvu"],
  },
  {
    id: "jubilee-hills",
    name: "Jubilee Hills",
    category: "commercial",
    tag: "Upscale Dining & Living",
    coords: { lat: 17.4319, lng: 78.4073 },
    zoom: 14,
    pincode: "500033",
    description: "Road No. 36, Road No. 10, Peddamma Temple, Film Nagar & KBR Park",
    deliveryTime: "30-45 mins",
    highlights: ["Road No. 36", "KBR National Park", "Peddamma Temple", "Film Nagar"],
  },
  {
    id: "banjara-hills",
    name: "Banjara Hills",
    category: "commercial",
    tag: "Commercial & Healthcare",
    coords: { lat: 17.4156, lng: 78.4357 },
    zoom: 14,
    pincode: "500034",
    description: "Road No. 1, Road No. 12, GVK One Mall, Care Hospitals & Taj Krishna",
    deliveryTime: "30-45 mins",
    highlights: ["GVK One Mall", "Road No. 12", "Taj Krishna", "City Center"],
  },
  {
    id: "charminar",
    name: "Charminar & Old City",
    category: "heritage",
    tag: "Historic Heritage",
    coords: { lat: 17.3616, lng: 78.4747 },
    zoom: 15,
    pincode: "500002",
    description: "Charminar, Mecca Masjid, Laad Bazaar, Chowmahalla Palace & Salar Jung Museum",
    deliveryTime: "40-55 mins",
    highlights: ["Charminar", "Mecca Masjid", "Laad Bazaar", "Chowmahalla Palace"],
  },
  {
    id: "secunderabad",
    name: "Secunderabad",
    category: "transport",
    tag: "Twin City & Junction",
    coords: { lat: 17.4399, lng: 78.4983 },
    zoom: 14,
    pincode: "500003",
    description: "Secunderabad Railway Junction, Clock Tower, Parade Ground & Paradise Biryani",
    deliveryTime: "35-50 mins",
    highlights: ["Secunderabad Junction", "Clock Tower", "Parade Ground", "Paradise Circle"],
  },
  {
    id: "airport",
    name: "Hyderabad Airport (RGIA)",
    category: "transport",
    tag: "Shamshabad & Outer Ring Road",
    coords: { lat: 17.2403, lng: 78.4294 },
    zoom: 13,
    pincode: "500409",
    description: "Rajiv Gandhi International Airport, PVNR Expressway & ORR Exit 16",
    deliveryTime: "45-60 mins",
    highlights: ["RGIA Terminal", "PVNR Expressway", "ORR Exit 16", "Shamshabad Hub"],
  },
  {
    id: "kukatpally",
    name: "Kukatpally / KPHB",
    category: "residential",
    tag: "Major Residential Hub",
    coords: { lat: 17.4849, lng: 78.4138 },
    zoom: 14,
    pincode: "500072",
    description: "KPHB Colony, Forum Sujana Mall, JNTU & Metro Corridor",
    deliveryTime: "30-45 mins",
    highlights: ["Nexus Hyderabad (Forum)", "JNTU", "KPHB 9th Phase", "Metro Line"],
  },
  {
    id: "ameerpet",
    name: "Ameerpet",
    category: "commercial",
    tag: "Central Transit Hub",
    coords: { lat: 17.4375, lng: 78.4482 },
    zoom: 14,
    pincode: "500038",
    description: "Ameerpet Metro Interchange, Greenlands & SR Nagar",
    deliveryTime: "25-40 mins",
    highlights: ["Metro Interchange", "SR Nagar", "Mytrivanam", "Begumpet Border"],
  },
  {
    id: "hussain-sagar",
    name: "Hussain Sagar / Tank Bund",
    category: "heritage",
    tag: "Heart of the City",
    coords: { lat: 17.4239, lng: 78.4738 },
    zoom: 14,
    pincode: "500029",
    description: "Buddha Statue, Tank Bund Road, Lumbini Park & Necklace Road",
    deliveryTime: "30-45 mins",
    highlights: ["Monolithic Buddha Statue", "Tank Bund Promenade", "Necklace Road", "Secretariat"],
  },
];

export function findNearestHyderabadLocation(lat: number, lng: number): HyderabadLocation {
  let closest = HYDERABAD_LOCATIONS[0];
  let minDist = Infinity;
  for (const loc of HYDERABAD_LOCATIONS) {
    const d = Math.hypot(loc.coords.lat - lat, loc.coords.lng - lng);
    if (d < minDist) {
      minDist = d;
      closest = loc;
    }
  }
  return closest;
}

const GREATER_HYDERABAD_OUTER_PINS = new Set([
  "501101", "501203", "501218", "501301", "501401", "501505", "501510", "501512",
  "502032", "502300", "502307", "502319", "502325", "502334", "509216", "509325",
]);

/** Returns true for all Hyderabad (500xxx) and Greater Hyderabad metropolitan PIN codes. */
export function isHyderabadPincode(pincode: string): boolean {
  const pin = pincode.trim();
  if (!/^\d{6}$/.test(pin)) return false;
  return pin.startsWith("500") || GREATER_HYDERABAD_OUTER_PINS.has(pin);
}
