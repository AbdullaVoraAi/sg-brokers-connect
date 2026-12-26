import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  aliceCancelOrder,
  aliceGetOrderHistory,
  aliceModifyOrder,
} from "@/lib/aliceblue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found. Please login with Alice Blue.",
        },
        { status: 401 },
      );
    }

    const details = await aliceGetOrderHistory(userSession, orderId);
    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Alice Blue order history.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

async function handleModify(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found. Please login with Alice Blue.",
        },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      quantity?: number;
      orderType?: "LIMIT" | "MARKET" | "SL" | "SLM";
      price?: number;
      slTriggerPrice?: number;
      validity?: "DAY" | "IOC";
      disclosedQuantity?: number;
    };

    const result = await aliceModifyOrder(userSession, {
      brokerOrderId: orderId,
      quantity: Number(body.quantity ?? 1),
      orderType: body.orderType ?? "LIMIT",
      price: Number(body.price ?? 0),
      ...(body.slTriggerPrice !== undefined
        ? { slTriggerPrice: Number(body.slTriggerPrice) }
        : {}),
      validity: body.validity === "IOC" ? "IOC" : "DAY",
      ...(body.disclosedQuantity !== undefined
        ? { disclosedQuantity: Number(body.disclosedQuantity) }
        : {}),
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to modify Alice Blue order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export const PUT = handleModify;
export const PATCH = handleModify;

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found. Please login with Alice Blue.",
        },
        { status: 401 },
      );
    }

    const result = await aliceCancelOrder(userSession, orderId);
    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to cancel Alice Blue order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
