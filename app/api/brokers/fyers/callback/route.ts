import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { fyersGetProfile, fyersValidateAuthCode } from "@/lib/fyers";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const authCode =
    url.searchParams.get("auth_code")?.trim() ||
    url.searchParams.get("code")?.trim() ||
    "";
  const status = url.searchParams.get("s")?.trim();
  const origin = url.origin;

  if (status && status !== "ok") {
    return NextResponse.redirect(
      `${origin}/?fyers_error=${encodeURIComponent(url.searchParams.get("message") || "Fyers login was cancelled or failed.")}`,
    );
  }

  if (!authCode) {
    return NextResponse.redirect(
      `${origin}/?fyers_error=${encodeURIComponent("Missing auth_code from Fyers redirect.")}`,
    );
  }

  try {
    const saved = await getBrokerCredentialsFromDb("fyers");
    const appId = saved?.apiKey?.trim();
    const appSecret = saved?.apiSecret?.trim();

    if (!appId || !appSecret) {
      return NextResponse.redirect(
        `${origin}/?fyers_error=${encodeURIComponent("Fyers App ID or Secret not found in database.")}`,
      );
    }

    const accessToken = await fyersValidateAuthCode({
      appId,
      appSecret,
      authCode,
    });

    const profile = await fyersGetProfile({ appId, accessToken }).catch(
      () => null,
    );

    await upsertBrokerCredentialsInDb(
      "fyers",
      {
        clientId: profile?.fy_id || appId,
        apiKey: appId,
        apiSecret: appSecret,
        accessToken,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.redirect(`${origin}/?fyers=connected`);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Fyers auth_code exchange failed.";
    return NextResponse.redirect(
      `${origin}/?fyers_error=${encodeURIComponent(message)}`,
    );
  }
}
