import { NextResponse } from "next/server";
import { angelGenerateTokens } from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      jwtToken?: string;
      refreshToken?: string;
    };

    const saved = await getBrokerCredentialsFromDb("angelone");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim();
    const jwtToken = body.jwtToken?.trim() || saved?.jwtToken?.trim() || "";
    const refreshToken =
      body.refreshToken?.trim() || saved?.refreshToken?.trim();

    if (!apiKey || !refreshToken) {
      return NextResponse.json(
        { error: "Angel One API key or refreshToken is missing." },
        { status: 401 },
      );
    }

    const tokens = await angelGenerateTokens({
      apiKey,
      jwtToken,
      refreshToken,
    });

    await upsertBrokerCredentialsInDb("angelone", {
      jwtToken: tokens.jwtToken,
      refreshToken: tokens.refreshToken,
      feedToken: tokens.feedToken,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to refresh Angel One token.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
