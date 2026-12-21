import Image from "next/image";
import type { BrokerId } from "@/lib/types";

interface BrokerLogoProps {
  brokerId: BrokerId | null;
  size?: number;
  className?: string;
}

const BROKER_LABELS: Record<BrokerId, string> = {
  zerodha: "Zerodha Kite",
  groww: "Groww",
  angelone: "Angel One",
  upstox: "Upstox",
  dhan: "Dhan",
  icicidirect: "ICICI Direct",
  hdfcsky: "HDFC Sky",
  kotakneo: "Kotak Neo",
  "5paisa": "5paisa",
  fyers: "Fyers",
  motilal: "Motilal Oswal",
  aliceblue: "Alice Blue",
};

export function BrokerLogo({
  brokerId,
  size = 40,
  className = "",
}: BrokerLogoProps) {
  if (!brokerId) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-xl bg-slate-800 ring-1 ring-slate-700 ${className}`}
        aria-hidden="true"
      >
        <svg
          width={Math.round(size * 0.56)}
          height={Math.round(size * 0.56)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#34d399"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M17 7h4v4" />
        </svg>
      </div>
    );
  }

  const label = BROKER_LABELS[brokerId] ?? brokerId;
  const padding = size >= 40 ? "p-1.5" : "p-1";

  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-white/15 ${padding} ${className}`}
    >
      <Image
        src={`/brokers/${brokerId}.png`}
        alt={`${label} logo`}
        width={size}
        height={size}
        unoptimized
        className="h-full w-full rounded-lg object-contain"
      />
    </div>
  );
}
