import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { kiteGetMargins, kiteGetProfile } from "@/lib/zerodha";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!apiKey || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Zerodha session not found in database. Please login with Kite.",
        },
        { status: 401 },
      );
    }

    const [profile, margins] = await Promise.all([
      kiteGetProfile({ apiKey, accessToken }),
      kiteGetMargins({ apiKey, accessToken }).catch(() => null),
    ]);

    return NextResponse.json({ profile, margins });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Zerodha profile.";
    const status = /token|unauthori|expired|403|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
