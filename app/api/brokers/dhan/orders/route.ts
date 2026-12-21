import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type DhanOrderBookItem,
  dhanGetOrders,
  dhanGetTrades,
} from "@/lib/dhan";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapDhanStatus(rawStatus?: string): OrderStatus {
  const status = (rawStatus ?? "").toUpperCase();
  if (status === "TRADED" || status === "EXECUTED" || status === "COMPLETE") {
    return "EXECUTED";
  }
  if (status === "CANCELLED" || status === "EXPIRED") return "CANCELLED";
  if (status === "REJECTED") return "REJECTED";
  if (status === "PART_TRADED") return "PARTIAL";
  return "OPEN";
}

function mapDhanOrderType(raw?: string): OrderType {
  switch ((raw ?? "").toUpperCase()) {
    case "LIMIT":
      return "LIMIT";
    case "STOP_LOSS":
      return "SL";
    case "STOP_LOSS_MARKET":
      return "SL-M";
    default:
      return "MARKET";
  }
}

function mapDhanProduct(raw?: string): ProductType {
  switch ((raw ?? "").toUpperCase()) {
    case "INTRADAY":
      return "MIS";
    case "MARGIN":
      return "NRML";
    default:
      return "CNC";
  }
}

function mapDhanOrder(item: DhanOrderBookItem): MarketOrder {
  const exchange: Exchange = item.exchangeSegment?.startsWith("BSE")
    ? "BSE"
    : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.averageTradedPrice || item.price || 0);

  return {
    id: item.orderId,
    uniqueOrderId: item.correlationId || item.exchangeOrderId,
    statusText: item.orderStatus,
    symbol: item.tradingSymbol || item.securityId || "UNKNOWN",
    companyName: item.tradingSymbol || item.securityId || "UNKNOWN",
    exchange,
    side: item.transactionType === "SELL" ? "SELL" : "BUY",
    product: mapDhanProduct(item.productType),
    orderType: mapDhanOrderType(item.orderType),
    quantity: Number(item.quantity || 0),
    filledQuantity: Number(item.filledQty || 0),
    price,
    triggerPrice:
      item.triggerPrice && item.triggerPrice > 0
        ? item.triggerPrice
        : undefined,
    ltp: price,
    validity: item.validity === "IOC" ? "IOC" : "DAY",
    status: mapDhanStatus(item.orderStatus),
    brokerId: "dhan",
    brokerName: "Dhan",
    notes: item.omsErrorDescription || undefined,
    createdAt: item.createTime || now,
    updatedAt: item.updateTime || item.createTime || now,
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
    };
    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken =
      body.accessToken?.trim() || saved?.accessToken?.trim() || "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Dhan access token is missing. Please reconnect Dhan." },
        { status: 401 },
      );
    }

    const [ordersRes, tradesRes] = await Promise.allSettled([
      dhanGetOrders(accessToken),
      dhanGetTrades(accessToken),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapDhanOrder),
      rawOrders,
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Dhan orders.";
    const status = /401|unauthori|expired|invalid token/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
