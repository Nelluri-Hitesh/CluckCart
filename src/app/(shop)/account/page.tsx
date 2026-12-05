import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customerAddresses, profiles } from "@/db/schema";
import { AccountActions, AddressManager, PasswordForm, ProfileForm } from "@/components/account-client";
import { requirePage } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My profile & account" };

export default async function AccountPage() {
  const user = await requirePage(["customer"], "/account");
  const [[profile], addresses] = await Promise.all([
    db.select({ email: profiles.email }).from(profiles).where(eq(profiles.id, user.id)).limit(1),
    db.select().from(customerAddresses).where(eq(customerAddresses.userId, user.id)).orderBy(desc(customerAddresses.isDefault), desc(customerAddresses.createdAt)),
  ]);
  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">My profile &amp; account</h1>
      <AccountActions name={user.name} phone={user.phone} />
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card p-5"><h2 className="mb-4 text-lg font-extrabold">Profile</h2><ProfileForm name={user.name} phone={user.phone} email={profile?.email ?? null} /></section>
        <section className="card p-5"><h2 className="mb-4 text-lg font-extrabold">Password</h2><PasswordForm /></section>
      </div>
      <section className="card p-5"><h2 className="mb-4 text-lg font-extrabold">Saved addresses</h2><AddressManager initial={addresses} user={{ name: user.name, phone: user.phone }} /></section>
    </div>
  );
}
