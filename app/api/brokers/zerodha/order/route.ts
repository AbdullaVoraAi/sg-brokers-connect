import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import type { CreateOrderInput, MarketOrder } from "@/lib/types";
import { kitePlaceOrder } from "@/lib/zerodha";

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Zerodha session not found in database. Please login with Kite first.",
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
    const orderType = body.orderType ?? "MARKET";
    const product = body.product ?? "CNC";
    const validity = body.validity === "IOC" ? "IOC" : "DAY";
    const tradingsymbol = body.symbol
      .trim()
      .toUpperCase()
      .replace(/-EQ$/i, "");

    const kiteResponse = await kitePlaceOrder({
      apiKey,
      accessToken,
      variety: "regular",
      payload: {
        exchange,
        tradingsymbol,
        transaction_type: side,
        order_type: orderType,
        quantity,
        product,
        validity,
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
        ...(body.notes?.trim()
          ? { tag: body.notes.trim().slice(0, 20) }
          : {}),
      },
    });

    const now = new Date().toISOString();
    const numericPrice =
      body.price && Number(body.price) > 0 ? Number(body.price) : 0;

    const order: MarketOrder = {
      id: kiteResponse.order_id,
      symbol: tradingsymbol,
      companyName: tradingsymbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: 0,
      price: numericPrice,
      triggerPrice:
        body.triggerPrice && Number(body.triggerPrice) > 0
          ? Number(body.triggerPrice)
          : undefined,
      ltp: numericPrice,
      validity: body.validity ?? "DAY",
      status: "OPEN",
      brokerId: "zerodha",
      brokerName: "Zerodha",
      notes: body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, kiteResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Zerodha order placement failed.";
    const status = /token|unauthori|expired|403|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
