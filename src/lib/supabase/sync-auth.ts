import { createClient } from "@supabase/supabase-js";

type SyncUserInput = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  password?: string;
};

/**
 * Mirrors CluckCart users into Supabase Authentication (auth.users) when
 * SUPABASE_SERVICE_ROLE_KEY (preferred) or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 * is configured. Failures are non-blocking so local/custom auth never breaks.
 */
export async function syncUserToSupabaseAuth(user: SyncUserInput): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || (!serviceKey && !anonKey)) return;

  const authEmail = user.email || `${user.phone}@phone.chickenmart.in`;
  const authPhone = `+91${user.phone}`;
  const metadata = { name: user.name, full_name: user.name, display_name: user.name, phone: user.phone, role: user.role };

  try {
    if (serviceKey) {
      const admin = createClient(url, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: existing } = await admin.auth.admin.getUserById(user.id);
      if (existing?.user) {
        await admin.auth.admin.updateUserById(user.id, {
          email: authEmail,
          phone: authPhone,
          ...(user.password ? { password: user.password } : {}),
          email_confirm: true,
          phone_confirm: true,
          user_metadata: metadata,
        });
        return;
      }

      if (!user.password) return;
      const { error } = await admin.auth.admin.createUser({
        id: user.id,
        email: authEmail,
        phone: authPhone,
        password: user.password,
        email_confirm: true,
        phone_confirm: true,
        user_metadata: metadata,
      });
      if (error && !/already|exists|registered/i.test(error.message)) {
        await admin.auth.admin.createUser({
          id: user.id,
          email: authEmail,
          password: user.password,
          email_confirm: true,
          user_metadata: metadata,
        });
      }
      return;
    }

    if (anonKey && user.password) {
      const client = createClient(url, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      await client.auth.signUp({
        email: authEmail,
        password: user.password,
        options: { data: metadata },
      });
    }
  } catch {
    // Non-blocking: custom Postgres session auth remains the primary source of truth.
  }
}
