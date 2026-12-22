import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { upstoxGetFunds, upstoxGetProfile } from "@/lib/upstox";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("upstox");
    const accessToken = saved?.accessToken?.trim();

    if (!accessToken) {
      return NextResponse.json(
        {
          error:
            "Upstox session not found in database. Please reconnect Upstox.",
        },
        { status: 401 },
      );
    }

    const [profile, funds] = await Promise.all([
      upstoxGetProfile(accessToken),
      upstoxGetFunds(accessToken).catch(() => null),
    ]);

    return NextResponse.json({ profile, funds });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Upstox profile.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
