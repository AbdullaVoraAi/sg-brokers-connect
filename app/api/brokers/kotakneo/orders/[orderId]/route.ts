import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  kotakCancelOrder,
  kotakGetOrderById,
  kotakGetOrderHistory,
  kotakModifyOrder,
} from "@/lib/kotakneo";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const { searchParams } = new URL(request.url);
    const includeHistory = searchParams.get("history") === "true";

    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        { error: "Kotak Neo session not found. Please reconnect Kotak Neo." },
        { status: 401 },
      );
    }

    const auth = { baseUrl, tradingToken, tradingSid };
    const details = includeHistory
      ? await kotakGetOrderHistory(auth, orderId)
      : await kotakGetOrderById(auth, orderId);

    return NextResponse.json({ details });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Kotak Neo order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        { error: "Kotak Neo session not found. Please reconnect Kotak Neo." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      es?: string;
      pc?: string;
      pt?: string;
      qt?: number | string;
      pr?: number | string;
      tp?: number | string;
      rt?: string;
      dq?: number | string;
    };

    const result = await kotakModifyOrder(
      { baseUrl, tradingToken, tradingSid },
      {
        am: "NO",
        dq: String(body.dq ?? 0),
        es: body.es || "nse_cm",
        tk: orderId,
        mp: "0",
        pc: body.pc || "CNC",
        dd: "NA",
        pr: String(body.pr ?? 0),
        pt: body.pt || "L",
        qt: String(body.qt ?? 1),
        rt: body.rt || "DAY",
        ...(body.tp !== undefined ? { tp: String(body.tp) } : {}),
      },
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to modify Kotak Neo order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        { error: "Kotak Neo session not found. Please reconnect Kotak Neo." },
        { status: 401 },
      );
    }

    const result = await kotakCancelOrder(
      { baseUrl, tradingToken, tradingSid },
      orderId,
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel Kotak Neo order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
