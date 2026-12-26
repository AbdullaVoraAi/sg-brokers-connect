import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type FyersOrderBookItem,
  fyersGetOrders,
  fyersGetTradeBook,
} from "@/lib/fyers";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapFyersStatus(code?: number): OrderStatus {
  // 1=Cancelled, 2=Traded, 4=Transit, 5=Rejected, 6=Pending, 7=Expired
  if (code === 2) return "EXECUTED";
  if (code === 1 || code === 7) return "CANCELLED";
  if (code === 5) return "REJECTED";
  return "OPEN";
}

function mapFyersOrderType(type?: number): OrderType {
  if (type === 1) return "LIMIT";
  if (type === 3) return "SL-M";
  if (type === 4) return "SL";
  return "MARKET";
}

function mapFyersProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "INTRADAY") return "MIS";
  if (p === "MARGIN") return "NRML";
  return "CNC";
}

function mapFyersOrder(item: FyersOrderBookItem): MarketOrder {
  const sym = item.symbol || "UNKNOWN";
  const exchange: Exchange = sym.startsWith("BSE:") ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.tradedPrice || item.limitPrice || 0);
  const statusMap: Record<number, string> = {
    1: "CANCELLED",
    2: "TRADED",
    4: "TRANSIT",
    5: "REJECTED",
    6: "PENDING",
    7: "EXPIRED",
  };

  return {
    id: String(item.id),
    uniqueOrderId: item.exchOrdId,
    statusText: item.status !== undefined ? statusMap[item.status] : undefined,
    symbol: sym,
    companyName: sym,
    exchange,
    side: item.side === -1 ? "SELL" : "BUY",
    product: mapFyersProduct(item.productType),
    orderType: mapFyersOrderType(item.type),
    quantity: Number(item.qty || 0),
    filledQuantity: Number(item.filledQty || 0),
    price,
    triggerPrice:
      item.stopPrice && item.stopPrice > 0 ? item.stopPrice : undefined,
    ltp: price,
    validity: "DAY",
    status: mapFyersStatus(item.status),
    brokerId: "fyers",
    brokerName: "Fyers",
    notes: item.message || undefined,
    createdAt: item.orderDateTime || now,
    updatedAt: item.orderDateTime || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Fyers session not found in database. Please login with Fyers.",
        },
        { status: 401 },
      );
    }

    const auth = { appId, accessToken };
    const [ordersRes, tradesRes] = await Promise.allSettled([
      fyersGetOrders(auth),
      fyersGetTradeBook(auth),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapFyersOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Fyers orders.";
    const status = /token|unauthori|expired|401|-8|-15|-16|-17/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
