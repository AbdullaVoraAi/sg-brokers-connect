import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  upstoxGetFunds,
  upstoxGetProfile,
  upstoxLoginWithTotp,
} from "@/lib/upstox";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      totpSecret?: string;
      pin?: string;
    };

    const saved = await getBrokerCredentialsFromDb("upstox");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || "";
    const pin = body.pin?.trim() || "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Upstox API Key is required." },
        { status: 400 },
      );
    }
    if (!totpSecret) {
      return NextResponse.json(
        { error: "Upstox TOTP Secret Key is required." },
        { status: 400 },
      );
    }
    if (!pin) {
      return NextResponse.json(
        { error: "Upstox 6-digit PIN is required." },
        { status: 400 },
      );
    }

    const session = await upstoxLoginWithTotp({
      apiKey,
      totpOrSecret: totpSecret,
      pin,
    });

    const [profileRes, fundsRes] = await Promise.allSettled([
      upstoxGetProfile(session.access_token),
      upstoxGetFunds(session.access_token),
    ]);

    const profile = profileRes.status === "fulfilled" ? profileRes.value : null;
    const funds = fundsRes.status === "fulfilled" ? fundsRes.value : null;
    const clientId = profile?.user_id || session.user_id || "";

    const storeResult = await upsertBrokerCredentialsInDb(
      "upstox",
      {
        clientId,
        apiKey,
        totpSecret,
        accessToken: session.access_token,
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
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upstox TOTP login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
