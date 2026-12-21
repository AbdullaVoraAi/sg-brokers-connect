import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  buildKiteLoginUrl,
  kiteGenerateSession,
  kiteGetMargins,
  kiteGetProfile,
} from "@/lib/zerodha";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      apiSecret?: string;
      requestToken?: string;
    };

    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const apiSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Zerodha API Key and API Secret are required." },
        { status: 400 },
      );
    }

    // Manual request_token exchange mode
    if (body.requestToken?.trim()) {
      const session = await kiteGenerateSession({
        apiKey,
        apiSecret,
        requestToken: body.requestToken.trim(),
      });

      const [profileRes, marginsRes] = await Promise.allSettled([
        kiteGetProfile({ apiKey, accessToken: session.access_token }),
        kiteGetMargins({ apiKey, accessToken: session.access_token }),
      ]);

      const storeResult = await upsertBrokerCredentialsInDb(
        "zerodha",
        {
          clientId: session.user_id,
          apiKey,
          apiSecret,
          accessToken: session.access_token,
          connectedAt: new Date().toISOString(),
        },
        { setActive: true },
      );

      return NextResponse.json({
        profile: profileRes.status === "fulfilled" ? profileRes.value : null,
        margins: marginsRes.status === "fulfilled" ? marginsRes.value : null,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      });
    }

    // Standard OAuth redirect mode: save credentials & return Kite login URL
    const storeResult = await upsertBrokerCredentialsInDb(
      "zerodha",
      {
        apiKey,
        apiSecret,
      },
      { setActive: false },
    );

    return NextResponse.json({
      loginUrl: buildKiteLoginUrl(apiKey),
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Zerodha login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
