import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type { Profile, UserRole } from "./types";

/** The signed-in user's profile, or null. Reads cookies, so call it inside <Suspense>. */
export async function getCurrentProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("id, email, full_name, phone, role")
    .eq("id", userId)
    .single<Profile>();

  return profile ?? null;
}

/** Page guard: sends signed-out users to login and wrong roles to their own home. Admins pass everywhere. */
export async function requireRole(roles: UserRole[], nextPath: string): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (profile.role !== "admin" && !roles.includes(profile.role)) redirect(homeFor(profile.role));
  return profile;
}

export function homeFor(role: UserRole) {
  if (role === "admin") return "/admin";
  if (role === "operator") return "/operator";
  return "/bookings";
}
