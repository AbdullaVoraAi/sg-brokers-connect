import { NextResponse } from "next/server";
import {
  type AngelOrderBookItem,
  type AngelTokens,
  angelGenerateTokens,
  angelGetOrderBook,
  angelGetTradeBook,
} from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import type {
  Exchange,
  MarketOrder,
  OrderSide,
  OrderStatus,
  OrderType,
  OrderValidity,
  ProductType,
} from "@/lib/types";

function normalizeStatus(raw?: string): OrderStatus {
  const s = (raw ?? "").toLowerCase().trim();
  if (s === "complete" || s === "executed" || s === "filled") return "EXECUTED";
  if (s === "cancelled" || s === "canceled") return "CANCELLED";
  if (s === "rejected") return "REJECTED";
  if (s === "partially executed" || s === "partial") return "PARTIAL";
  return "OPEN";
}

function normalizeOrderType(raw?: string): OrderType {
  const t = (raw ?? "").toUpperCase().trim();
  if (t === "MARKET") return "MARKET";
  if (t === "STOPLOSS_LIMIT" || t === "SL") return "SL";
  if (t === "STOPLOSS_MARKET" || t === "SL-M") return "SL-M";
  return "LIMIT";
}

function normalizeProduct(raw?: string): ProductType {
  const p = (raw ?? "").toUpperCase().trim();
  if (p === "DELIVERY" || p === "CNC") return "CNC";
  if (p === "CARRYFORWARD" || p === "NRML" || p === "MARGIN") return "NRML";
  return "MIS";
}

function normalizeValidity(raw?: string): OrderValidity {
  const d = (raw ?? "").toUpperCase().trim();
  if (d === "IOC") return "IOC";
  if (d === "GTT") return "GTT";
  return "DAY";
}

function parseAngelDate(raw?: string): string {
  if (!raw || !raw.trim()) return new Date().toISOString();
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return new Date().toISOString();
}

function mapAngelOrder(item: AngelOrderBookItem): MarketOrder {
  const qty = Number(item.quantity) || 0;
  const filled = Number(item.filledshares) || 0;
  const price = Number(item.price) || Number(item.averageprice) || 0;
  const avgPrice = Number(item.averageprice) || price;
  const trigger = Number(item.triggerprice);
  const exchange: Exchange =
    String(item.exchange ?? "NSE").toUpperCase() === "BSE" ? "BSE" : "NSE";
  const side: OrderSide =
    String(item.transactiontype ?? "BUY").toUpperCase() === "SELL"
      ? "SELL"
      : "BUY";
  const timestamp = parseAngelDate(item.updatetime || item.exchtime);

  return {
    id: String(item.orderid),
    uniqueOrderId: item.uniqueorderid,
    statusText: item.text?.trim() || undefined,
    symbol: item.tradingsymbol,
    companyName: item.tradingsymbol,
    exchange,
    side,
    product: normalizeProduct(item.producttype),
    orderType: normalizeOrderType(item.ordertype),
    quantity: qty,
    filledQuantity: filled,
    price,
    triggerPrice: trigger > 0 ? trigger : undefined,
    ltp: avgPrice,
    validity: normalizeValidity(item.duration),
    status: normalizeStatus(item.orderstatus || item.status),
    brokerId: "angelone",
    brokerName: "Angel One",
    notes: item.text?.trim() || item.ordertag?.trim() || undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("angelone");
    const apiKey = saved?.apiKey?.trim();
    const initialJwt = saved?.jwtToken?.trim();
    const refreshToken = saved?.refreshToken?.trim();

    if (!apiKey || !initialJwt) {
      return NextResponse.json(
        {
          error:
            "Angel One session or API key missing in database. Please re-login.",
        },
        { status: 401 },
      );
    }

    let jwtToken = initialJwt;
    let refreshedTokens: AngelTokens | undefined;

    let rawOrders;
    let trades;

    try {
      [rawOrders, trades] = await Promise.all([
        angelGetOrderBook({ apiKey, jwtToken }),
        angelGetTradeBook({ apiKey, jwtToken }).catch(() => []),
      ]);
    } catch (firstErr) {
      const e = firstErr as Error & { errorcode?: string; endpoint?: string };
      const isTokenError =
        /AG8001|AB8050|invalid token|token expired|unauthori/i.test(
          `${e.errorcode ?? ""} ${e.message ?? ""}`,
        );

      if (!refreshToken || !isTokenError) {
        throw firstErr;
      }

      refreshedTokens = await angelGenerateTokens({
        apiKey,
        jwtToken,
        refreshToken,
      });
      jwtToken = refreshedTokens.jwtToken;
      await upsertBrokerCredentialsInDb("angelone", {
        jwtToken: refreshedTokens.jwtToken,
        refreshToken: refreshedTokens.refreshToken,
        feedToken: refreshedTokens.feedToken,
      });

      [rawOrders, trades] = await Promise.all([
        angelGetOrderBook({ apiKey, jwtToken }),
        angelGetTradeBook({ apiKey, jwtToken }).catch(() => []),
      ]);
    }

    const orders = rawOrders.map(mapAngelOrder);

    return NextResponse.json({
      orders,
      trades,
      ...(refreshedTokens ? { tokens: refreshedTokens } : {}),
    });
  } catch (err) {
    const e = err as Error & { errorcode?: string; endpoint?: string };
    const message = e.message || "Failed to fetch Angel One order book.";
    console.error("[angelone/orders] error:", {
      endpoint: e.endpoint,
      errorcode: e.errorcode,
      message,
    });
    return NextResponse.json(
      {
        error: message,
        errorcode: e.errorcode,
        endpoint: e.endpoint,
      },
      { status: 401 },
    );
  }
}
