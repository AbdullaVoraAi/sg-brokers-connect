import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  motilalDirectLogin,
  motilalGetMarginSummary,
  motilalGetProfile,
} from "@/lib/motilal";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      userid?: string;
      password?: string;
      twoFA?: string;
      apiKey?: string;
      apiSecret?: string;
      totpSecret?: string;
    };

    const saved = await getBrokerCredentialsFromDb("motilal");
    const userid = (body.userid?.trim() || saved?.clientId?.trim() || "").toUpperCase();
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const apiSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || "";
    const password = body.password || "";
    const twoFA = body.twoFA?.trim() || "";

    if (!userid) {
      return NextResponse.json(
        { error: "Motilal Oswal Login ID (Client Code) is required." },
        { status: 400 },
      );
    }
    if (!apiKey) {
      return NextResponse.json(
        { error: "Motilal Oswal API Key is required." },
        { status: 400 },
      );
    }
    if (!apiSecret) {
      return NextResponse.json(
        { error: "Motilal Oswal API Secret Key is required." },
        { status: 400 },
      );
    }
    if (!totpSecret) {
      return NextResponse.json(
        { error: "Motilal Oswal TOTP Secret Key is required." },
        { status: 400 },
      );
    }
    if (!password) {
      return NextResponse.json(
        { error: "Motilal Oswal trading password is required." },
        { status: 400 },
      );
    }
    if (!twoFA) {
      return NextResponse.json(
        { error: "PAN or DOB (dd/mm/yyyy) is required for 2FA." },
        { status: 400 },
      );
    }

    const authToken = await motilalDirectLogin({
      userid,
      password,
      twoFA,
      apiKey,
      apiSecret,
      totpOrSecret: totpSecret,
    });

    const [profileRes, marginRes] = await Promise.allSettled([
      motilalGetProfile({ apiKey, apiSecret, userid, authToken }),
      motilalGetMarginSummary({ apiKey, apiSecret, userid, authToken }),
    ]);

    const profile = profileRes.status === "fulfilled" ? profileRes.value : null;
    const margins = marginRes.status === "fulfilled" ? marginRes.value : null;

    const storeResult = await upsertBrokerCredentialsInDb(
      "motilal",
      {
        clientId: userid,
        apiKey,
        apiSecret,
        totpSecret,
        accessToken: authToken,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.json({
      profile,
      margins,
      connectedBrokers: storeResult.connectedBrokers,
      savedBrokers: storeResult.savedBrokers,
      activeBrokerId: storeResult.activeBrokerId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Motilal Oswal login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
