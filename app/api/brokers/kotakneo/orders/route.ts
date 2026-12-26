import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type KotakOrderBookItem,
  kotakGetOrders,
  kotakGetTrades,
} from "@/lib/kotakneo";
import type {
  Exchange,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapKotakStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("complete") || s.includes("traded")) return "EXECUTED";
  if (s.includes("cancel") || s.includes("expired")) return "CANCELLED";
  if (s.includes("reject")) return "REJECTED";
  if (s.includes("part")) return "PARTIAL";
  return "OPEN";
}

function mapKotakOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase();
  if (t === "L" || t === "LIMIT") return "LIMIT";
  if (t === "SL") return "SL";
  if (t === "SL-M" || t === "SLM") return "SL-M";
  return "MARKET";
}

function mapKotakProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase();
  if (p === "MIS") return "MIS";
  if (p === "NRML") return "NRML";
  return "CNC";
}

function mapKotakOrder(item: KotakOrderBookItem): MarketOrder {
  const exchange: Exchange = String(item.exSeg ?? "")
    .toLowerCase()
    .startsWith("bse")
    ? "BSE"
    : "NSE";
  const now = new Date().toISOString();
  const price = Number(item.avgPrc || item.prc || 0);
  const trigger = Number(item.trgPrc || 0);

  return {
    id: String(item.nOrdNo),
    uniqueOrderId: item.exOrdId,
    statusText: item.ordSt,
    symbol: item.trdSym || "UNKNOWN",
    companyName: item.trdSym || "UNKNOWN",
    exchange,
    side: String(item.trnsTp ?? "B").toUpperCase() === "S" ? "SELL" : "BUY",
    product: mapKotakProduct(item.prod),
    orderType: mapKotakOrderType(item.prcTp),
    quantity: Number(item.qty || 0),
    filledQuantity: Number(item.fldQty || 0),
    price,
    triggerPrice: trigger > 0 ? trigger : undefined,
    ltp: price,
    validity: String(item.vldt ?? "DAY").toUpperCase() === "IOC" ? "IOC" : "DAY",
    status: mapKotakStatus(item.ordSt),
    brokerId: "kotakneo",
    brokerName: "Kotak Neo",
    notes: item.rejRsn || undefined,
    createdAt: item.ordEntTm || now,
    updatedAt: item.flDt || item.ordEntTm || now,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        {
          error:
            "Kotak Neo session not found in database. Please reconnect Kotak Neo.",
        },
        { status: 401 },
      );
    }

    const auth = { baseUrl, tradingToken, tradingSid };
    const [ordersRes, tradesRes] = await Promise.allSettled([
      kotakGetOrders(auth),
      kotakGetTrades(auth),
    ]);

    if (ordersRes.status === "rejected" && tradesRes.status === "rejected") {
      throw ordersRes.reason;
    }

    const rawOrders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const trades = tradesRes.status === "fulfilled" ? tradesRes.value : [];

    return NextResponse.json({
      orders: rawOrders.map(mapKotakOrder),
      trades,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Kotak Neo orders.";
    const status = /token|sid|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
