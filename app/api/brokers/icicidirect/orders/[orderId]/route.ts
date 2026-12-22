import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  iciciCancelOrder,
  iciciGetOrderDetail,
  iciciModifyOrder,
} from "@/lib/icicidirect";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const { searchParams } = new URL(request.url);
    const exchangeCode = searchParams.get("exchange") || "NSE";

    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        { error: "ICICI Direct session not found. Please reconnect." },
        { status: 401 },
      );
    }

    const details = await iciciGetOrderDetail({
      apiKey,
      apiSecret,
      sessionToken,
      orderId,
      exchangeCode,
    });
    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch ICICI Direct order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        { error: "ICICI Direct session not found. Please reconnect." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      exchange?: "NSE" | "BSE" | "NFO" | "BFO" | "MCX";
      orderType?: "limit" | "market" | "stoploss";
      quantity?: number | string;
      price?: number | string;
      stoploss?: number | string;
      validity?: "day" | "ioc" | "vtc";
    };

    const result = await iciciModifyOrder({
      apiKey,
      apiSecret,
      sessionToken,
      payload: {
        order_id: orderId,
        exchange_code: body.exchange || "NSE",
        ...(body.orderType ? { order_type: body.orderType } : {}),
        ...(body.quantity !== undefined
          ? { quantity: String(body.quantity) }
          : {}),
        ...(body.price !== undefined ? { price: String(body.price) } : {}),
        ...(body.stoploss !== undefined
          ? { stoploss: String(body.stoploss) }
          : {}),
        ...(body.validity ? { validity: body.validity } : {}),
      },
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to modify ICICI Direct order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const { searchParams } = new URL(request.url);
    const exchangeCode = searchParams.get("exchange") || "NSE";

    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        { error: "ICICI Direct session not found. Please reconnect." },
        { status: 401 },
      );
    }

    const result = await iciciCancelOrder({
      apiKey,
      apiSecret,
      sessionToken,
      orderId,
      exchangeCode,
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to cancel ICICI Direct order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
