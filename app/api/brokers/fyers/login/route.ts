import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  buildFyersAuthUrl,
  fyersGetFunds,
  fyersGetProfile,
  fyersValidateAuthCode,
} from "@/lib/fyers";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      apiSecret?: string;
      redirectUri?: string;
      totpSecret?: string;
      authCode?: string;
    };

    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const appSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const origin = new URL(request.url).origin;
    const redirectUri =
      body.redirectUri?.trim() ||
      saved?.redirectUri?.trim() ||
      `${origin}/api/brokers/fyers/callback`;
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || undefined;
    const authCode = body.authCode?.trim() || "";

    if (!appId || !appSecret) {
      return NextResponse.json(
        { error: "Fyers App ID (Client ID) and App Secret are required." },
        { status: 400 },
      );
    }

    // Manual auth_code exchange mode
    if (authCode) {
      const accessToken = await fyersValidateAuthCode({
        appId,
        appSecret,
        authCode,
      });

      const [profileRes, fundsRes] = await Promise.allSettled([
        fyersGetProfile({ appId, accessToken }),
        fyersGetFunds({ appId, accessToken }),
      ]);

      const profile =
        profileRes.status === "fulfilled" ? profileRes.value : null;
      const funds = fundsRes.status === "fulfilled" ? fundsRes.value : null;

      const storeResult = await upsertBrokerCredentialsInDb(
        "fyers",
        {
          clientId: profile?.fy_id || appId,
          apiKey: appId,
          apiSecret: appSecret,
          redirectUri,
          totpSecret,
          accessToken,
          connectedAt: new Date().toISOString(),
        },
        { setActive: true },
      );

      return NextResponse.json({
        profile,
        funds,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      });
    }

    // OAuth redirect mode: save credentials & return Fyers login URL
    const storeResult = await upsertBrokerCredentialsInDb(
      "fyers",
      {
        apiKey: appId,
        apiSecret: appSecret,
        redirectUri,
        totpSecret,
      },
      { setActive: false },
    );

    return NextResponse.json({
      loginUrl: buildFyersAuthUrl({ appId, redirectUri }),
      redirectUri,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Fyers login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
