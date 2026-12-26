import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type FivePaisaOrderBookItem,
  fivePaisaGetOrderBook,
  fivePaisaGetTradeBook,
} from "@/lib/fivepaisa";
import type { Exchange, MarketOrder, OrderStatus } from "@/lib/types";

function mapFivePaisaStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("executed") || s.includes("complete") || s.includes("full")) {
    return "EXECUTED";
  }
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("part")) return "PARTIAL";
  return "OPEN";
}

function mapFivePaisaOrder(item: FivePaisaOrderBookItem): MarketOrder {
  const exchange: Exchange =
    String(item.Exch ?? "N").toUpperCase() === "B" ? "BSE" : "NSE";
  const now = new Date().toISOString();
  const qty = Number(item.Qty || 0);
  const pending = Number(item.PendingQty || 0);
  const price = Number(item.AveragePrice || item.Rate || 0);
  const trigger = Number(item.SLTriggerRate || 0);
  const statusText = item.OrderStatus || item.Status;

  return {
    id: String(
      item.ExchOrderID && item.ExchOrderID !== "0"
        ? item.ExchOrderID
        : item.BrokerOrderId || item.RemoteOrderID || Date.now(),
    ),
    uniqueOrderId: item.RemoteOrderID,
    statusText,
    symbol: item.ScripName || String(item.ScripCode ?? "") || "UNKNOWN",
    companyName: item.ScripName || String(item.ScripCode ?? "") || "UNKNOWN",
    exchange,
    side: String(item.BuySell ?? "B").toUpperCase() === "S" ? "SELL" : "BUY",
    product: String(item.DelvIntra ?? "").toUpperCase() === "I" ? "MIS" : "CNC",
    orderType: trigger > 0 ? "SL" : price > 0 ? "LIMIT" : "MARKET",
    quantity: qty,
    filledQuantity: Math.max(0, qty - pending),
    price,
    triggerPrice: trigger > 0 ? trigger : undefined,
    ltp: price,
    validity: "DAY",
    status: mapFivePaisaStatus(statusText),
    brokerId: "5paisa",
    brokerName: "5paisa",
    notes: item.Reason || undefined,
    createdAt: item.OrderDateTime || now,
    updatedAt: item.OrderDateTime || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        {
          error:
            "5paisa session not found in database. Please reconnect 5paisa.",
        },
        { status: 401 },
      );
    }

    const auth = { userKey, accessToken, clientCode };
    const [ordersRes, tradesRes] = await Promise.allSettled([
      fivePaisaGetOrderBook(auth),
      fivePaisaGetTradeBook(auth),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapFivePaisaOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch 5paisa orders.";
    const status = /token|auth|session|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
