import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type MotilalOrderBookItem,
  motilalGetOrderBook,
  motilalGetTradeBook,
} from "@/lib/motilal";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapMotilalStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("traded") || s.includes("complete") || s.includes("executed")) {
    return "EXECUTED";
  }
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("part")) return "PARTIAL";
  return "OPEN";
}

function mapMotilalOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t.includes("LIMIT")) return "LIMIT";
  if (t.includes("STOP")) return "SL";
  return "MARKET";
}

function mapMotilalProduct(raw?: string): ProductType {
  const p = (raw ?? "").toLowerCase();
  if (p.includes("value") || p.includes("intra")) return "MIS";
  if (p.includes("normal")) return "NRML";
  return "CNC";
}

function mapMotilalOrder(item: MotilalOrderBookItem): MarketOrder {
  const exchange: Exchange =
    String(item.exchange ?? "NSE").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.averageprice || item.price || 0);
  const trigger = Number(item.triggerprice || 0);

  return {
    id: String(item.uniqueorderid || item.orderid || Date.now()),
    uniqueOrderId: item.uniqueorderid || item.exchangeorderid,
    statusText: item.orderstatus,
    symbol: item.symbol || String(item.symboltoken ?? "") || "UNKNOWN",
    companyName: item.symbol || String(item.symboltoken ?? "") || "UNKNOWN",
    exchange,
    side:
      String(item.buyorsell ?? "BUY").toUpperCase() === "SELL" ? "SELL" : "BUY",
    product: mapMotilalProduct(item.producttype),
    orderType: mapMotilalOrderType(item.ordertype),
    quantity: Number(item.orderqty || 0),
    filledQuantity: Number(item.filledqty || 0),
    price,
    triggerPrice: trigger > 0 ? trigger : undefined,
    ltp: price,
    validity:
      String(item.orderduration ?? "DAY").toUpperCase() === "IOC"
        ? "IOC"
        : "DAY",
    status: mapMotilalStatus(item.orderstatus),
    brokerId: "motilal",
    brokerName: "Motilal Oswal",
    notes: item.error || undefined,
    createdAt: item.recordinserttime || now,
    updatedAt: item.recordinserttime || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = saved?.clientId?.trim();
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const authToken = saved?.accessToken?.trim();

    if (!userid || !apiKey || !authToken) {
      return NextResponse.json(
        {
          error:
            "Motilal Oswal session not found in database. Please reconnect.",
        },
        { status: 401 },
      );
    }

    const auth = { apiKey, apiSecret, userid, authToken };
    const [ordersRes, tradesRes] = await Promise.allSettled([
      motilalGetOrderBook(auth),
      motilalGetTradeBook(auth),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapMotilalOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Motilal Oswal orders.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
