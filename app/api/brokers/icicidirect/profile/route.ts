import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { iciciGetFunds } from "@/lib/icicidirect";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const sessionToken = saved?.accessToken?.trim();

    if (!apiKey || !apiSecret || !sessionToken) {
      return NextResponse.json(
        {
          error:
            "ICICI Direct session not found in database. Please reconnect.",
        },
        { status: 401 },
      );
    }

    const funds = await iciciGetFunds({
      apiKey,
      apiSecret,
      sessionToken,
    });

    return NextResponse.json({
      profile: {
        idirect_userid: saved?.clientId || "",
      },
      funds,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch ICICI Direct funds.";
    const status = /session|token|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
