import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  buildIciciLoginUrl,
  iciciGetCustomerDetails,
  iciciGetFunds,
} from "@/lib/icicidirect";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      apiSecret?: string;
      totpSecret?: string;
      apiSession?: string;
    };

    const saved = await getBrokerCredentialsFromDb("icicidirect");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const apiSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || undefined;
    const apiSession = body.apiSession?.trim() || "";

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "ICICI Direct App Key (API Key) and Secret Key are required." },
        { status: 400 },
      );
    }

    // If API_Session is provided, exchange it for Breeze session_token
    if (apiSession) {
      const details = await iciciGetCustomerDetails({
        apiKey,
        apiSession,
      });

      const sessionToken = details.session_token?.trim();
      if (!sessionToken) {
        return NextResponse.json(
          { error: "ICICI Direct did not return a valid session_token." },
          { status: 400 },
        );
      }

      const funds = await iciciGetFunds({
        apiKey,
        apiSecret,
        sessionToken,
      }).catch(() => null);

      const storeResult = await upsertBrokerCredentialsInDb(
        "icicidirect",
        {
          clientId: details.idirect_userid || "",
          apiKey,
          apiSecret,
          totpSecret,
          accessToken: sessionToken,
          connectedAt: new Date().toISOString(),
        },
        { setActive: true },
      );

      return NextResponse.json({
        profile: details,
        funds,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      });
    }

    // Otherwise save credentials & return Breeze login URL
    const storeResult = await upsertBrokerCredentialsInDb(
      "icicidirect",
      {
        apiKey,
        apiSecret,
        totpSecret,
      },
      { setActive: false },
    );

    return NextResponse.json({
      loginUrl: buildIciciLoginUrl(apiKey),
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "ICICI Direct login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
