import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type DhanOrderType,
  type DhanPlaceOrderPayload,
  type DhanProductType,
  dhanPlaceOrder,
} from "@/lib/dhan";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderStatus,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapOrderType(orderType: OrderType): DhanOrderType {
  switch (orderType) {
    case "LIMIT":
      return "LIMIT";
    case "SL":
      return "STOP_LOSS";
    case "SL-M":
      return "STOP_LOSS_MARKET";
    case "MARKET":
    default:
      return "MARKET";
  }
}

function mapProductType(product: ProductType): DhanProductType {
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

function mapDhanStatus(rawStatus?: string): OrderStatus {
  const status = (rawStatus ?? "").toUpperCase();
  if (status === "TRADED" || status === "EXECUTED" || status === "COMPLETE") {
    return "EXECUTED";
  }
  if (status === "CANCELLED" || status === "EXPIRED") return "CANCELLED";
  if (status === "REJECTED") return "REJECTED";
  if (status === "PART_TRADED") return "PARTIAL";
  return "OPEN";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderInput> & {
      accessToken?: string;
      dhanClientId?: string;
    };

    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken =
      body.accessToken?.trim() || saved?.accessToken?.trim() || "";
    const dhanClientId =
      body.dhanClientId?.trim() || saved?.clientId?.trim() || "";

    if (!accessToken || !dhanClientId) {
      return NextResponse.json(
        {
          error:
            "Dhan session or Client ID missing in database. Please reconnect Dhan first.",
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

    const symbol = body.symbol.trim().toUpperCase();
    const securityId =
      body.symboltoken?.trim() || (/^\d+$/.test(symbol) ? symbol : "");

    if (!securityId) {
      return NextResponse.json(
        {
          error:
            "Dhan requires a numeric Security ID in the Symbol Token field (e.g. 14366 for IDEA).",
        },
        { status: 400 },
      );
    }

    const exchange = body.exchange === "BSE" ? "BSE" : "NSE";
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const orderType: OrderType = body.orderType ?? "MARKET";
    const product: ProductType = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const correlationId = `SG-${Date.now()}`;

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

    const payload: DhanPlaceOrderPayload = {
      dhanClientId,
      correlationId,
      transactionType: side,
      exchangeSegment: exchange === "BSE" ? "BSE_EQ" : "NSE_EQ",
      productType: mapProductType(product),
      orderType: mapOrderType(orderType),
      validity,
      securityId,
      quantity,
      disclosedQuantity: 0,
      price,
      triggerPrice,
      afterMarketOrder: false,
    };

    const dhanResponse = await dhanPlaceOrder(accessToken, payload);
    const now = new Date().toISOString();
    const status = mapDhanStatus(dhanResponse.orderStatus);

    const order: MarketOrder = {
      id: dhanResponse.orderId || correlationId,
      uniqueOrderId: correlationId,
      statusText: dhanResponse.orderStatus,
      symbol,
      companyName: symbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: status === "EXECUTED" ? quantity : 0,
      price,
      triggerPrice: triggerPrice > 0 ? triggerPrice : undefined,
      ltp: price,
      validity: body.validity ?? "DAY",
      status,
      brokerId: "dhan",
      brokerName: "Dhan",
      notes: body.notes?.trim() || `Dhan Security ID: ${securityId}`,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({
      order,
      dhanResponse,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Dhan order placement failed.";
    const status = /401|unauthori|expired|invalid token/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
