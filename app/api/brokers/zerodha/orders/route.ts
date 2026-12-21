import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";
import {
  type KiteOrderBookItem,
  kiteGetOrders,
  kiteGetTrades,
} from "@/lib/zerodha";

function mapKiteStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toUpperCase();
  if (s === "COMPLETE") return "EXECUTED";
  if (s === "CANCELLED") return "CANCELLED";
  if (s === "REJECTED") return "REJECTED";
  if (s === "PARTIAL" || s === "PARTIALLY_FILLED") return "PARTIAL";
  return "OPEN";
}

function mapKiteOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t === "LIMIT") return "LIMIT";
  if (t === "SL") return "SL";
  if (t === "SL-M") return "SL-M";
  return "MARKET";
}

function mapKiteProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "MIS") return "MIS";
  if (p === "NRML") return "NRML";
  return "CNC";
}

function mapKiteOrder(item: KiteOrderBookItem): MarketOrder {
  const exchange: Exchange = item.exchange === "BSE" ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.average_price || item.price || 0);

  return {
    id: String(item.order_id),
    uniqueOrderId: item.exchange_order_id,
    statusText: item.status,
    symbol: item.tradingsymbol || "UNKNOWN",
    companyName: item.tradingsymbol || "UNKNOWN",
    exchange,
    side: item.transaction_type === "SELL" ? "SELL" : "BUY",
    product: mapKiteProduct(item.product),
    orderType: mapKiteOrderType(item.order_type),
    quantity: Number(item.quantity || 0),
    filledQuantity: Number(item.filled_quantity || 0),
    price,
    triggerPrice:
      item.trigger_price && item.trigger_price > 0
        ? item.trigger_price
        : undefined,
    ltp: price,
    validity: item.validity === "IOC" ? "IOC" : "DAY",
    status: mapKiteStatus(item.status),
    brokerId: "zerodha",
    brokerName: "Zerodha",
    notes: item.status_message || item.tag || undefined,
    createdAt: item.order_timestamp || now,
    updatedAt: item.exchange_update_timestamp || item.order_timestamp || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Zerodha session not found in database. Please login with Kite.",
        },
        { status: 401 },
      );
    }

    const [ordersRes, tradesRes] = await Promise.allSettled([
      kiteGetOrders({ apiKey, accessToken }),
      kiteGetTrades({ apiKey, accessToken }),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapKiteOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Zerodha orders.";
    const status = /token|unauthori|expired|403|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
