/** Shown in data-driven pages until Supabase keys are added to .env.local. */
export function SetupNotice() {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">Supabase is not connected yet.</p>
      <p className="mt-1">
        Copy <code className="font-mono">web/.env.example</code> to{" "}
        <code className="font-mono">web/.env.local</code>, add your project URL and anon key, then restart{" "}
        <code className="font-mono">npm run dev</code>.
      </p>
    </div>
  );
}
