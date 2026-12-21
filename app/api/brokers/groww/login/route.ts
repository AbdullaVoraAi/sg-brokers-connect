import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  growwFetchMargins,
  growwFetchUserDetail,
  growwGenerateAccessToken,
} from "@/lib/groww";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      clientId?: string;
      totpToken?: string;
      totpSecret?: string;
      totp?: string;
    };

    const saved = await getBrokerCredentialsFromDb("groww");
    const clientId = body.clientId?.trim() || saved?.clientId?.trim() || "";
    const totpToken = body.totpToken?.trim() || saved?.apiKey?.trim() || "";
    const totpOrSecret =
      body.totpSecret?.trim() ||
      saved?.totpSecret?.trim() ||
      body.totp?.trim() ||
      "";

    if (!clientId) {
      return NextResponse.json(
        { error: "Groww Client ID is required." },
        { status: 400 },
      );
    }

    if (!totpToken) {
      return NextResponse.json(
        { error: "Groww TOTP Token is required." },
        { status: 400 },
      );
    }

    if (!totpOrSecret) {
      return NextResponse.json(
        { error: "Groww TOTP Secret Key is required." },
        { status: 400 },
      );
    }

    const session = await growwGenerateAccessToken({
      totpToken,
      totpOrSecret,
    });

    const [userRes, marginsRes] = await Promise.allSettled([
      growwFetchUserDetail(session.token),
      growwFetchMargins(session.token),
    ]);

    const userDetail = userRes.status === "fulfilled" ? userRes.value : null;
    const margins = marginsRes.status === "fulfilled" ? marginsRes.value : null;
    const effectiveClientId = userDetail?.ucc?.trim() || clientId;

    const storeResult = await upsertBrokerCredentialsInDb(
      "groww",
      {
        clientId: effectiveClientId,
        apiKey: totpToken,
        totpSecret: body.totpSecret?.trim() || saved?.totpSecret || undefined,
        accessToken: session.token,
        tokenRefId: session.tokenRefId,
        sessionName: session.sessionName,
        expiry: session.expiry,
        isActive: session.isActive,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.json({
      userDetail,
      margins,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Groww authentication failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
