// Supabase client factories.
//
// Two distinct clients, intentionally:
//   - adminClient uses the SERVICE ROLE key and BYPASSES Row-Level Security.
//     Use it only for trusted server-side operations.
//   - userClient(accessToken) acts AS the signed-in user, so RLS policies apply.
//     Pass the JWT from the incoming request's Authorization header.
import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Service-role client — full access, RLS bypassed. Keep server-side only.
export const adminClient = createClient(
  env.supabase.url,
  env.supabase.serviceRoleKey,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Per-request client scoped to the caller's JWT, so RLS is enforced.
export function userClient(accessToken) {
  return createClient(env.supabase.url, env.supabase.anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
