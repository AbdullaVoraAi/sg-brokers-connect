import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { hdfcCancelOrder, hdfcModifyOrder } from "@/lib/hdfcsky";
import type { OrderType } from "@/lib/types";

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("hdfcsky");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        { error: "HDFC Sky session not found. Please login via OTP." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      quantity?: number;
      price?: number;
      triggerPrice?: number;
      orderType?: OrderType;
      validity?: "DAY" | "IOC";
      disclosedQuantity?: number;
    };

    const result = await hdfcModifyOrder({
      apiKey,
      accessToken,
      orderId,
      payload: {
        ...(body.quantity ? { quantity: Number(body.quantity) } : {}),
        ...(body.price !== undefined ? { price: Number(body.price) } : {}),
        ...(body.triggerPrice !== undefined
          ? { trigger_price: Number(body.triggerPrice) }
          : {}),
        ...(body.orderType
          ? {
              order_type: body.orderType === "SL-M" ? "SLM" : body.orderType,
            }
          : {}),
        ...(body.validity ? { validity: body.validity } : {}),
        ...(body.disclosedQuantity !== undefined
          ? { disclosed_quantity: Number(body.disclosedQuantity) }
          : {}),
      },
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify HDFC Sky order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("hdfcsky");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        { error: "HDFC Sky session not found. Please login via OTP." },
        { status: 401 },
      );
    }

    const result = await hdfcCancelOrder({
      apiKey,
      accessToken,
      orderId,
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel HDFC Sky order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
