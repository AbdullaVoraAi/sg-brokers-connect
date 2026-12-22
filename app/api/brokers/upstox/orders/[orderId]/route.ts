import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import type { OrderType } from "@/lib/types";
import {
  upstoxCancelOrder,
  upstoxGetOrderDetails,
  upstoxModifyOrder,
} from "@/lib/upstox";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        { error: "Upstox session not found. Please reconnect Upstox." },
        { status: 401 },
      );
    }

    const details = await upstoxGetOrderDetails(accessToken, orderId);
    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Upstox order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        { error: "Upstox session not found. Please reconnect Upstox." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      quantity?: number;
      price?: number;
      triggerPrice?: number;
      disclosedQuantity?: number;
      orderType?: OrderType;
      validity?: "DAY" | "IOC";
    };

    const result = await upstoxModifyOrder(accessToken, {
      order_id: orderId,
      ...(body.quantity ? { quantity: Number(body.quantity) } : {}),
      ...(body.price !== undefined ? { price: Number(body.price) } : {}),
      ...(body.triggerPrice !== undefined
        ? { trigger_price: Number(body.triggerPrice) }
        : {}),
      ...(body.disclosedQuantity !== undefined
        ? { disclosed_quantity: Number(body.disclosedQuantity) }
        : {}),
      ...(body.orderType ? { order_type: body.orderType } : {}),
      ...(body.validity ? { validity: body.validity } : {}),
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify Upstox order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        { error: "Upstox session not found. Please reconnect Upstox." },
        { status: 401 },
      );
    }

    const result = await upstoxCancelOrder(accessToken, orderId);
    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel Upstox order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
