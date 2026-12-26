import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  fyersCancelOrder,
  fyersGetOrderById,
  fyersModifyOrder,
} from "@/lib/fyers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        { error: "Fyers session not found. Please login with Fyers." },
        { status: 401 },
      );
    }

    const details = await fyersGetOrderById({ appId, accessToken }, orderId);
    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Fyers order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

async function handleModify(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        { error: "Fyers session not found. Please login with Fyers." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      type?: 1 | 2 | 3 | 4;
      limitPrice?: number;
      qty?: number;
      stopPrice?: number;
    };

    const result = await fyersModifyOrder(
      { appId, accessToken },
      {
        id: orderId,
        type: body.type ?? 1,
        ...(body.limitPrice !== undefined
          ? { limitPrice: Number(body.limitPrice) }
          : {}),
        ...(body.qty !== undefined ? { qty: Number(body.qty) } : {}),
        ...(body.stopPrice !== undefined
          ? { stopPrice: Number(body.stopPrice) }
          : {}),
      },
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify Fyers order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export const PATCH = handleModify;
export const PUT = handleModify;

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        { error: "Fyers session not found. Please login with Fyers." },
        { status: 401 },
      );
    }

    const result = await fyersCancelOrder({ appId, accessToken }, orderId);
    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel Fyers order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
