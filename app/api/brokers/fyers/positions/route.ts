import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { fyersGetPositions } from "@/lib/fyers";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        { error: "Fyers session not found. Please login with Fyers." },
        { status: 401 },
      );
    }

    const positions = await fyersGetPositions({ appId, accessToken });
    return NextResponse.json(positions);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Fyers positions.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
