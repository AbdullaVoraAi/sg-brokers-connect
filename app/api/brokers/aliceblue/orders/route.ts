import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type AliceOrderBookItem,
  aliceGetOrderBook,
  aliceGetTradeBook,
} from "@/lib/aliceblue";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapAliceStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("complete") || s.includes("executed") || s.includes("traded"))
    return "EXECUTED";
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  return "OPEN";
}

function mapAliceOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t === "LIMIT" || t === "L") return "LIMIT";
  if (t === "SLM" || t === "SL-M") return "SL-M";
  if (t === "SL" || t === "SL-L") return "SL";
  return "MARKET";
}

function mapAliceProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "INTRADAY" || p === "MIS") return "MIS";
  if (p === "LONGTERM" || p === "NRML") return "NRML";
  return "CNC";
}

function mapAliceOrder(item: AliceOrderBookItem): MarketOrder {
  const now = new Date().toISOString();
  const sym = item.tradingSymbol || "UNKNOWN";
  const exchange: Exchange =
    (item.exchange ?? "").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const price = Number(item.averageTradedPrice || item.price || 0);

  return {
    id: String(item.brokerOrderId),
    uniqueOrderId: item.exchangeOrderId,
    statusText: item.orderStatus,
    symbol: sym,
    companyName: sym,
    exchange,
    side: (item.transactionType ?? "").toUpperCase() === "SELL" ? "SELL" : "BUY",
    product: mapAliceProduct(item.product),
    orderType: mapAliceOrderType(item.orderType),
    quantity: Number(item.quantity || 0),
    filledQuantity: Number(item.filledQuantity || 0),
    price,
    ltp: price,
    validity: "DAY",
    status: mapAliceStatus(item.orderStatus),
    brokerId: "aliceblue",
    brokerName: "Alice Blue",
    notes: item.rejectionReason || undefined,
    createdAt: item.orderTime || now,
    updatedAt: item.orderTime || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found in database. Please login with Alice Blue.",
        },
        { status: 401 },
      );
    }

    const [ordersRes, tradesRes] = await Promise.allSettled([
      aliceGetOrderBook(userSession),
      aliceGetTradeBook(userSession),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapAliceOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Alice Blue orders.";
    const status = /token|session|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
