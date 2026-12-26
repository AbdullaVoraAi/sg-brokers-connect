import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import {
  motilalGetMarginSummary,
  motilalGetProfile,
} from "@/lib/motilal";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = saved?.clientId?.trim();
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();
    const authToken = saved?.accessToken?.trim();

    if (!userid || !apiKey || !authToken) {
      return NextResponse.json(
        {
          error:
            "Motilal Oswal session not found in database. Please reconnect.",
        },
        { status: 401 },
      );
    }

    const [profile, margins] = await Promise.all([
      motilalGetProfile({ apiKey, apiSecret, userid, authToken }),
      motilalGetMarginSummary({ apiKey, apiSecret, userid, authToken }).catch(
        () => null,
      ),
    ]);

    return NextResponse.json({ profile, margins });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Motilal Oswal profile.";
    const status = /token|unauthori|expired|401/i.test(message) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
