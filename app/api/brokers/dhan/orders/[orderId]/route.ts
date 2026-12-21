import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  type DhanOrderType,
  dhanCancelOrder,
  dhanGetOrderById,
  dhanModifyOrder,
} from "@/lib/dhan";
import type { OrderType } from "@/lib/types";

function mapOrderType(orderType?: OrderType): DhanOrderType {
  switch (orderType) {
    case "LIMIT":
      return "LIMIT";
    case "SL":
      return "STOP_LOSS";
    case "SL-M":
      return "STOP_LOSS_MARKET";
    case "MARKET":
    default:
      return "MARKET";
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
    };
    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken =
      body.accessToken?.trim() || saved?.accessToken?.trim() || "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Dhan access token is required." },
        { status: 401 },
      );
    }

    const details = await dhanGetOrderById(accessToken, orderId);
    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Dhan order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const body = (await request.json()) as {
      accessToken?: string;
      dhanClientId?: string;
      orderType?: OrderType;
      quantity?: number;
      price?: number;
      triggerPrice?: number;
      disclosedQuantity?: number;
      validity?: "DAY" | "IOC";
    };

    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken =
      body.accessToken?.trim() || saved?.accessToken?.trim() || "";
    const dhanClientId =
      body.dhanClientId?.trim() || saved?.clientId?.trim() || "";
    if (!accessToken || !dhanClientId) {
      return NextResponse.json(
        { error: "Dhan access token and Client ID are required." },
        { status: 401 },
      );
    }

    const quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 },
      );
    }

    const result = await dhanModifyOrder(accessToken, orderId, {
      dhanClientId,
      orderId,
      orderType: mapOrderType(body.orderType),
      quantity,
      price: body.price && Number(body.price) > 0 ? Number(body.price) : 0,
      triggerPrice:
        body.triggerPrice && Number(body.triggerPrice) > 0
          ? Number(body.triggerPrice)
          : 0,
      disclosedQuantity: Number(body.disclosedQuantity || 0),
      validity: body.validity === "IOC" ? "IOC" : "DAY",
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify Dhan order.";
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
    const headerToken = request.headers.get("access-token")?.trim();
    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken =
      headerToken ||
      searchParams.get("accessToken")?.trim() ||
      saved?.accessToken?.trim() ||
      "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Dhan access token is required." },
        { status: 401 },
      );
    }

    const result = await dhanCancelOrder(accessToken, orderId);
    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel Dhan order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
