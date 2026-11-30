import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deliveryZones } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { handler, json } from "@/lib/api";
import { isHyderabadPincode } from "@/lib/hyderabad-locations";
import { isPincode } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handler(async (req) => {
  const pincode = new URL(req.url).searchParams.get("pincode") ?? "";
  if (!isPincode(pincode)) throw new AppError("Enter a valid 6-digit PIN code");
  const [zone] = await db.select().from(deliveryZones).where(eq(deliveryZones.pincode, pincode)).limit(1);
  if (zone) {
    return json({ serviceable: zone.isActive, area: zone.isActive ? zone.areaName : null });
  }
  const serviceable = isHyderabadPincode(pincode);
  return json({ serviceable, area: serviceable ? "Hyderabad" : null });
});
