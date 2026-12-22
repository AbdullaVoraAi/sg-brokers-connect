import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type IciciPlaceOrderPayload,
  iciciPlaceOrder,
} from "@/lib/icicidirect";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapProduct(product: ProductType): IciciPlaceOrderPayload["product"] {
  if (product === "MIS") return "margin";
  return "cash";
}

function mapOrderType(
  orderType: OrderType,
): IciciPlaceOrderPayload["order_type"] {
  if (orderType === "LIMIT") return "limit";
  if (orderType === "SL" || orderType === "SL-M") return "stoploss";
  return "market";
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        {
          error:
            "ICICI Direct session not found in database. Please reconnect ICICI Direct first.",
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
    const validity = body.validity === "IOC" ? "ioc" : "day";
    const stockCode = body.symbol
      .trim()
      .toUpperCase()
      .replace(/-EQ$/i, "");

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

    const iciciResponse = await iciciPlaceOrder({
      apiKey,
      apiSecret,
      sessionToken,
      payload: {
        stock_code: stockCode,
        exchange_code: exchange,
        product: mapProduct(product),
        action: side === "SELL" ? "sell" : "buy",
        order_type: mapOrderType(orderType),
        quantity: String(quantity),
        price: numericPrice > 0 ? String(numericPrice) : "0",
        validity,
        disclosed_quantity: "0",
        ...(numericTrigger > 0 ? { stoploss: String(numericTrigger) } : {}),
        ...(body.notes?.trim()
          ? { user_remark: body.notes.trim().slice(0, 50) }
          : {}),
      },
    });

    const now = new Date().toISOString();
    const order: MarketOrder = {
      id: iciciResponse.order_id || `IC-${Date.now()}`,
      symbol: stockCode,
      companyName: stockCode,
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
      brokerId: "icicidirect",
      brokerName: "ICICI Direct",
      notes: iciciResponse.message || body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, iciciResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "ICICI Direct order placement failed.";
    const status = /session|token|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
