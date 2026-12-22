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
  type UpstoxOrderBookItem,
  upstoxGetOrderBook,
  upstoxGetTradeBook,
} from "@/lib/upstox";

function mapUpstoxStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s === "complete" || s === "completed") return "EXECUTED";
  if (s === "cancelled" || s === "canceled") return "CANCELLED";
  if (s === "rejected") return "REJECTED";
  if (s.includes("partial")) return "PARTIAL";
  return "OPEN";
}

function mapUpstoxOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t === "LIMIT") return "LIMIT";
  if (t === "SL") return "SL";
  if (t === "SL-M") return "SL-M";
  return "MARKET";
}

function mapUpstoxProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "I" || p === "MIS") return "MIS";
  return "CNC";
}

function mapUpstoxOrder(item: UpstoxOrderBookItem): MarketOrder {
  const exchange: Exchange = item.exchange?.startsWith("BSE") ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.average_price || item.price || 0);

  return {
    id: String(item.order_id),
    uniqueOrderId: item.exchange_order_id,
    statusText: item.status,
    symbol: item.trading_symbol || item.instrument_token || "UNKNOWN",
    companyName: item.trading_symbol || item.instrument_token || "UNKNOWN",
    exchange,
    side: item.transaction_type === "SELL" ? "SELL" : "BUY",
    product: mapUpstoxProduct(item.product),
    orderType: mapUpstoxOrderType(item.order_type),
    quantity: Number(item.quantity || 0),
    filledQuantity: Number(item.filled_quantity || 0),
    price,
    triggerPrice:
      item.trigger_price && item.trigger_price > 0
        ? item.trigger_price
        : undefined,
    ltp: price,
    validity: item.validity === "IOC" ? "IOC" : "DAY",
    status: mapUpstoxStatus(item.status),
    brokerId: "upstox",
    brokerName: "Upstox",
    notes: item.status_message || item.tag || undefined,
    createdAt: item.order_timestamp || now,
    updatedAt: item.exchange_timestamp || item.order_timestamp || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        {
          error:
            "Upstox session not found in database. Please reconnect Upstox.",
        },
        { status: 401 },
      );
    }

    const [ordersRes, tradesRes] = await Promise.allSettled([
      upstoxGetOrderBook(accessToken),
      upstoxGetTradeBook(accessToken),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapUpstoxOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Upstox orders.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
