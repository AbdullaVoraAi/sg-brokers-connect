import { NextResponse } from "next/server";
import { getBrokerCredentialsFromDb } from "@/lib/broker-db";
import { growwFetchMargins, growwFetchUserDetail } from "@/lib/groww";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("groww");
    const accessToken = saved?.accessToken?.trim() || "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Groww access token is missing. Please reconnect Groww." },
        { status: 401 },
      );
    }

    const [userDetail, margins] = await Promise.all([
      growwFetchUserDetail(accessToken),
      growwFetchMargins(accessToken),
    ]);

    return NextResponse.json({
      userDetail,
      margins,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Groww details.";
    const status = /401|unauthori|expired|invalid token/i.test(message)
      ? 401
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
