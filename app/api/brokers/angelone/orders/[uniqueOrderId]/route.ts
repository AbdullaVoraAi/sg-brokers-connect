import { NextResponse } from "next/server";
import {
  type AngelTokens,
  angelGenerateTokens,
  angelGetOrderDetails,
} from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ uniqueOrderId: string }> },
) {
  try {
    const { uniqueOrderId } = await params;
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      jwtToken?: string;
      refreshToken?: string;
    };

    const saved = await getBrokerCredentialsFromDb("angelone");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim();
    const initialJwt = body.jwtToken?.trim() || saved?.jwtToken?.trim();
    const refreshToken =
      body.refreshToken?.trim() || saved?.refreshToken?.trim();

    if (!apiKey || !initialJwt) {
      return NextResponse.json(
        {
          error:
            "Angel One session or API key missing in database. Please re-login.",
        },
        { status: 401 },
      );
    }

    let jwtToken = initialJwt;
    let refreshedTokens: AngelTokens | undefined;
    let details;

    try {
      details = await angelGetOrderDetails({
        apiKey,
        jwtToken,
        uniqueOrderId,
      });
    } catch (firstErr) {
      if (!refreshToken) {
        throw firstErr;
      }

      refreshedTokens = await angelGenerateTokens({
        apiKey,
        jwtToken,
        refreshToken,
      });
      jwtToken = refreshedTokens.jwtToken;
      await upsertBrokerCredentialsInDb("angelone", {
        jwtToken: refreshedTokens.jwtToken,
        refreshToken: refreshedTokens.refreshToken,
        feedToken: refreshedTokens.feedToken,
      });
      details = await angelGetOrderDetails({
        apiKey,
        jwtToken,
        uniqueOrderId,
      });
    }

    return NextResponse.json({
      details,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to fetch Angel One order details.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
