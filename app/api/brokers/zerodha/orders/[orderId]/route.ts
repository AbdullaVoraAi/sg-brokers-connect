import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import type { OrderType } from "@/lib/types";
import { kiteCancelOrder, kiteModifyOrder } from "@/lib/zerodha";

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        { error: "Zerodha session not found. Please login with Kite." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      orderType?: OrderType;
      quantity?: number;
      price?: number;
      triggerPrice?: number;
      validity?: "DAY" | "IOC" | "TTL";
      variety?: string;
    };

    const result = await kiteModifyOrder({
      apiKey,
      accessToken,
      orderId,
      variety: body.variety || "regular",
      payload: {
        order_type: body.orderType,
        quantity: body.quantity ? Number(body.quantity) : undefined,
        price:
          body.price !== undefined && Number(body.price) > 0
            ? Number(body.price)
            : undefined,
        trigger_price:
          body.triggerPrice !== undefined && Number(body.triggerPrice) > 0
            ? Number(body.triggerPrice)
            : undefined,
        validity: body.validity,
      },
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify Zerodha order.";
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
    const variety = searchParams.get("variety") || "regular";

    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        { error: "Zerodha session not found. Please login with Kite." },
        { status: 401 },
      );
    }

    const result = await kiteCancelOrder({
      apiKey,
      accessToken,
      orderId,
      variety,
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel Zerodha order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
