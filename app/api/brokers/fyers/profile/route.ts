import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { fyersGetFunds, fyersGetProfile } from "@/lib/fyers";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const accessToken = saved?.accessToken?.trim();

    if (!appId || !accessToken) {
      return NextResponse.json(
        {
          error:
            "Fyers session not found in database. Please reconnect Fyers.",
        },
        { status: 401 },
      );
    }

    const [profile, funds] = await Promise.all([
      fyersGetProfile({ appId, accessToken }),
      fyersGetFunds({ appId, accessToken }).catch(() => null),
    ]);

    return NextResponse.json({ profile, funds });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Fyers profile.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
