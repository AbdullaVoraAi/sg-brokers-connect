import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { aliceGetLimits, aliceGetProfile } from "@/lib/aliceblue";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("aliceblue");
    const userSession = saved?.accessToken?.trim();

    if (!userSession) {
      return NextResponse.json(
        {
          error:
            "Alice Blue session not found in database. Please reconnect Alice Blue.",
        },
        { status: 401 },
      );
    }

    const [profile, limits] = await Promise.all([
      aliceGetProfile(userSession),
      aliceGetLimits(userSession).catch(() => null),
    ]);

    return NextResponse.json({ profile, limits });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Alice Blue profile.";
    const status = /token|session|unauthori|expired|401/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
