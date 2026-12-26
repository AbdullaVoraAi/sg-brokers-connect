import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type HdfcOrderBookItem,
  hdfcGetOrders,
  hdfcGetTrades,
} from "@/lib/hdfcsky";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapHdfcStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("complete") || s.includes("executed") || s.includes("filled")) {
    return s.includes("part") ? "PARTIAL" : "EXECUTED";
  }
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("part")) return "PARTIAL";
  return "OPEN";
}

function mapHdfcOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t === "LIMIT") return "LIMIT";
  if (t === "SL") return "SL";
  if (t === "SLM" || t === "SL-M") return "SL-M";
  return "MARKET";
}

function mapHdfcProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "MIS") return "MIS";
  if (p === "NRML") return "NRML";
  return "CNC";
}

function mapHdfcOrder(item: HdfcOrderBookItem): MarketOrder {
  const exchange: Exchange =
    String(item.exchange ?? "NSE").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.average_price || item.price || 0);
  const id = String(
    item.oms_order_id || item.order_id || item.user_order_id || Date.now(),
  );

  return {
    id,
    uniqueOrderId: item.exchange_order_id || String(item.user_order_id ?? ""),
    statusText: item.order_status || item.status,
    symbol:
      item.trading_symbol || String(item.instrument_token ?? "") || "UNKNOWN",
    companyName:
      item.trading_symbol || String(item.instrument_token ?? "") || "UNKNOWN",
    exchange,
    side:
      String(item.order_side || item.transaction_type || "BUY").toUpperCase() ===
      "SELL"
        ? "SELL"
        : "BUY",
    product: mapHdfcProduct(item.product),
    orderType: mapHdfcOrderType(item.order_type),
    quantity: Number(item.quantity || 0),
    filledQuantity: Number(item.filled_quantity || 0),
    price,
    triggerPrice:
      item.trigger_price && item.trigger_price > 0
        ? item.trigger_price
        : undefined,
    ltp: price,
    validity:
      String(item.validity ?? "DAY").toUpperCase() === "IOC" ? "IOC" : "DAY",
    status: mapHdfcStatus(item.order_status || item.status),
    brokerId: "hdfcsky",
    brokerName: "HDFC Sky",
    notes: item.rejection_reason || undefined,
    createdAt: item.order_entry_time || now,
    updatedAt: item.exchange_time || item.order_entry_time || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("hdfcsky");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        {
          error:
            "HDFC Sky session not found in database. Please login via OTP.",
        },
        { status: 401 },
      );
    }

    const [ordersRes, tradesRes] = await Promise.allSettled([
      hdfcGetOrders({ apiKey, accessToken }),
      hdfcGetTrades({ apiKey, accessToken }),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapHdfcOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch HDFC Sky orders.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
