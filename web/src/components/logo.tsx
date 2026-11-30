import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-900">
      <span className="grid size-8 place-items-center rounded-lg bg-teal-700 text-lg font-bold text-white">
        P
      </span>
      <span className="text-lg">
        ParkBy<span className="text-teal-700">Slot</span>
      </span>
    </Link>
  );
}
