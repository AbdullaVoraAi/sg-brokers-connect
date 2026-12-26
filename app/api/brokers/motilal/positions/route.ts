import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { motilalGetPositions } from "@/lib/motilal";

export async function GET() {
  try {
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

    const positions = await motilalGetPositions({
      apiKey,
      apiSecret,
      userid,
      authToken,
    });
    return NextResponse.json({ positions });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Motilal Oswal positions.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
