import Link from "next/link";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="ParkBySlot home">
      <span className="grid size-8 place-items-center rounded-md bg-brand text-[1.05rem] font-bold text-white">
        P
      </span>
      <span className={`text-lg font-bold tracking-tight ${inverted ? "text-white" : "text-ink"}`}>
        parkbyslot
      </span>
    </Link>
  );
}
