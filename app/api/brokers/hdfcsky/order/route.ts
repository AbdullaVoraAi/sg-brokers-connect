import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type HdfcPlaceOrderPayload,
  hdfcPlaceOrder,
} from "@/lib/hdfcsky";
import type { CreateOrderInput, MarketOrder, OrderType } from "@/lib/types";

function mapOrderType(
  orderType: OrderType,
): HdfcPlaceOrderPayload["order_type"] {
  if (orderType === "SL-M") return "SLM";
  return orderType;
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("hdfcsky");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientId = saved?.clientId?.trim() || "";

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        {
          error:
            "HDFC Sky session not found in database. Please login via OTP first.",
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
    if (!instrumentToken) {
      return NextResponse.json(
        {
          error:
            "HDFC Sky requires an instrument_token / security_id in the Symbol Token field.",
        },
        { status: 400 },
      );
    }

    const exchange = body.exchange === "BSE" ? "BSE" : "NSE";
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const orderType: OrderType = body.orderType ?? "MARKET";
    const product = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const symbol = body.symbol.trim().toUpperCase();
    const userOrderId = Date.now();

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

    const payload: HdfcPlaceOrderPayload = {
      client_id: clientId,
      device: "WEB",
      exchange,
      instrument_token: instrumentToken,
      order_side: side,
      order_type: mapOrderType(orderType),
      product,
      quantity,
      price,
      trigger_price: triggerPrice,
      disclosed_quantity: 0,
      validity,
      execution_type: "REGULAR",
      user_order_id: userOrderId,
    };

    const hdfcResponse = await hdfcPlaceOrder({
      apiKey,
      accessToken,
      payload,
    });

    const dataObj =
      hdfcResponse.data && typeof hdfcResponse.data === "object"
        ? (hdfcResponse.data as Record<string, unknown>)
        : hdfcResponse;

    const orderId = String(
      dataObj.oms_order_id ||
        dataObj.order_id ||
        dataObj.orderId ||
        userOrderId,
    );

    const now = new Date().toISOString();
    const order: MarketOrder = {
      id: orderId,
      uniqueOrderId: String(userOrderId),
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
      brokerId: "hdfcsky",
      brokerName: "HDFC Sky",
      notes: body.notes?.trim() || `Token: ${instrumentToken}`,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, hdfcResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "HDFC Sky order placement failed.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
