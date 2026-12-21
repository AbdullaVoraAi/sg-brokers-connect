import { NextResponse } from "next/server";
import {
  angelGenerateTokens,
  angelGetProfile,
  angelGetRmsFunds,
} from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";

export async function GET() {
  try {
    const saved = await getBrokerCredentialsFromDb("angelone");
    const apiKey = saved?.apiKey?.trim();
    const jwtToken = saved?.jwtToken?.trim();
    const refreshToken = saved?.refreshToken?.trim();

    if (!apiKey || !jwtToken) {
      return NextResponse.json(
        {
          error:
            "Angel One session or API key missing in database. Please re-login.",
        },
        { status: 401 },
      );
    }

    try {
      const [profile, funds] = await Promise.all([
        angelGetProfile({ apiKey, jwtToken }),
        angelGetRmsFunds({ apiKey, jwtToken }),
      ]);
      return NextResponse.json({ profile, funds });
    } catch (firstErr) {
      if (!refreshToken) {
        throw firstErr;
      }

      const refreshedTokens = await angelGenerateTokens({
        apiKey,
        jwtToken,
        refreshToken,
      });

      await upsertBrokerCredentialsInDb("angelone", {
        jwtToken: refreshedTokens.jwtToken,
        refreshToken: refreshedTokens.refreshToken,
        feedToken: refreshedTokens.feedToken,
      });

      const [profile, funds] = await Promise.all([
        angelGetProfile({
          apiKey,
          jwtToken: refreshedTokens.jwtToken,
        }),
        angelGetRmsFunds({
          apiKey,
          jwtToken: refreshedTokens.jwtToken,
        }),
      ]);

      return NextResponse.json({ profile, funds });
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Angel One profile.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
