import type { Metadata } from "next";
import { Suspense } from "react";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-20">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in to ParkBySlot</h1>
      <p className="mt-2 text-slate-600">
        No password needed. We&apos;ll email you a secure sign-in link.
      </p>
      <div className="mt-8">
        {isSupabaseConfigured() ? (
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white" />}>
            <LoginForm />
          </Suspense>
        ) : (
          <SetupNotice />
        )}
      </div>
    </div>
  );
}
