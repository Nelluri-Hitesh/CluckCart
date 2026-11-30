import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { deliverySlots, orders } from "@/db/schema";
import { addDays, istNow } from "./format";
import { getSettings } from "./settings";

export type SlotOption = {
  key: string;
  date: string;
  slotId: string;
  label: string;
  dayLabel: string;
  remaining: number;
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

function formatDayLabel(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  const d = new Date(`${date}T00:00:00+05:30`);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

/** Slots for today & tomorrow, or for a specific custom date (up to 30 days ahead), with remaining capacity. */
export async function getAvailableSlots(customDate?: string): Promise<SlotOption[]> {
  const settings = await getSettings();
  const slots = await db.select().from(deliverySlots).where(eq(deliverySlots.isActive, true)).orderBy(deliverySlots.startTime);
  if (!slots.length) return [];

  const now = istNow();
  const maxDate = addDays(now.date, 30);

  let dates: string[];
  if (customDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate) || customDate < now.date || customDate > maxDate) {
      return [];
    }
    dates = [customDate];
  } else {
    dates = [now.date, addDays(now.date, 1)];
  }

  const counts = await db
    .select({ date: orders.deliveryDate, slotId: orders.slotId, n: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(inArray(orders.deliveryDate, dates), ne(orders.status, "cancelled")))
    .groupBy(orders.deliveryDate, orders.slotId);
  const used = new Map(counts.map((c) => [`${c.date}|${c.slotId}`, c.n]));

  const result: SlotOption[] = [];
  for (const date of dates) {
    const isToday = date === now.date;
    for (const s of slots) {
      if (isToday && toMinutes(s.startTime) < now.minutes + settings.slotLeadMinutes) continue;
      const remaining = s.capacity - (used.get(`${date}|${s.id}`) ?? 0);
      result.push({
        key: `${date}|${s.id}`,
        date,
        slotId: s.id,
        label: s.label,
        dayLabel: formatDayLabel(date, now.date),
        remaining: Math.max(0, remaining),
      });
    }
  }
  return result;
}

export async function getSlotByKey(slotKey: string): Promise<SlotOption | undefined> {
  const [date] = slotKey.split("|");
  if (!date) return undefined;
  const slots = await getAvailableSlots(date);
  return slots.find((s) => s.key === slotKey);
}
