import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  aliceGetLimits,
  aliceGetProfile,
  aliceGetUserSession,
  buildAliceLoginUrl,
} from "@/lib/aliceblue";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      apiSecret?: string;
      userId?: string;
      authCode?: string;
    };

    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const appCode = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const apiSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const userId = body.userId?.trim() || "";
    const authCode = body.authCode?.trim() || "";

    if (!appCode || !apiSecret) {
      return NextResponse.json(
        { error: "Alice Blue App Code (API Key) and App Secret are required." },
        { status: 400 },
      );
    }

    // Manual authCode exchange mode
    if (authCode && userId) {
      const session = await aliceGetUserSession({
        userId,
        authCode,
        apiSecret,
      });

      const [profileRes, limitsRes] = await Promise.allSettled([
        aliceGetProfile(session.userSession),
        aliceGetLimits(session.userSession),
      ]);

      const profile =
        profileRes.status === "fulfilled" ? profileRes.value : null;
      const limits = limitsRes.status === "fulfilled" ? limitsRes.value : null;

      const storeResult = await upsertBrokerCredentialsInDb(
        "aliceblue",
        {
          clientId: session.clientId || profile?.clientId || session.userId,
          userId: session.userId,
          apiKey: appCode,
          apiSecret,
          accessToken: session.userSession,
          connectedAt: new Date().toISOString(),
        },
        { setActive: true },
      );

      return NextResponse.json({
        profile,
        limits,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      });
    }

    // OAuth redirect mode: save credentials & return Alice Blue login URL
    const origin = new URL(request.url).origin;
    const redirectUri = `${origin}/api/brokers/aliceblue/callback`;

    const storeResult = await upsertBrokerCredentialsInDb(
      "aliceblue",
      {
        apiKey: appCode,
        apiSecret,
        redirectUri,
      },
      { setActive: false },
    );

    return NextResponse.json({
      loginUrl: buildAliceLoginUrl(appCode),
      redirectUri,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Alice Blue login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
