import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import { kotakFullLogin, kotakGetLimits } from "@/lib/kotakneo";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      mobileNumber?: string;
      ucc?: string;
      totpSecret?: string;
      mpin?: string;
    };

    const saved = await getBrokerCredentialsFromDb("kotakneo");
    const apiAccessToken = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const mobileNumber =
      body.mobileNumber?.trim() || saved?.mobileNumber?.trim() || "";
    const ucc = (body.ucc?.trim() || saved?.clientId?.trim() || "").toUpperCase();
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || "";
    const mpin = body.mpin?.trim() || "";

    if (!apiAccessToken) {
      return NextResponse.json(
        { error: "Kotak Neo API Access Token is required." },
        { status: 400 },
      );
    }
    if (!mobileNumber) {
      return NextResponse.json(
        { error: "Registered mobile number is required." },
        { status: 400 },
      );
    }
    if (!ucc) {
      return NextResponse.json(
        { error: "Kotak Neo UCC (Client Code) is required." },
        { status: 400 },
      );
    }
    if (!totpSecret) {
      return NextResponse.json(
        { error: "Kotak Neo TOTP Secret Key is required." },
        { status: 400 },
      );
    }
    if (!mpin) {
      return NextResponse.json(
        { error: "6-digit Kotak Neo MPIN is required." },
        { status: 400 },
      );
    }

    const session = await kotakFullLogin({
      apiAccessToken,
      mobileNumber,
      ucc,
      totpOrSecret: totpSecret,
      mpin,
    });

    const storeResult = await upsertBrokerCredentialsInDb(
      "kotakneo",
      {
        clientId: ucc,
        mobileNumber,
        apiKey: apiAccessToken,
        totpSecret,
        accessToken: session.token,
        sid: session.sid,
        baseUrl: session.baseUrl,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    const limits = await kotakGetLimits({
      baseUrl: session.baseUrl,
      tradingToken: session.token,
      tradingSid: session.sid,
    }).catch(() => null);

    return NextResponse.json({
      baseUrl: session.baseUrl,
      limits,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kotak Neo login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
