import { NextResponse } from "next/server";
import {
  angelGetProfile,
  angelGetRmsFunds,
  angelLoginByPassword,
} from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      clientcode?: string;
      password?: string;
      totpSecret?: string;
      apiKey?: string;
    };

    const saved = await getBrokerCredentialsFromDb("angelone");

    const clientcode =
      body.clientcode?.trim() || saved?.clientId?.trim() || "";
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const totpSecret =
      body.totpSecret?.trim() || saved?.totpSecret?.trim() || "";

    if (!clientcode) {
      return NextResponse.json(
        { error: "Angel One Client Code is required." },
        { status: 400 },
      );
    }
    if (!body.password?.trim()) {
      return NextResponse.json(
        { error: "4-digit PIN / Password is required." },
        { status: 400 },
      );
    }
    if (!apiKey) {
      return NextResponse.json(
        { error: "SmartAPI Key (X-PrivateKey) is required." },
        { status: 400 },
      );
    }
    if (!totpSecret) {
      return NextResponse.json(
        { error: "TOTP Secret Key (or 6-digit TOTP) is required." },
        { status: 400 },
      );
    }

    const tokens = await angelLoginByPassword({
      clientcode,
      password: body.password,
      totpSecret,
      apiKey,
    });

    const [profileResult, funds] = await Promise.all([
      angelGetProfile({
        apiKey,
        jwtToken: tokens.jwtToken,
      })
        .then((data) => ({ data, error: null as string | null }))
        .catch((err: unknown) => ({
          data: null,
          error: err instanceof Error ? err.message : "Failed to fetch profile.",
        })),
      angelGetRmsFunds({
        apiKey,
        jwtToken: tokens.jwtToken,
      }),
    ]);

    const profile = profileResult.data;

    const storeResult = await upsertBrokerCredentialsInDb(
      "angelone",
      {
        clientId: profile?.clientcode || clientcode,
        apiKey,
        totpSecret,
        jwtToken: tokens.jwtToken,
        refreshToken: tokens.refreshToken,
        feedToken: tokens.feedToken,
        state: tokens.state,
        connectedAt: new Date().toISOString(),
      },
      { setActive: true },
    );

    return NextResponse.json(
      {
        profile,
        funds,
        profileError: profileResult.error,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      },
      { status: 200 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Angel One SmartAPI login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
