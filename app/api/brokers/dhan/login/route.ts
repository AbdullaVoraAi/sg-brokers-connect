import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  dhanFetchFundLimit,
  dhanFetchProfile,
  dhanGenerateAccessToken,
} from "@/lib/dhan";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      dhanClientId?: string;
      pin?: string;
      totpSecret?: string;
      totp?: string;
    };

    const saved = await getBrokerCredentialsFromDb("dhan");
    const dhanClientId =
      body.dhanClientId?.trim() || saved?.clientId?.trim() || "";
    const pin = body.pin?.trim();
    const totpOrSecret =
      body.totpSecret?.trim() ||
      saved?.totpSecret?.trim() ||
      body.totp?.trim() ||
      "";

    if (!dhanClientId) {
      return NextResponse.json(
        { error: "Dhan Client ID is required." },
        { status: 400 },
      );
    }

    if (!pin) {
      return NextResponse.json(
        { error: "Dhan PIN is required." },
        { status: 400 },
      );
    }

    if (!totpOrSecret) {
      return NextResponse.json(
        { error: "Dhan TOTP Secret Key is required." },
        { status: 400 },
      );
    }

    const session = await dhanGenerateAccessToken({
      dhanClientId,
      pin,
      totpOrSecret,
    });

    const [profileRes, fundRes] = await Promise.allSettled([
      dhanFetchProfile(session.accessToken),
      dhanFetchFundLimit(session.accessToken),
    ]);

    const profile = profileRes.status === "fulfilled" ? profileRes.value : null;
    const fundLimit = fundRes.status === "fulfilled" ? fundRes.value : null;

    const storeResult = await upsertBrokerCredentialsInDb(
      "dhan",
      {
        clientId: session.dhanClientId || dhanClientId,
        totpSecret: body.totpSecret?.trim() || saved?.totpSecret || undefined,
        accessToken: session.accessToken,
        expiry: session.expiryTime,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.json({
      session: {
        dhanClientId: session.dhanClientId,
        dhanClientName: session.dhanClientName,
        dhanClientUcc: session.dhanClientUcc,
        givenPowerOfAttorney: session.givenPowerOfAttorney,
        expiryTime: session.expiryTime,
      },
      profile,
      fundLimit,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Dhan authentication failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
