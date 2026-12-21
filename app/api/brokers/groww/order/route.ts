import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type GrowwPlaceOrderPayload,
  growwPlaceOrder,
} from "@/lib/groww";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderStatus,
} from "@/lib/types";

function mapGrowwStatus(rawStatus?: string): OrderStatus {
  const status = (rawStatus ?? "").toUpperCase();
  if (status === "COMPLETE" || status === "EXECUTED") return "EXECUTED";
  if (status === "CANCELLED" || status === "CANCELED") return "CANCELLED";
  if (status === "REJECTED" || status === "FAILED") return "REJECTED";
  if (status === "PARTIAL" || status === "PARTIALLY_FILLED") return "PARTIAL";
  return "OPEN";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderInput> & {
      accessToken?: string;
    };

    const saved = await getBrokerCredentialsFromDb("groww");
    const accessToken =
      body.accessToken?.trim() || saved?.accessToken?.trim() || "";
    if (!accessToken) {
      return NextResponse.json(
        {
          error:
            "Groww access token not found in database. Please reconnect Groww first.",
        },
        { status: 401 },
      );
    }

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
    const orderType = body.orderType ?? "MARKET";
    const product = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const tradingSymbol = body.symbol
      .trim()
      .toUpperCase()
      .replace(/-EQ$/i, "");

    const orderReferenceId = `SG-${Date.now()}`;

    const payload: GrowwPlaceOrderPayload = {
      trading_symbol: tradingSymbol,
      quantity,
      validity,
      exchange,
      segment: "CASH",
      product,
      order_type: orderType,
      transaction_type: side,
      order_reference_id: orderReferenceId,
      ...((orderType === "LIMIT" || orderType === "SL") &&
      body.price &&
      Number(body.price) > 0
        ? { price: Number(body.price) }
        : {}),
      ...((orderType === "SL" || orderType === "SL-M") &&
      body.triggerPrice &&
      Number(body.triggerPrice) > 0
        ? { trigger_price: Number(body.triggerPrice) }
        : {}),
    };

    const growwResult = await growwPlaceOrder(accessToken, payload);
    const now = new Date().toISOString();
    const numericPrice =
      body.price && Number(body.price) > 0 ? Number(body.price) : 0;

    const order: MarketOrder = {
      id: growwResult.groww_order_id || orderReferenceId,
      uniqueOrderId: growwResult.order_reference_id || orderReferenceId,
      statusText: growwResult.order_status,
      symbol: tradingSymbol,
      companyName: tradingSymbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity:
        mapGrowwStatus(growwResult.order_status) === "EXECUTED" ? quantity : 0,
      price: numericPrice,
      triggerPrice:
        body.triggerPrice && Number(body.triggerPrice) > 0
          ? Number(body.triggerPrice)
          : undefined,
      ltp: numericPrice,
      validity: body.validity ?? "DAY",
      status: mapGrowwStatus(growwResult.order_status),
      brokerId: "groww",
      brokerName: "Groww",
      notes: growwResult.remark || body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({
      order,
      growwResponse: growwResult,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Groww order placement failed.";
    const status = /401|unauthori|expired|invalid token/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
