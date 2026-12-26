import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { motilalCancelOrder, motilalModifyOrder } from "@/lib/motilal";

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = saved?.clientId?.trim();
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const authToken = saved?.accessToken?.trim();

    if (!userid || !apiKey || !authToken) {
      return NextResponse.json(
        { error: "Motilal Oswal session not found. Please reconnect." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      newordertype?: "LIMIT" | "MARKET" | "STOPLOSS";
      neworderduration?: "DAY" | "IOC" | "GTD" | "GTC";
      newprice?: number;
      newtriggerprice?: number;
      quantityinlot?: number;
    };

    const result = await motilalModifyOrder(
      { apiKey, apiSecret, userid, authToken },
      {
        clientcode: "",
        uniqueorderid: orderId,
        newordertype: body.newordertype ?? "LIMIT",
        neworderduration: body.neworderduration ?? "DAY",
        newprice: Number(body.newprice ?? 0),
        ...(body.newtriggerprice !== undefined
          ? { newtriggerprice: Number(body.newtriggerprice) }
          : {}),
        ...(body.quantityinlot !== undefined
          ? { quantityinlot: Number(body.quantityinlot) }
          : {}),
      },
    );

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to modify Motilal Oswal order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await context.params;
    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = saved?.clientId?.trim();
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const authToken = saved?.accessToken?.trim();

    if (!userid || !apiKey || !authToken) {
      return NextResponse.json(
        { error: "Motilal Oswal session not found. Please reconnect." },
        { status: 401 },
      );
    }

    const result = await motilalCancelOrder(
      { apiKey, apiSecret, userid, authToken },
      orderId,
    );
    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to cancel Motilal Oswal order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
