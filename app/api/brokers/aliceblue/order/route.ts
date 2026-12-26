import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type AlicePlaceOrderPayload,
  alicePlaceOrder,
} from "@/lib/aliceblue";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapOrderType(orderType: OrderType): AlicePlaceOrderPayload["orderType"] {
  switch (orderType) {
    case "LIMIT":
      return "LIMIT";
    case "SL-M":
      return "SLM";
    case "SL":
      return "SL";
    case "MARKET":
    default:
      return "MARKET";
  }
}

function mapProductType(
  product: ProductType,
): AlicePlaceOrderPayload["product"] {
  switch (product) {
    case "MIS":
      return "INTRADAY";
    case "NRML":
      return "LONGTERM";
    case "CNC":
    default:
      return "DELIVERY";
  }
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found in database. Please login with Alice Blue first.",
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

    const instrumentId = body.symboltoken?.trim();
    if (!instrumentId) {
      return NextResponse.json(
        {
          error:
            "Instrument ID (symboltoken / scrip code) is required for Alice Blue orders.",
        },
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

    const exchange: AlicePlaceOrderPayload["exchange"] =
      body.exchange === "BSE" ? "BSE" : "NSE";
    const transactionType = body.side === "SELL" ? "SELL" : "BUY";
    const orderType: OrderType = body.orderType ?? "MARKET";
    const product: ProductType = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";

    const price =
      (orderType === "LIMIT" || orderType === "SL") &&
      body.price &&
      Number(body.price) > 0
        ? Number(body.price)
        : 0;
    const slTriggerPrice =
      (orderType === "SL" || orderType === "SL-M") &&
      body.triggerPrice &&
      Number(body.triggerPrice) > 0
        ? Number(body.triggerPrice)
        : 0;

    const payload: AlicePlaceOrderPayload = {
      instrumentId,
      exchange,
      transactionType,
      quantity,
      orderComplexity: "REGULAR",
      product: mapProductType(product),
      orderType: mapOrderType(orderType),
      validity,
      price,
      slTriggerPrice,
      disclosedQuantity: 0,
      ...(body.notes?.trim()
        ? { orderTag: body.notes.trim().slice(0, 20) }
        : {}),
    };

    const res = await alicePlaceOrder(userSession, payload);
    const now = new Date().toISOString();

    const order: MarketOrder = {
      id: res.brokerOrderId || `AB-${Date.now()}`,
      symbol: body.symbol.trim().toUpperCase(),
      companyName: body.symbol.trim().toUpperCase(),
      exchange,
      side: transactionType,
      product,
      orderType,
      quantity,
      filledQuantity: orderType === "MARKET" ? quantity : 0,
      price,
      triggerPrice: slTriggerPrice > 0 ? slTriggerPrice : undefined,
      ltp: price,
      validity,
      status: "OPEN",
      brokerId: "aliceblue",
      brokerName: "Alice Blue",
      notes: body.notes?.trim() || undefined,
      createdAt: res.requestTime || now,
      updatedAt: res.requestTime || now,
    };

    return NextResponse.json({ order, raw: res }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to place Alice Blue order.";
    const status = /token|session|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
