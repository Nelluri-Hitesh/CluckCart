import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { handler, json, readJson } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { requireApi } from "@/lib/session";
import { syncUserToSupabaseAuth } from "@/lib/supabase/sync-auth";
import { clean, normalizeEmail, normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const PUT = handler(async (req) => {
  const user = await requireApi();
  const body = await readJson(req);
  const name = clean(body.name, 80);
  const emailRaw = clean(body.email, 120);
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
  const phoneProvided = body.phone !== undefined;
  const phone = phoneProvided ? normalizePhone(body.phone) : user.phone;

  if (name.length < 2) throw new AppError("Please enter your name");
  if (emailRaw && !email) throw new AppError("Enter a valid email address");
  if (phoneProvided && !phone) throw new AppError("Enter a valid 10-digit Indian mobile number");

  if (email) {
    const clash = await db.select({ id: profiles.id }).from(profiles).where(and(eq(profiles.email, email), ne(profiles.id, user.id))).limit(1);
    if (clash.length) throw new AppError("That email is already used by another account", 409);
  }
  if (phone && phone !== user.phone) {
    const phoneClash = await db.select({ id: profiles.id }).from(profiles).where(and(eq(profiles.phone, phone), ne(profiles.id, user.id))).limit(1);
    if (phoneClash.length) throw new AppError("That mobile number is already used by another account", 409);
  }

  // Only name, phone, and email may be changed here — never role or status.
  await db
    .update(profiles)
    .set({ name, email, phone: phone ?? user.phone, updatedAt: new Date() })
    .where(eq(profiles.id, user.id));
  await syncUserToSupabaseAuth({
    id: user.id,
    name,
    phone: phone ?? user.phone,
    email,
    role: user.role,
  });
  return json({ ok: true });
});
