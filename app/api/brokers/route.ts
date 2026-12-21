import { NextResponse } from "next/server";
import {
  deleteBrokerFromDb,
  getBrokerCredentialsFromDb,
  listBrokersFromDb,
  setActiveBrokerInDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { BROKERS_CATALOG } from "@/lib/market-data";
import type { BrokerId } from "@/lib/types";
import { kiteDeleteSession } from "@/lib/zerodha";

export async function GET() {
  try {
    const result = await listBrokersFromDb();
    return NextResponse.json({
      catalog: BROKERS_CATALOG,
      connectedBrokers: result.connectedBrokers,
      savedBrokers: result.savedBrokers,
      activeBrokerId: result.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load brokers from MySQL.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "connect" | "activate" | "save_credentials";
      brokerId?: BrokerId;
      clientId?: string;
      apiKey?: string;
      apiSecret?: string;
      totpSecret?: string;
      setActive?: boolean;
    };

    if (!body.brokerId) {
      return NextResponse.json(
        { error: "brokerId is required." },
        { status: 400 },
      );
    }

    if (body.action === "activate") {
      const result = await setActiveBrokerInDb(body.brokerId);
      return NextResponse.json(result);
    }

    if (body.action === "save_credentials") {
      const result = await upsertBrokerCredentialsInDb(
        body.brokerId,
        {
          clientId: body.clientId?.trim().toUpperCase(),
          apiKey: body.apiKey?.trim(),
          apiSecret: body.apiSecret?.trim(),
          totpSecret: body.totpSecret?.trim(),
        },
        { setActive: false },
      );
      return NextResponse.json(result, { status: 200 });
    }

    const result = await upsertBrokerCredentialsInDb(
      body.brokerId,
      {
        clientId: body.clientId?.trim().toUpperCase() ?? "",
        apiKey: body.apiKey?.trim() || undefined,
        totpSecret: body.totpSecret?.trim() || undefined,
        connectedAt: new Date().toISOString(),
      },
      { setActive: body.setActive ?? true },
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to connect broker.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerId = searchParams.get("brokerId") as BrokerId | null;
    if (!brokerId) {
      return NextResponse.json(
        { error: "brokerId query parameter is required." },
        { status: 400 },
      );
    }

    if (brokerId === "zerodha") {
      const saved = await getBrokerCredentialsFromDb("zerodha");
      if (saved?.apiKey && saved?.accessToken) {
        await kiteDeleteSession({
          apiKey: saved.apiKey,
          accessToken: saved.accessToken,
        }).catch(() => {});
      }
    }

    const result = await deleteBrokerFromDb(brokerId);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to disconnect broker.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
