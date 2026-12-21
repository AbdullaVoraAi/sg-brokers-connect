"use client";

import { useMemo, useState } from "react";
import { formatINR } from "@/lib/format";
import type {
  BrokerId,
  BrokerInfo,
  CreateOrderInput,
  Exchange,
  OrderSide,
  OrderType,
  OrderValidity,
  ProductType,
} from "@/lib/types";
import type { ConnectedAccountSummary } from "./Header";
import { BrokerLogo } from "./icons/BrokerLogos";

export interface PrefillOrderDraft {
  symbol: string;
  exchange: Exchange;
  side: OrderSide;
  product: ProductType;
  orderType: OrderType;
  quantity: number;
  price?: number;
  triggerPrice?: number;
  validity: OrderValidity;
  nonce: number;
}

interface OrderFormProps {
  activeBroker: BrokerInfo | undefined;
  connectedAccounts: ConnectedAccountSummary[];
  onOpenBrokerModal: () => void;
  onSubmitOrder: (input: CreateOrderInput) => Promise<void>;
  prefill: PrefillOrderDraft | null;
}

const QTY_INCREMENTS = [1, 5, 10, 25, 50];

export function OrderForm({
  activeBroker,
  connectedAccounts,
  onOpenBrokerModal,
  onSubmitOrder,
  prefill,
}: OrderFormProps) {
  const [selectedBrokerId, setSelectedBrokerId] = useState<BrokerId | null>(
    null,
  );
  const [symbol, setSymbol] = useState(prefill?.symbol ?? "");
  const [exchange, setExchange] = useState<Exchange>(
    prefill?.exchange ?? "NSE",
  );
  const [side, setSide] = useState<OrderSide>(prefill?.side ?? "BUY");
  const [product, setProduct] = useState<ProductType>(
    prefill?.product ?? "CNC",
  );
  const [orderType, setOrderType] = useState<OrderType>(
    prefill?.orderType ?? "LIMIT",
  );
  const [quantity, setQuantity] = useState<number>(prefill?.quantity ?? 1);
  const [price, setPrice] = useState<string>(
    prefill?.price ? prefill.price.toFixed(2) : "",
  );
  const [triggerPrice, setTriggerPrice] = useState<string>(
    prefill?.triggerPrice ? prefill.triggerPrice.toFixed(2) : "",
  );
  const [validity, setValidity] = useState<OrderValidity>(
    prefill?.validity ?? "DAY",
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [symboltoken, setSymboltoken] = useState("");
  const [variety, setVariety] = useState<"NORMAL" | "STOPLOSS" | "ROBO">(
    "NORMAL",
  );
  const [stopLoss, setStopLoss] = useState<string>("");
  const [target, setTarget] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isPriceLocked = orderType === "MARKET" || orderType === "SL-M";
  const needsTrigger = orderType === "SL" || orderType === "SL-M";

  const effectiveUnitPrice = useMemo(() => {
    if (isPriceLocked) return Number(price) || 0;
    return Number(price) || 0;
  }, [isPriceLocked, price]);

  const orderValue = quantity * effectiveUnitPrice;
  const leverageFactor = product === "MIS" ? 0.2 : product === "NRML" ? 0.5 : 1;
  const requiredMargin = orderValue * leverageFactor;
  const estimatedCharges = orderValue > 0 ? Math.max(20, orderValue * 0.0011) : 0;

  const effectiveBrokerId = useMemo(() => {
    if (
      selectedBrokerId &&
      connectedAccounts.some((a) => a.brokerId === selectedBrokerId)
    ) {
      return selectedBrokerId;
    }
    return activeBroker?.id ?? connectedAccounts[0]?.brokerId ?? null;
  }, [selectedBrokerId, connectedAccounts, activeBroker]);

  const isBuy = side === "BUY";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!symbol.trim()) {
      setErrorMsg("Please select or enter a stock symbol.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setErrorMsg("Quantity must be a positive whole number.");
      return;
    }
    if (!isPriceLocked && (!price || Number(price) <= 0)) {
      setErrorMsg("Please enter a valid Limit Price.");
      return;
    }
    if (needsTrigger && (!triggerPrice || Number(triggerPrice) <= 0)) {
      setErrorMsg("Please enter a valid Trigger Price for Stop-Loss order.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitOrder({
        symbol,
        symboltoken:
          effectiveBrokerId === "angelone" && symboltoken.trim()
            ? symboltoken.trim()
            : undefined,
        variety: effectiveBrokerId === "angelone" ? variety : undefined,
        exchange,
        side,
        product,
        orderType,
        quantity,
        price: isPriceLocked ? undefined : Number(price),
        triggerPrice: needsTrigger ? Number(triggerPrice) : undefined,
        validity,
        brokerId: effectiveBrokerId,
        stopLoss: stopLoss ? Number(stopLoss) : undefined,
        target: target ? Number(target) : undefined,
        notes: notes.trim() || undefined,
      });

      setSuccessMsg(
        `${side} order for ${quantity} ${symbol} (${orderType}) placed successfully.`,
      );
      setNotes("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to place order.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="rounded-2xl border border-slate-800 bg-slate-900/90 shadow-2xl">
      {/* Form Header */}
      <div
        className={`flex items-center justify-between rounded-t-2xl border-b px-5 py-4 ${
          isBuy
            ? "border-emerald-500/25 bg-emerald-500/10"
            : "border-rose-500/25 bg-rose-500/10"
        }`}
      >
        <div>
          <h2 className="text-base font-semibold tracking-tight text-white">
            Place Stock Order
          </h2>
          <p className="text-xs text-slate-400">
            Configure order ticket & route via broker
          </p>
        </div>

        {/* Exchange Switch */}
        <div className="flex rounded-lg border border-slate-700/80 bg-slate-950/80 p-0.5">
          {(["NSE", "BSE"] as Exchange[]).map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setExchange(ex)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                exchange === ex
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {/* BUY / SELL Segmented Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-1">
          {(["BUY", "SELL"] as OrderSide[]).map((option) => {
            const active = side === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSide(option)}
                className={`rounded-lg py-2 text-xs font-bold tracking-wider transition ${
                  active
                    ? option === "BUY"
                      ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25"
                      : "bg-rose-500 text-white shadow-md shadow-rose-500/25"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {/* Stock Symbol Input */}
        <div>
          <label
            htmlFor="order-symbol-input"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Stock / Symbol ({exchange})
          </label>
          <input
            id="order-symbol-input"
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="Enter symbol (e.g. RELIANCE, TCS, INFY)"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-white placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-slate-500 outline-none transition focus:border-emerald-500"
          />
        </div>

        {/* Product Type */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Product Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "CNC", label: "CNC", sub: "Delivery" },
                { id: "MIS", label: "MIS", sub: "Intraday 5x" },
                { id: "NRML", label: "NRML", sub: "Margin 2x" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProduct(item.id)}
                className={`rounded-xl border px-2.5 py-2 text-left transition ${
                  product === item.id
                    ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                    : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="text-[10px] text-slate-400">{item.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Order Type */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Order Type
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {(["MARKET", "LIMIT", "SL", "SL-M"] as OrderType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setOrderType(type)}
                className={`rounded-lg border py-2 text-xs font-semibold transition ${
                  orderType === type
                    ? "border-sky-500/70 bg-sky-500/15 text-sky-200"
                    : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity & Price Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Quantity (Shares)
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2.5 text-sm font-bold text-slate-300 transition hover:bg-slate-800"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, parseInt(e.target.value || "1", 10)))
                }
                className="w-full bg-transparent text-center font-mono text-sm font-semibold tabular-nums text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3 py-2.5 text-sm font-bold text-slate-300 transition hover:bg-slate-800"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {QTY_INCREMENTS.map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => setQuantity((q) => q + inc)}
                  className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 transition hover:bg-slate-700"
                >
                  +{inc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {isPriceLocked ? "Market Price" : "Limit Price (₹)"}
            </label>
            <input
              type="number"
              step="0.05"
              min="0.05"
              disabled={isPriceLocked}
              value={isPriceLocked ? "" : price}
              placeholder={isPriceLocked ? "Market" : "0.00"}
              onChange={(e) => setPrice(e.target.value)}
              className={`w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm font-semibold tabular-nums outline-none transition ${
                isPriceLocked
                  ? "cursor-not-allowed border-slate-800 bg-slate-950/40 text-slate-500"
                  : "border-slate-700 bg-slate-950 text-white focus:border-emerald-500"
              }`}
            />
          </div>
        </div>

        {/* Trigger Price (for SL / SL-M) & Validity */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {needsTrigger && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Trigger Price (₹)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={triggerPrice}
                onChange={(e) => setTriggerPrice(e.target.value)}
                placeholder="Stop trigger price"
                className="w-full rounded-xl border border-amber-500/40 bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-semibold tabular-nums text-white outline-none focus:border-amber-400"
              />
            </div>
          )}

          <div className={needsTrigger ? "" : "sm:col-span-2"}>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Validity
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  "DAY",
                  "IOC",
                  // "GTT",
                ] as OrderValidity[]
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setValidity(val)}
                  className={`rounded-lg border py-2 text-xs font-semibold transition ${
                    validity === val
                      ? "border-slate-500 bg-slate-800 text-white"
                      : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Collapsible Stop-Loss / Target / Notes */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-950/50">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <span>Optional Target, Stop-Loss & Strategy Note</span>
            <span className="text-[11px] text-slate-400">
              {showAdvanced ? "Hide ▲" : "Add ▼"}
            </span>
          </button>

          {showAdvanced && (
            <div className="space-y-3 border-t border-slate-800/80 p-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Stop-Loss (₹)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Target (₹)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Order Note / Setup Tag
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Breakout retest above VWAP"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Angel One SmartAPI Extra Fields */}
        {effectiveBrokerId === "angelone" && (
          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/5 p-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Symbol Token (Optional)
              </label>
              <input
                type="text"
                value={symboltoken}
                onChange={(e) => setSymboltoken(e.target.value)}
                placeholder="e.g. 3045 (auto if blank)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Order Variety
              </label>
              <select
                value={variety}
                onChange={(e) =>
                  setVariety(
                    e.target.value as "NORMAL" | "STOPLOSS" | "ROBO",
                  )
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-500"
              >
                <option value="NORMAL">NORMAL</option>
                <option value="STOPLOSS">STOPLOSS</option>
                <option value="ROBO">ROBO (Bracket)</option>
              </select>
            </div>
          </div>
        )}

        {/* Connected Broker Account Selector */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-300">
              Place Order From Broker
            </label>
            <button
              type="button"
              onClick={onOpenBrokerModal}
              className="text-[11px] font-semibold text-emerald-300 hover:underline"
            >
              {connectedAccounts.length > 0 ? "+ Connect / Manage" : "Connect Broker"}
            </button>
          </div>

          {connectedAccounts.length === 0 ? (
            <div className="flex items-center justify-between rounded-xl border border-dashed border-slate-700 bg-slate-950/60 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <BrokerLogo brokerId={null} size={26} className="rounded-lg" />
                <span className="text-xs text-slate-400">
                  No broker account connected
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenBrokerModal}
                className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
              >
                Connect
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {connectedAccounts.map((acc) => {
                const isSelected = effectiveBrokerId === acc.brokerId;
                return (
                  <button
                    key={acc.brokerId}
                    type="button"
                    onClick={() => setSelectedBrokerId(acc.brokerId)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? "border-emerald-500/70 bg-emerald-500/10"
                        : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <BrokerLogo
                        brokerId={acc.brokerId}
                        size={26}
                        className="rounded-lg"
                      />
                      <div className="leading-tight">
                        <div className="text-xs font-semibold text-white">
                          {acc.brokerName}
                          {acc.accountName ? ` • ${acc.accountName}` : ""}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {acc.balance !== null
                            ? `Bal: ${formatINR(acc.balance)} • ${acc.clientId}`
                            : `ID: ${acc.clientId}`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`h-3.5 w-3.5 rounded-full border-2 ${
                        isSelected
                          ? "border-emerald-400 bg-emerald-400"
                          : "border-slate-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Value & Margin Summary */}
        <div className="space-y-1.5 rounded-xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-3 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>Estimated Order Value</span>
            <span className="font-mono font-semibold tabular-nums text-slate-200">
              {formatINR(orderValue)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Margin Required ({product})</span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {formatINR(requiredMargin)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-500">
            <span>Est. Brokerage & Taxes</span>
            <span className="font-mono tabular-nums">
              {formatINR(estimatedCharges)}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
            {successMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full rounded-xl py-3 text-sm font-bold tracking-wide transition disabled:opacity-50 ${
            isBuy
              ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400"
              : "bg-rose-500 text-white shadow-lg shadow-rose-500/25 hover:bg-rose-400"
          }`}
        >
          {submitting
            ? "Placing Order..."
            : `Place ${side} Order${symbol.trim() ? ` • ${symbol.trim()}` : ""}`}
        </button>
      </form>
    </aside>
  );
}
