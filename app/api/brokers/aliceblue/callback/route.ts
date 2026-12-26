import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { aliceGetProfile, aliceGetUserSession } from "@/lib/aliceblue";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const authCode = url.searchParams.get("authCode")?.trim() || "";
  const userId = url.searchParams.get("userId")?.trim() || "";
  const origin = url.origin;

  if (!authCode || !userId) {
    return NextResponse.redirect(
      `${origin}/?aliceblue_error=${encodeURIComponent(
        "Missing authCode or userId from Alice Blue redirect.",
      )}`,
    );
  }

  try {
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const appCode = saved?.apiKey?.trim();
    const apiSecret = saved?.apiSecret?.trim();

    if (!appCode || !apiSecret) {
      return NextResponse.redirect(
        `${origin}/?aliceblue_error=${encodeURIComponent(
          "Alice Blue App Code or App Secret not found in database.",
        )}`,
      );
    }

    const session = await aliceGetUserSession({
      userId,
      authCode,
      apiSecret,
    });

    const profile = await aliceGetProfile(session.userSession).catch(
      () => null,
    );

    await upsertBrokerCredentialsInDb(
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

    return NextResponse.redirect(`${origin}/?aliceblue=connected`);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Alice Blue session exchange failed.";
    return NextResponse.redirect(
      `${origin}/?aliceblue_error=${encodeURIComponent(message)}`,
    );
  }
}
