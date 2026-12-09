import type { User } from "@supabase/supabase-js";

export function isAdminUser(user: User | null | undefined): boolean {
  return Boolean(user?.email_confirmed_at && user.app_metadata?.role === "admin");
}
