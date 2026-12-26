import { NextResponse } from "next/server";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import {
  hdfcAuthorise,
  hdfcFetchTokenId,
  hdfcGenerateAccessToken,
  hdfcResendOtp,
  hdfcValidateOtp,
  hdfcValidateTwofa,
  hdfcValidateUsername,
} from "@/lib/hdfcsky";

type HdfcAction = "send_otp" | "resend_otp" | "verify_otp" | "verify_pin";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: HdfcAction;
      username?: string;
      apiKey?: string;
      apiSecret?: string;
      tokenId?: string;
      otp?: string;
      answer?: string;
    };

    const action = body.action;
    if (!action) {
      return NextResponse.json(
        { error: "action is required." },
        { status: 400 },
      );
    }

    const saved = await getBrokerCredentialsFromDb("hdfcsky");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim() || "";
    const apiSecret = body.apiSecret?.trim() || saved?.apiSecret?.trim() || "";
    const username = body.username?.trim() || saved?.clientId?.trim() || "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "HDFC Sky API Key is required." },
        { status: 400 },
      );
    }

    if (action === "send_otp") {
      if (!apiSecret) {
        return NextResponse.json(
          { error: "HDFC Sky API Secret is required." },
          { status: 400 },
        );
      }
      if (!username) {
        return NextResponse.json(
          { error: "HDFC Sky Username is required." },
          { status: 400 },
        );
      }

      // Save credentials in MySQL (keeps apiSecret server-side)
      await upsertBrokerCredentialsInDb(
        "hdfcsky",
        {
          clientId: username,
          apiKey,
          apiSecret,
        },
        { setActive: false },
      );

      // Step 1: Fetch tokenId
      const tokenId = await hdfcFetchTokenId(apiKey);

      // Step 2: Validate username (triggers OTP)
      const res = await hdfcValidateUsername({ apiKey, tokenId, username });

      return NextResponse.json({
        tokenId,
        message: res.message || "OTP sent to your registered mobile/email.",
        name: res.name,
        loginId: res.loginId,
      });
    }

    const tokenId = body.tokenId?.trim() || "";
    if (!tokenId) {
      return NextResponse.json(
        { error: "Session tokenId is missing. Please restart OTP login." },
        { status: 400 },
      );
    }

    if (action === "resend_otp") {
      // Step 3: Resend OTP
      const res = await hdfcResendOtp({ apiKey, tokenId });
      return NextResponse.json({
        ok: true,
        message:
          typeof res.message === "string"
            ? res.message
            : "OTP resent to your registered mobile/email.",
      });
    }

    if (action === "verify_otp") {
      const otp = body.otp?.trim() || "";
      if (!otp) {
        return NextResponse.json(
          { error: "Enter the OTP sent to your mobile/email." },
          { status: 400 },
        );
      }

      // Step 4: Validate OTP
      const res = await hdfcValidateOtp({ apiKey, tokenId, otp });
      const question =
        res.twofa?.questions?.[0]?.question || "Please enter your PIN";

      return NextResponse.json({
        ok: true,
        question,
        name: res.name,
        loginId: res.loginId,
      });
    }

    if (action === "verify_pin") {
      if (!apiSecret) {
        return NextResponse.json(
          { error: "HDFC Sky API Secret is missing in database." },
          { status: 400 },
        );
      }
      const answer = body.answer?.trim() || "";
      if (!answer) {
        return NextResponse.json(
          { error: "Enter your HDFC Sky security PIN." },
          { status: 400 },
        );
      }

      // Step 5: Validate 2FA / PIN -> requestToken
      const twofaRes = await hdfcValidateTwofa({ apiKey, tokenId, answer });
      const initialReqToken = twofaRes.requestToken!;

      // Step 6: Authorise consent -> confirmed requestToken
      const authRes = await hdfcAuthorise({
        apiKey,
        tokenId,
        requestToken: initialReqToken,
        consent: true,
      });
      const finalReqToken = authRes.requestToken || initialReqToken;

      // Step 7: Exchange requestToken + apiSecret -> accessToken
      const accessToken = await hdfcGenerateAccessToken({
        apiKey,
        apiSecret,
        requestToken: finalReqToken,
      });

      const storeResult = await upsertBrokerCredentialsInDb(
        "hdfcsky",
        {
          clientId: username,
          apiKey,
          apiSecret,
          accessToken,
          connectedAt: new Date().toISOString(),
        },
        { setActive: true },
      );

      return NextResponse.json({
        ok: true,
        connectedBrokers: storeResult.connectedBrokers,
        savedBrokers: storeResult.savedBrokers,
        activeBrokerId: storeResult.activeBrokerId,
      });
    }

    return NextResponse.json(
      { error: `Unsupported action: ${action}` },
      { status: 400 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "HDFC Sky login failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
