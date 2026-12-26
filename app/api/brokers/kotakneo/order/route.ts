import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type KotakPlaceOrderJData,
  kotakPlaceOrder,
} from "@/lib/kotakneo";
import type { CreateOrderInput, MarketOrder, OrderType } from "@/lib/types";

function mapOrderType(orderType: OrderType): KotakPlaceOrderJData["pt"] {
  switch (orderType) {
    case "LIMIT":
      return "L";
    case "SL":
      return "SL";
    case "SL-M":
      return "SL-M";
    case "MARKET":
    default:
      return "MKT";
  }
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        {
          error:
            "Kotak Neo session not found in database. Please reconnect Kotak Neo first.",
        },
        { status: 401 },
      );
    }

    const body = (await request.json()) as Partial<CreateOrderInput>;
    if (!body.symbol?.trim()) {
      return NextResponse.json(
        { error: "Stock symbol is required." },
        { status: 400 },
      );
    }

    const quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 },
      );
    }

    const exchange = body.exchange === "BSE" ? "BSE" : "NSE";
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const orderType: OrderType = body.orderType ?? "MARKET";
    const product = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const rawSym = body.symbol.trim().toUpperCase();
    const tradingSymbol = rawSym.includes("-") ? rawSym : `${rawSym}-EQ`;

    const numericPrice =
      (orderType === "LIMIT" || orderType === "SL") &&
      body.price &&
      Number(body.price) > 0
        ? Number(body.price)
        : 0;
    const numericTrigger =
      (orderType === "SL" || orderType === "SL-M") &&
      body.triggerPrice &&
      Number(body.triggerPrice) > 0
        ? Number(body.triggerPrice)
        : 0;

    const jData: KotakPlaceOrderJData = {
      am: "NO",
      dq: "0",
      es: exchange === "BSE" ? "bse_cm" : "nse_cm",
      mp: "0",
      pc: product,
      pf: "N",
      pr: numericPrice > 0 ? String(numericPrice) : "0",
      pt: mapOrderType(orderType),
      qt: String(quantity),
      rt: validity,
      tp: numericTrigger > 0 ? String(numericTrigger) : "0",
      ts: tradingSymbol,
      tt: side === "SELL" ? "S" : "B",
    };

    const kotakResponse = await kotakPlaceOrder(
      { baseUrl, tradingToken, tradingSid },
      jData,
    );

    const now = new Date().toISOString();
    const order: MarketOrder = {
      id: kotakResponse.nOrdNo || `KN-${Date.now()}`,
      symbol: tradingSymbol,
      companyName: tradingSymbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: 0,
      price: numericPrice,
      triggerPrice: numericTrigger > 0 ? numericTrigger : undefined,
      ltp: numericPrice,
      validity: body.validity ?? "DAY",
      status: "OPEN",
      brokerId: "kotakneo",
      brokerName: "Kotak Neo",
      notes: body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, kotakResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kotak Neo order placement failed.";
    const status = /token|sid|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
