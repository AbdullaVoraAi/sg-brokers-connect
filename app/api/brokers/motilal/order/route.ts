import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type MotilalPlaceOrderPayload,
  motilalPlaceOrder,
} from "@/lib/motilal";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapOrderType(
  orderType: OrderType,
): MotilalPlaceOrderPayload["ordertype"] {
  if (orderType === "LIMIT") return "LIMIT";
  if (orderType === "SL" || orderType === "SL-M") return "STOPLOSS";
  return "MARKET";
}

function mapProductType(
  product: ProductType,
): MotilalPlaceOrderPayload["producttype"] {
  if (product === "MIS") return "Value Plus";
  if (product === "NRML") return "Normal";
  return "Delivery";
}

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = saved?.clientId?.trim();
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const authToken = saved?.accessToken?.trim();

    if (!userid || !apiKey || !authToken) {
      return NextResponse.json(
        {
          error:
            "Motilal Oswal session not found in database. Please reconnect first.",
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

    const rawToken =
      body.symboltoken?.trim() ||
      (/^\d+$/.test(body.symbol.trim()) ? body.symbol.trim() : "");
    const symboltoken = Number(rawToken);
    if (!rawToken || !Number.isInteger(symboltoken) || symboltoken <= 0) {
      return NextResponse.json(
        {
          error:
            "Motilal Oswal requires a numeric symboltoken in the Symbol Token field (e.g. 1660).",
        },
        { status: 400 },
      );
    }

    const exchange = body.exchange === "BSE" ? "BSE" : "NSE";
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const orderType: OrderType = body.orderType ?? "LIMIT";
    const product: ProductType = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const symbol = body.symbol.trim().toUpperCase();

    const price =
      body.price && Number(body.price) > 0 ? Number(body.price) : 0;
    const triggerPrice =
      body.triggerPrice && Number(body.triggerPrice) > 0
        ? Number(body.triggerPrice)
        : 0;

    const payload: MotilalPlaceOrderPayload = {
      clientcode: "",
      exchange,
      symboltoken,
      buyorsell: side,
      ordertype: mapOrderType(orderType),
      producttype: mapProductType(product),
      orderduration: validity,
      price,
      triggerprice: triggerPrice,
      quantityinlot: quantity,
      disclosedquantity: 0,
      amoorder: "N",
      algoid: "",
      tag: body.notes?.trim().slice(0, 10) || "",
    };

    const motilalResponse = await motilalPlaceOrder(
      { apiKey, apiSecret, userid, authToken },
      payload,
    );

    const uniqueOrderId = String(
      motilalResponse.uniqueorderid || `MO-${Date.now()}`,
    );
    const now = new Date().toISOString();

    const order: MarketOrder = {
      id: uniqueOrderId,
      uniqueOrderId,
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
      brokerId: "motilal",
      brokerName: "Motilal Oswal",
      notes:
        (typeof motilalResponse.message === "string" &&
          motilalResponse.message) ||
        `Token: ${symboltoken}`,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, motilalResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Motilal Oswal order placement failed.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
