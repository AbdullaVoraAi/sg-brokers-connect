"use client";

import { formatINR } from "@/lib/format";
import type { BrokerId } from "@/lib/types";
import { BrokerLogo } from "./icons/BrokerLogos";

export interface ConnectedAccountSummary {
  brokerId: BrokerId;
  brokerName: string;
  clientId: string;
  accountName?: string;
  balance: number | null;
  isActive: boolean;
}

interface HeaderProps {
  connectedAccounts: ConnectedAccountSummary[];
  onSelectBroker: (brokerId: BrokerId) => void;
  onOpenBrokerModal: () => void;
}

export function Header({
  connectedAccounts,
  onSelectBroker,
  onOpenBrokerModal,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 17l6-6 4 4 8-8" />
              <path d="M17 7h4v4" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">
                StreetGains
              </span>
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-300">
                ORDER DESK
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span>NSE / BSE Equities Terminal</span>
            </div>
          </div>
        </div>

        {/* All Connected Broker Accounts (Separate Cards) + Connect Broker CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          {connectedAccounts.map((acc) => (
            <button
              key={acc.brokerId}
              type="button"
              onClick={() => {
                if (!acc.isActive) onSelectBroker(acc.brokerId);
              }}
              title={
                acc.isActive
                  ? `${acc.brokerName} (Active)`
                  : `Switch active broker to ${acc.brokerName}`
              }
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-1.5 text-left transition ${
                acc.isActive
                  ? "border-emerald-500/50 bg-emerald-500/10"
                  : "border-slate-700/80 bg-slate-900/90 hover:border-slate-500"
              }`}
            >
              <BrokerLogo
                brokerId={acc.brokerId}
                size={26}
                className="rounded-lg"
              />
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-white">
                    {acc.brokerName}
                  </span>
                  {acc.accountName && (
                    <span className="text-[11px] text-slate-300">
                      • {acc.accountName}
                    </span>
                  )}
                  {acc.isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                </div>
                <div className="font-mono text-[10px] tabular-nums text-slate-400">
                  {acc.balance !== null
                    ? `Balance: ${formatINR(acc.balance)} • ${acc.clientId}`
                    : `ID: ${acc.clientId}`}
                </div>
              </div>
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenBrokerModal}
            className="group flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2 text-left transition hover:border-emerald-500/60 hover:bg-slate-800/90"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-white">
              {connectedAccounts.length > 0 ? "Brokers" : "Connect Broker"}
            </span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 transition group-hover:bg-emerald-500 group-hover:text-slate-950">
              {connectedAccounts.length > 0 ? "Manage" : "Link"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
