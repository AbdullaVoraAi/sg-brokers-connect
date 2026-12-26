import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type FivePaisaPlaceOrderBody,
  fivePaisaPlaceOrder,
} from "@/lib/fivepaisa";
import type { CreateOrderInput, MarketOrder, OrderType } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        {
          error:
            "5paisa session not found in database. Please reconnect 5paisa first.",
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
    const symbol = body.symbol.trim().toUpperCase();
    const scripCode =
      body.symboltoken?.trim() || (/^\d+$/.test(symbol) ? symbol : "");
    const remoteOrderId = `SG5P-${Date.now()}`;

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

    const payload: FivePaisaPlaceOrderBody = {
      OrderType: side === "SELL" ? "S" : "B",
      Exchange: exchange === "BSE" ? "B" : "N",
      ExchangeType: "C",
      ScripCode: scripCode,
      ScripData: scripCode ? "" : symbol,
      Price: numericPrice,
      Qty: quantity,
      StopLossPrice: numericTrigger,
      DisQty: 0,
      IsIntraday: product === "MIS",
      AHPlaced: "N",
      isMTF: false,
      RemoteOrderID: remoteOrderId,
    };

    const fivePaisaResponse = await fivePaisaPlaceOrder(
      { userKey, accessToken, clientCode },
      payload,
    );

    const now = new Date().toISOString();
    const orderId =
      fivePaisaResponse.ExchOrderID && fivePaisaResponse.ExchOrderID !== "0"
        ? String(fivePaisaResponse.ExchOrderID)
        : String(fivePaisaResponse.BrokerOrderID || remoteOrderId);

    const order: MarketOrder = {
      id: orderId,
      uniqueOrderId: remoteOrderId,
      symbol,
      companyName: symbol,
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
      brokerId: "5paisa",
      brokerName: "5paisa",
      notes: fivePaisaResponse.Message || body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ order, fivePaisaResponse }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "5paisa order placement failed.";
    const status = /token|auth|session|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
