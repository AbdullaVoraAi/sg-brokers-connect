"use client";

import { formatINR, formatOrderTime } from "@/lib/format";
import type { MarketOrder, OrderStatus } from "@/lib/types";
import { BrokerLogo } from "./icons/BrokerLogos";

interface OrderCardProps {
  order: MarketOrder;
  onCancel: (id: string) => void;
  onModify: (order: MarketOrder) => void;
  onRepeat: (order: MarketOrder) => void;
  onDelete: (id: string) => void;
  onViewDetails?: (order: MarketOrder) => void;
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  EXECUTED:
    "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  OPEN: "border-sky-500/35 bg-sky-500/15 text-sky-300",
  PARTIAL: "border-amber-500/35 bg-amber-500/15 text-amber-300",
  CANCELLED: "border-slate-600/50 bg-slate-800/80 text-slate-400",
  REJECTED: "border-rose-500/35 bg-rose-500/15 text-rose-300",
};

export function OrderCard({
  order,
  onCancel,
  onModify,
  onRepeat,
  onDelete,
  onViewDetails,
}: OrderCardProps) {
  const isBuy = order.side === "BUY";
  const totalValue = order.quantity * order.price;
  const fillPercent = Math.min(
    100,
    Math.round((order.filledQuantity / Math.max(1, order.quantity)) * 100),
  );
  const priceDiff =
    order.side === "BUY" ? order.ltp - order.price : order.price - order.ltp;
  const unrealizedPnl = priceDiff * order.filledQuantity;
  const canModifyOrCancel =
    order.status === "OPEN" || order.status === "PARTIAL";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/85 p-4 shadow-lg transition hover:border-slate-700 hover:bg-slate-900">
      {/* Top Row: Side + Symbol + Status */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wider ${
                isBuy
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                  : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35"
              }`}
            >
              {order.side}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-mono text-sm font-bold tracking-tight text-white">
                  {order.symbol}
                </h3>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  {order.exchange}
                </span>
                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  {order.product}
                </span>
                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  {order.orderType}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {order.companyName}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${STATUS_STYLES[order.status]}`}
          >
            {order.status}
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Qty (Filled)
            </div>
            <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-white">
              {order.filledQuantity}/{order.quantity}
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Order Price
            </div>
            <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-white">
              {formatINR(order.price)}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              LTP / Value
            </div>
            <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-200">
              {formatINR(order.ltp)}
            </div>
          </div>
        </div>

        {/* Fill Progress & P&L / Target Badges */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              Order Value:{" "}
              <span className="font-mono font-semibold tabular-nums text-slate-200">
                {formatINR(totalValue)}
              </span>
            </span>

            {order.filledQuantity > 0 ? (
              <span
                className={`font-mono font-semibold tabular-nums ${
                  unrealizedPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                P&amp;L: {unrealizedPnl >= 0 ? "+" : ""}
                {formatINR(unrealizedPnl)}
              </span>
            ) : (
              <span className="text-slate-500">
                Validity: {order.validity}
              </span>
            )}
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                order.status === "CANCELLED" || order.status === "REJECTED"
                  ? "bg-slate-600"
                  : isBuy
                    ? "bg-emerald-500"
                    : "bg-rose-500"
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>

          {(order.triggerPrice || order.stopLoss || order.target || order.notes) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              {order.triggerPrice && (
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-amber-300">
                  Trig: {formatINR(order.triggerPrice)}
                </span>
              )}
              {order.stopLoss && (
                <span className="rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 font-mono text-rose-300">
                  SL: {formatINR(order.stopLoss)}
                </span>
              )}
              {order.target && (
                <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-300">
                  TGT: {formatINR(order.target)}
                </span>
              )}
              {order.notes && (
                <span className="truncate text-slate-400" title={order.notes}>
                  • {order.notes}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer: Broker, Order ID & Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-2">
          <BrokerLogo
            brokerId={order.brokerId}
            size={22}
            className="rounded-md"
          />
          <div className="leading-tight">
            <div className="text-[11px] font-medium text-slate-300">
              {order.brokerName}
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              {order.id} • {formatOrderTime(order.createdAt)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {canModifyOrCancel ? (
            <>
              <button
                type="button"
                onClick={() => onModify(order)}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-sky-500/60 hover:text-sky-300"
              >
                Modify
              </button>
              <button
                type="button"
                onClick={() => onCancel(order.id)}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-rose-300 transition hover:border-rose-500/60 hover:bg-rose-500/15"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onDelete(order.id)}
              className="rounded-lg border border-slate-800 px-2 py-1 text-[11px] text-slate-500 transition hover:border-slate-700 hover:text-slate-300"
              title="Remove card"
            >
              Remove
            </button>
          )}
          {order.uniqueOrderId && onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(order)}
              className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20"
            >
              Details
            </button>
          )}
          <button
            type="button"
            onClick={() => onRepeat(order)}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Repeat
          </button>
        </div>
      </div>
    </article>
  );
}
