"use client";

import { useMemo, useState } from "react";
import type {
  AngelOrderBookItem,
  AngelTradeBookItem,
} from "@/lib/angelone";
import { formatINR } from "@/lib/format";
import type {
  BrokerId,
  MarketOrder,
  OrderSide,
  OrderStatus,
} from "@/lib/types";
import type { ConnectedAccountSummary } from "./Header";
import { BrokerLogo } from "./icons/BrokerLogos";
import { OrderCard } from "./OrderCard";

interface OrderCardsGridProps {
  orders: MarketOrder[];
  tradeBook: AngelTradeBookItem[];
  connectedAccounts: ConnectedAccountSummary[];
  selectedBrokerFilter: BrokerId | "ALL";
  onSelectBrokerFilter: (brokerId: BrokerId | "ALL") => void;
  syncingOrders: boolean;
  onSyncBrokerOrders: () => Promise<void>;
  onFetchOrderDetails: (uniqueOrderId: string) => Promise<AngelOrderBookItem>;
  loading: boolean;
  onCancelOrder: (id: string) => Promise<void>;
  onModifyOrder: (
    id: string,
    patch: { quantity: number; price: number },
  ) => Promise<void>;
  onRepeatOrder: (order: MarketOrder) => void;
  onDeleteOrder: (id: string) => Promise<void>;
}

type StatusFilter = "ALL" | "OPEN" | "EXECUTED" | "CANCELLED" | "REJECTED";
type BookView = "ORDERS" | "TRADES";

export function OrderCardsGrid({
  orders,
  tradeBook,
  connectedAccounts,
  selectedBrokerFilter,
  onSelectBrokerFilter,
  syncingOrders,
  onSyncBrokerOrders,
  onFetchOrderDetails,
  loading,
  onCancelOrder,
  onModifyOrder,
  onRepeatOrder,
  onDeleteOrder,
}: OrderCardsGridProps) {
  const [bookView, setBookView] = useState<BookView>("ORDERS");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sideFilter, setSideFilter] = useState<"ALL" | OrderSide>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingOrder, setEditingOrder] = useState<MarketOrder | null>(null);
  const [editQty, setEditQty] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [detailsModalOrder, setDetailsModalOrder] =
    useState<AngelOrderBookItem | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const brokerScopedOrders = useMemo(() => {
    if (selectedBrokerFilter === "ALL") return orders;
    return orders.filter((o) => o.brokerId === selectedBrokerFilter);
  }, [orders, selectedBrokerFilter]);

  const metrics = useMemo(() => {
    let openCount = 0;
    let executedCount = 0;
    let deployedValue = 0;

    for (const o of brokerScopedOrders) {
      if (o.status === "OPEN" || o.status === "PARTIAL") openCount += 1;
      if (o.status === "EXECUTED") {
        executedCount += 1;
        deployedValue += o.filledQuantity * o.price;
      } else if (o.status === "PARTIAL") {
        deployedValue += o.filledQuantity * o.price;
      }
    }

    return {
      total: brokerScopedOrders.length,
      openCount,
      executedCount,
      deployedValue,
    };
  }, [brokerScopedOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brokerScopedOrders.filter((o) => {
      if (statusFilter === "OPEN") {
        if (o.status !== "OPEN" && o.status !== "PARTIAL") return false;
      } else if (statusFilter !== "ALL") {
        if (o.status !== (statusFilter as OrderStatus)) return false;
      }
      if (sideFilter !== "ALL" && o.side !== sideFilter) return false;

      if (q) {
        const matches =
          o.symbol.toLowerCase().includes(q) ||
          o.companyName.toLowerCase().includes(q) ||
          o.id.toLowerCase().includes(q) ||
          o.brokerName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [brokerScopedOrders, statusFilter, sideFilter, searchQuery]);

  const filteredTrades = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tradeBook.filter((t) => {
      if (sideFilter !== "ALL" && t.transactiontype !== sideFilter) return false;
      if (q) {
        const matches =
          t.tradingsymbol.toLowerCase().includes(q) ||
          String(t.orderid).toLowerCase().includes(q) ||
          String(t.fillid).toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [tradeBook, sideFilter, searchQuery]);

  const openModifyModal = (order: MarketOrder) => {
    setEditingOrder(order);
    setEditQty(String(order.quantity));
    setEditPrice(String(order.price));
  };

  const handleSaveModify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const q = parseInt(editQty, 10);
    const p = parseFloat(editPrice);
    if (!Number.isInteger(q) || q <= 0 || Number.isNaN(p) || p <= 0) return;

    setSavingEdit(true);
    try {
      await onModifyOrder(editingOrder.id, { quantity: q, price: p });
      setEditingOrder(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleViewDetails = async (order: MarketOrder) => {
    if (!order.uniqueOrderId) return;
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError(null);
    setDetailsModalOrder(null);
    try {
      const details = await onFetchOrderDetails(order.uniqueOrderId);
      setDetailsModalOrder(details);
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : "Failed to fetch order details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* Connected Brokers Icon Strip */}
      {connectedAccounts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectBrokerFilter("ALL");
                setBookView("ORDERS");
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                selectedBrokerFilter === "ALL"
                  ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-white"
              }`}
            >
              All Brokers ({orders.length})
            </button>

            {connectedAccounts.map((acc) => {
              const count = orders.filter(
                (o) => o.brokerId === acc.brokerId,
              ).length;
              const active = selectedBrokerFilter === acc.brokerId;
              return (
                <button
                  key={acc.brokerId}
                  type="button"
                  onClick={() => {
                    onSelectBrokerFilter(acc.brokerId);
                    if (acc.brokerId === "angelone") {
                      void onSyncBrokerOrders();
                    }
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-emerald-500/60 bg-emerald-500/15 text-white"
                      : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <BrokerLogo
                    brokerId={acc.brokerId}
                    size={22}
                    className="rounded-md"
                  />
                  <span>{acc.brokerName}</span>
                  <span className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => setBookView("ORDERS")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  bookView === "ORDERS"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Order Book
              </button>
              <button
                type="button"
                onClick={() => setBookView("TRADES")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  bookView === "TRADES"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Day Trades ({tradeBook.length})
              </button>
            </div>

            {connectedAccounts.some((a) => a.brokerId === "angelone") && (
              <button
                type="button"
                onClick={() => void onSyncBrokerOrders()}
                disabled={syncingOrders}
                className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
              >
                {syncingOrders ? "Syncing..." : "Sync Orders"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Total Orders
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
            {metrics.total}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-sky-400">
            Open / Pending
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-300">
            {metrics.openCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
            Executed
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300">
            {metrics.executedCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Executed Value
          </div>
          <div className="mt-1 truncate font-mono text-xl font-bold tabular-nums text-white sm:text-2xl">
            {formatINR(metrics.deployedValue, 0)}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {bookView === "ORDERS" && (
            <>
              {(
                [
                  { id: "ALL", label: "All Orders" },
                  { id: "OPEN", label: "Open" },
                  { id: "EXECUTED", label: "Executed" },
                  { id: "CANCELLED", label: "Cancelled" },
                  { id: "REJECTED", label: "Rejected" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab.id
                      ? "bg-slate-800 text-white ring-1 ring-slate-700"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <div className="mx-1 hidden h-4 w-px bg-slate-800 sm:block" />
            </>
          )}

          {(["ALL", "BUY", "SELL"] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => setSideFilter(side)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                sideFilter === side
                  ? side === "BUY"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : side === "SELL"
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {side === "ALL" ? "Buy & Sell" : side}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter by stock, order ID, or broker..."
          className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500 lg:w-64"
        />
      </div>

      {/* Order Book OR Trade Book Display */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
      ) : bookView === "TRADES" ? (
        filteredTrades.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-300">
              No executed day trades found in Trade Book.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTrades.map((trade) => {
              const isBuy = trade.transactiontype === "BUY";
              return (
                <article
                  key={`${trade.orderid}-${trade.fillid}`}
                  className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          isBuy
                            ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                            : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35"
                        }`}
                      >
                        {trade.transactiontype}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-mono text-sm font-bold text-white">
                            {trade.tradingsymbol}
                          </h3>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                            {trade.exchange}
                          </span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                            {trade.producttype}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      FILLED
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">
                        Fill Qty
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-white">
                        {trade.fillsize}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">
                        Fill Price
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-white">
                        {formatINR(Number(trade.fillprice) || 0)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-slate-500">
                        Trade Value
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-300">
                        {formatINR(Number(trade.tradevalue) || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>
                      Order: {trade.orderid} • Fill: {trade.fillid}
                    </span>
                    <span>{trade.filltime}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-300">
            No stock market orders found.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Place an order using the form or sync orders from your connected
            broker.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onCancel={onCancelOrder}
              onModify={openModifyModal}
              onRepeat={onRepeatOrder}
              onDelete={onDeleteOrder}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>
      )}

      {/* Modify Order Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">
              Modify Order • {editingOrder.symbol}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              {editingOrder.id} ({editingOrder.side} {editingOrder.product})
            </p>

            <form onSubmit={handleSaveModify} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Price (₹)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {savingEdit ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Angel One Single Order Details Modal */}
      {detailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-white">
                Angel One Order Details
              </h3>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
              >
                Close
              </button>
            </div>

            {detailsLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Fetching live order status...
              </div>
            ) : detailsError ? (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {detailsError}
              </div>
            ) : detailsModalOrder ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-white">
                    {detailsModalOrder.tradingsymbol} (
                    {detailsModalOrder.exchange})
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-sky-300">
                    {detailsModalOrder.orderstatus || detailsModalOrder.status}
                  </span>
                </div>

                {detailsModalOrder.text && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
                    {detailsModalOrder.text}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500">Order ID: </span>
                    <span className="text-white">
                      {detailsModalOrder.orderid}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Side: </span>
                    <span className="text-white">
                      {detailsModalOrder.transactiontype}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Qty / Filled: </span>
                    <span className="text-white">
                      {detailsModalOrder.quantity} /{" "}
                      {detailsModalOrder.filledshares ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Price / Avg: </span>
                    <span className="text-white">
                      {detailsModalOrder.price} /{" "}
                      {detailsModalOrder.averageprice ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Product: </span>
                    <span className="text-white">
                      {detailsModalOrder.producttype}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Updated: </span>
                    <span className="text-white">
                      {detailsModalOrder.updatetime || "-"}
                    </span>
                  </div>
                </div>

                {detailsModalOrder.uniqueorderid && (
                  <div className="font-mono text-[10px] text-slate-500">
                    Unique ID: {detailsModalOrder.uniqueorderid}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
