import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type FyersPlaceOrderPayload,
  fyersPlaceOrder,
} from "@/lib/fyers";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapOrderType(orderType: OrderType): FyersPlaceOrderPayload["type"] {
  switch (orderType) {
    case "LIMIT":
      return 1;
    case "SL-M":
      return 3;
    case "SL":
      return 4;
    case "MARKET":
    default:
      return 2;
  }
}

function mapProductType(
  product: ProductType,
): FyersPlaceOrderPayload["productType"] {
  switch (product) {
    case "MIS":
      return "INTRADAY";
    case "NRML":
      return "MARGIN";
    case "CNC":
    default:
      return "CNC";
  }
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Fyers session not found in database. Please login with Fyers first.",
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
    const product: ProductType = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";

    const rawSym = body.symbol.trim().toUpperCase();
    const fyersSymbol = rawSym.includes(":")
      ? rawSym
      : `${exchange}:${rawSym.includes("-") ? rawSym : `${rawSym}-EQ`}`;

    const limitPrice =
      (orderType === "LIMIT" || orderType === "SL") &&
      body.price &&
      Number(body.price) > 0
        ? Number(body.price)
        : 0;
    const stopPrice =
      (orderType === "SL" || orderType === "SL-M") &&
      body.triggerPrice &&
      Number(body.triggerPrice) > 0
        ? Number(body.triggerPrice)
        : 0;

    const payload: FyersPlaceOrderPayload = {
      symbol: fyersSymbol,
      qty: quantity,
      type: mapOrderType(orderType),
      side: side === "SELL" ? -1 : 1,
      productType: mapProductType(product),
      limitPrice,
      stopPrice,
      validity,
      disclosedQty: 0,
      offlineOrder: false,
      ...(body.notes?.trim()
        ? { orderTag: body.notes.trim().slice(0, 20) }
        : {}),
    };

    const fyersResponse = await fyersPlaceOrder({ appId, accessToken }, payload);
    const now = new Date().toISOString();

    const order: MarketOrder = {
      id: fyersResponse.id || `FY-${Date.now()}`,
      uniqueOrderId: fyersResponse.exchOrdId,
      symbol: fyersSymbol,
      companyName: fyersSymbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: 0,
      price: limitPrice,
      triggerPrice: stopPrice > 0 ? stopPrice : undefined,
      ltp: limitPrice,
      validity: body.validity ?? "DAY",
      status: "OPEN",
      brokerId: "fyers",
      brokerName: "Fyers",
      notes: fyersResponse.message || body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, fyersResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Fyers order placement failed.";
    const status = /token|unauthori|expired|401|-8|-15|-16|-17/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
