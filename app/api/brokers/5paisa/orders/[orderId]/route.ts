import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  fivePaisaCancelOrder,
  fivePaisaGetOrderStatus,
  fivePaisaModifyOrder,
} from "@/lib/fivepaisa";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const { searchParams } = new URL(request.url);
    const exchParam = (searchParams.get("exch") || "N").toUpperCase();
    const exch: "N" | "B" | "M" =
      exchParam === "B" ? "B" : exchParam === "M" ? "M" : "N";

    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        { error: "5paisa session not found. Please reconnect 5paisa." },
        { status: 401 },
      );
    }

    const details = await fivePaisaGetOrderStatus(
      { userKey, accessToken, clientCode },
      { remoteOrderId: orderId, exch },
    );

    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch 5paisa order status.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        { error: "5paisa session not found. Please reconnect 5paisa." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      Price?: number;
      Qty?: number;
      StopLossPrice?: number;
      DisQty?: number;
    };

    const result = await fivePaisaModifyOrder(
      { userKey, accessToken, clientCode },
      {
        ExchangeOrderID: orderId,
        ...(body.Price !== undefined ? { Price: Number(body.Price) } : {}),
        ...(body.Qty !== undefined ? { Qty: Number(body.Qty) } : {}),
        ...(body.StopLossPrice !== undefined
          ? { StopLossPrice: Number(body.StopLossPrice) }
          : {}),
        ...(body.DisQty !== undefined ? { DisQty: Number(body.DisQty) } : {}),
      },
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify 5paisa order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        { error: "5paisa session not found. Please reconnect 5paisa." },
        { status: 401 },
      );
    }

    const result = await fivePaisaCancelOrder(
      { userKey, accessToken, clientCode },
      orderId,
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel 5paisa order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
