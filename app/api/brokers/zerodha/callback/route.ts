import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { kiteGenerateSession } from "@/lib/zerodha";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestToken = url.searchParams.get("request_token")?.trim();
  const status = url.searchParams.get("status")?.trim();
  const origin = url.origin;

  if (status && status !== "success") {
    return NextResponse.redirect(
      `${origin}/?zerodha_error=${encodeURIComponent("Zerodha login was cancelled or failed.")}`,
    );
  }

  if (!requestToken) {
    return NextResponse.redirect(
      `${origin}/?zerodha_error=${encodeURIComponent("Missing request_token from Zerodha redirect.")}`,
    );
  }

  try {
    const saved = await getBrokerCredentialsFromDb("zerodha");
    const apiKey = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();

    if (!apiKey || !apiSecret) {
      return NextResponse.redirect(
        `${origin}/?zerodha_error=${encodeURIComponent("Zerodha API Key or API Secret not found in database.")}`,
      );
    }

    const session = await kiteGenerateSession({
      apiKey,
      apiSecret,
      requestToken,
    });

    await upsertBrokerCredentialsInDb(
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

    return NextResponse.redirect(`${origin}/?zerodha=connected`);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Zerodha session exchange failed.";
    return NextResponse.redirect(
      `${origin}/?zerodha_error=${encodeURIComponent(message)}`,
    );
  }
}
