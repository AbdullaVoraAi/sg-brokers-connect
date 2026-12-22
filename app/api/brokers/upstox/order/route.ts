import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import type {
  CreateOrderInput,
  MarketOrder,
  ProductType,
} from "@/lib/types";
import {
  type UpstoxPlaceOrderPayload,
  upstoxPlaceOrder,
} from "@/lib/upstox";

function mapProduct(product: ProductType): UpstoxPlaceOrderPayload["product"] {
  if (product === "MIS") return "I";
  return "D";
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        {
          error:
            "Upstox session not found in database. Please reconnect Upstox first.",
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

    const instrumentToken = body.symboltoken?.trim() || "";
    if (!instrumentToken || !instrumentToken.includes("|")) {
      return NextResponse.json(
        {
          error:
            "Upstox requires an instrument_token in the Symbol Token field (e.g. NSE_EQ|INE669E01016).",
        },
        { status: 400 },
      );
    }

    const exchange = body.exchange === "BSE" ? "BSE" : "NSE";
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const orderType = body.orderType ?? "MARKET";
    const product: ProductType = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const symbol = body.symbol.trim().toUpperCase();

    const price =
      (orderType === "LIMIT" || orderType === "SL") &&
      body.price &&
      Number(body.price) > 0
        ? Number(body.price)
        : 0;
    const triggerPrice =
      (orderType === "SL" || orderType === "SL-M") &&
      body.triggerPrice &&
      Number(body.triggerPrice) > 0
        ? Number(body.triggerPrice)
        : 0;

    const payload: UpstoxPlaceOrderPayload = {
      quantity,
      product: mapProduct(product),
      validity,
      price,
      instrument_token: instrumentToken,
      order_type: orderType,
      transaction_type: side,
      disclosed_quantity: 0,
      trigger_price: triggerPrice,
      is_amo: false,
      ...(body.notes?.trim() ? { tag: body.notes.trim().slice(0, 40) } : {}),
    };

    const upstoxResponse = await upstoxPlaceOrder(accessToken, payload);
    const now = new Date().toISOString();

    const order: MarketOrder = {
      id: upstoxResponse.order_id || `UP-${Date.now()}`,
      symbol,
      companyName: symbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: 0,
      price,
      triggerPrice: triggerPrice > 0 ? triggerPrice : undefined,
      ltp: price,
      validity: body.validity ?? "DAY",
      status: "OPEN",
      brokerId: "upstox",
      brokerName: "Upstox",
      notes: body.notes?.trim() || `Instrument: ${instrumentToken}`,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, upstoxResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upstox order placement failed.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
