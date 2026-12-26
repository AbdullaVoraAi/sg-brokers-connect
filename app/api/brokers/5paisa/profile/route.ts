import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { fivePaisaGetMargin } from "@/lib/fivepaisa";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();
    const clientCode = saved?.clientId?.trim();

    if (!userKey || !accessToken || !clientCode) {
      return NextResponse.json(
        {
          error:
            "5paisa session not found in database. Please reconnect 5paisa.",
        },
        { status: 401 },
      );
    }

    const margin = await fivePaisaGetMargin({
      userKey,
      accessToken,
      clientCode,
    });

    return NextResponse.json({
      clientCode,
      margin,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch 5paisa margin.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
