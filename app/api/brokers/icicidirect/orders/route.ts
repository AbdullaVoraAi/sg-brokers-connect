import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type IciciOrderBookItem,
  iciciGetOrderList,
  iciciGetTradeList,
} from "@/lib/icicidirect";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapIciciStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("executed") || s.includes("complete")) return "EXECUTED";
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("part")) return "PARTIAL";
  return "OPEN";
}

function mapIciciOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toLowerCase();
  if (t.includes("limit")) return "LIMIT";
  if (t.includes("stop")) return "SL";
  return "MARKET";
}

function mapIciciProduct(raw?: string): ProductType {
  const p = (raw ?? "").toLowerCase();
  if (p.includes("margin") || p.includes("intra")) return "MIS";
  if (p.includes("future") || p.includes("option")) return "NRML";
  return "CNC";
}

function mapIciciOrder(item: IciciOrderBookItem): MarketOrder {
  const exchange: Exchange =
    String(item.exchange_code ?? "NSE").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const qty = Number(item.quantity || 0);
  const pending = Number(item.pending_quantity || 0);
  const price = Number(item.average_price || item.price || 0);
  const trigger = Number(item.stoploss || 0);

  return {
    id: String(item.order_id),
    uniqueOrderId: item.exchange_order_id,
    statusText: item.status,
    symbol: item.stock_code || "UNKNOWN",
    companyName: item.stock_code || "UNKNOWN",
    exchange,
    side:
      String(item.action ?? "buy").toLowerCase() === "sell" ? "SELL" : "BUY",
    product: mapIciciProduct(item.product_type),
    orderType: mapIciciOrderType(item.order_type),
    quantity: qty,
    filledQuantity: Math.max(0, qty - pending),
    price,
    triggerPrice: trigger > 0 ? trigger : undefined,
    ltp: price,
    validity:
      String(item.validity ?? "day").toLowerCase() === "ioc" ? "IOC" : "DAY",
    status: mapIciciStatus(item.status),
    brokerId: "icicidirect",
    brokerName: "ICICI Direct",
    notes: item.text || item.user_remark || undefined,
    createdAt: item.order_datetime || now,
    updatedAt: item.exchange_ack_date || item.order_datetime || now,
  };
}

export async function GET(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        {
          error:
            "ICICI Direct session not found in database. Please reconnect.",
        },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const exchangeCode = searchParams.get("exchange") || "NSE";

    const [ordersRes, tradesRes] = await Promise.allSettled([
      iciciGetOrderList({ apiKey, apiSecret, sessionToken, exchangeCode }),
      iciciGetTradeList({ apiKey, apiSecret, sessionToken, exchangeCode }),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapIciciOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch ICICI Direct orders.";
    const status = /session|token|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
