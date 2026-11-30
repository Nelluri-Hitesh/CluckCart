import { handler, json } from "@/lib/api";
import { getAvailableSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

export const GET = handler(async (req) => {
  const date = new URL(req.url).searchParams.get("date") ?? undefined;
  return json({ slots: await getAvailableSlots(date) });
});
