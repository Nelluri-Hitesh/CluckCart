import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { fmtDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requirePage(["customer", "admin", "delivery"], "/notifications");
  const notes = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Notifications</h1>
        <Link href="/" className="text-sm font-semibold text-brand hover:underline">
          ← Back to shop
        </Link>
      </div>
      <section className="card p-5">
        {notes.length === 0 ? (
          <p className="text-sm text-muted">Order updates will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {notes.map((n) => (
              <li key={n.id} className="py-3 text-sm">
                <div className="flex justify-between gap-3">
                  <p className="font-semibold">
                    {n.orderId ? (
                      <Link href={`/orders/${n.orderId}`} className="hover:text-brand">
                        {n.title}
                      </Link>
                    ) : (
                      n.title
                    )}
                  </p>
                  <span className="shrink-0 text-xs text-muted">{fmtDateTime(n.createdAt)}</span>
                </div>
                <p className="text-muted">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
