import { NextResponse } from "next/server";
import { createOrder, readStore } from "@/lib/store";
import type {
  CreateOrderInput,
  Exchange,
  OrderSide,
  OrderType,
  OrderValidity,
  ProductType,
} from "@/lib/types";

const EXCHANGES: Exchange[] = ["NSE", "BSE"];
const SIDES: OrderSide[] = ["BUY", "SELL"];
const PRODUCTS: ProductType[] = ["CNC", "MIS", "NRML"];
const ORDER_TYPES: OrderType[] = ["MARKET", "LIMIT", "SL", "SL-M"];
const VALIDITIES: OrderValidity[] = ["DAY", "IOC", "GTT"];

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    orders: store.orders,
    activeBrokerId: store.activeBrokerId,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderInput>;

    if (!body.symbol || !body.symbol.trim()) {
      return NextResponse.json(
        { error: "Stock symbol is required." },
        { status: 400 },
      );
    }

    if (!body.exchange || !EXCHANGES.includes(body.exchange)) {
      return NextResponse.json(
        { error: "Exchange must be NSE or BSE." },
        { status: 400 },
      );
    }

    if (!body.side || !SIDES.includes(body.side)) {
      return NextResponse.json(
        { error: "Order side must be BUY or SELL." },
        { status: 400 },
      );
    }

    if (!body.product || !PRODUCTS.includes(body.product)) {
      return NextResponse.json(
        { error: "Invalid product type." },
        { status: 400 },
      );
    }

    if (!body.orderType || !ORDER_TYPES.includes(body.orderType)) {
      return NextResponse.json(
        { error: "Invalid order type." },
        { status: 400 },
      );
    }

    if (!body.validity || !VALIDITIES.includes(body.validity)) {
      return NextResponse.json(
        { error: "Invalid validity option." },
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

    if (
      (body.orderType === "LIMIT" || body.orderType === "SL") &&
      (!body.price || Number(body.price) <= 0)
    ) {
      return NextResponse.json(
        { error: "Limit price must be greater than 0 for LIMIT/SL orders." },
        { status: 400 },
      );
    }

    if (
      (body.orderType === "SL" || body.orderType === "SL-M") &&
      (!body.triggerPrice || Number(body.triggerPrice) <= 0)
    ) {
      return NextResponse.json(
        { error: "Trigger price must be greater than 0 for SL/SL-M orders." },
        { status: 400 },
      );
    }

    const order = await createOrder({
      symbol: body.symbol,
      exchange: body.exchange,
      side: body.side,
      product: body.product,
      orderType: body.orderType,
      quantity,
      price: body.price ? Number(body.price) : undefined,
      triggerPrice: body.triggerPrice ? Number(body.triggerPrice) : undefined,
      validity: body.validity,
      brokerId: body.brokerId ?? undefined,
      stopLoss: body.stopLoss ? Number(body.stopLoss) : undefined,
      target: body.target ? Number(body.target) : undefined,
      notes: body.notes,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to place order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
