import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { kotakGetLimits } from "@/lib/kotakneo";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const tradingToken = saved?.accessToken?.trim();
    const tradingSid = saved?.sid?.trim();
    const baseUrl = saved?.baseUrl?.trim();

    if (!tradingToken || !tradingSid || !baseUrl) {
      return NextResponse.json(
        {
          error:
            "Kotak Neo session not found in database. Please reconnect Kotak Neo.",
        },
        { status: 401 },
      );
    }

    const limits = await kotakGetLimits({
      baseUrl,
      tradingToken,
      tradingSid,
    });

    return NextResponse.json({ limits });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Kotak Neo limits.";
    const status = /token|sid|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
