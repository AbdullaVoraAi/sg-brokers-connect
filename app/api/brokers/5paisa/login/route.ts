import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { fivePaisaFullLogin, fivePaisaGetMargin } from "@/lib/fivepaisa";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      apiSecret?: string;
      userId?: string;
      clientId?: string;
      totpSecret?: string;
      pin?: string;
    };

    const saved = await getBrokerCredentialsFromDb("5paisa");
    const userKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const encryptionKey =
      body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const userId = body.userId?.trim() || saved?.userId?.trim() || "";
    const clientCode = body.clientId?.trim() || saved?.clientId?.trim() || "";
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || "";
    const pin = body.pin?.trim() || "";

    if (!userKey) {
      return NextResponse.json(
        { error: "5paisa User Key (API Key) is required." },
        { status: 400 },
      );
    }
    if (!encryptionKey) {
      return NextResponse.json(
        { error: "5paisa Encryption Key (API Secret) is required." },
        { status: 400 },
      );
    }
    if (!userId) {
      return NextResponse.json(
        { error: "5paisa User ID is required." },
        { status: 400 },
      );
    }
    if (!clientCode) {
      return NextResponse.json(
        { error: "5paisa Client Code is required." },
        { status: 400 },
      );
    }
    if (!totpSecret) {
      return NextResponse.json(
        { error: "5paisa TOTP Secret Key is required." },
        { status: 400 },
      );
    }
    if (!pin) {
      return NextResponse.json(
        { error: "5paisa PIN (MPIN) is required." },
        { status: 400 },
      );
    }

    const session = await fivePaisaFullLogin({
      userKey,
      encryptionKey,
      userId,
      clientCode,
      totpOrSecret: totpSecret,
      pin,
    });

    const effectiveClientCode = session.clientCode || clientCode;
    const margin = await fivePaisaGetMargin({
      userKey,
      accessToken: session.accessToken,
      clientCode: effectiveClientCode,
    }).catch(() => null);

    const storeResult = await upsertBrokerCredentialsInDb(
      "5paisa",
      {
        clientId: effectiveClientCode,
        apiKey: userKey,
        apiSecret: encryptionKey,
        userId,
        totpSecret,
        accessToken: session.accessToken,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.json({
      clientCode: effectiveClientCode,
      clientName: session.clientName,
      margin,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "5paisa login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
