import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { dhanFetchFundLimit, dhanFetchProfile } from "@/lib/dhan";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("dhan");
    const accessToken = saved?.accessToken?.trim() || "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Dhan access token is missing. Please reconnect Dhan." },
        { status: 401 },
      );
    }

    const [profile, fundLimit] = await Promise.all([
      dhanFetchProfile(accessToken),
      dhanFetchFundLimit(accessToken),
    ]);

    return NextResponse.json({
      profile,
      fundLimit,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Dhan details.";
    const status = /401|unauthori|expired|invalid token/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
