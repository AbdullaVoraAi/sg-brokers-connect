const HDFC_SKY_BASE = "https://developer.hdfcsky.com/oapi/v1";
const HDFC_SKY_USER_AGENT = "SGOrderPlace/1.0";

function hdfcHeaders(hasJsonBody = false): Record<string, string> {
  return {
    "User-Agent": HDFC_SKY_USER_AGENT,
    Accept: "application/json",
    ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
  };
}

function extractHdfcError(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const msg = obj.message || obj.error || obj.errorMessage;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return fallback;
}

/** API 1: Fetch tokenId */
export async function hdfcFetchTokenId(apiKey: string): Promise<string> {
  const url = new URL(`${HDFC_SKY_BASE}/login`);
  url.searchParams.set("api_key", apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: hdfcHeaders(false),
    cache: "no-store",
  });

  const json = (await res.json()) as { tokenId?: string; message?: string };
  if (!res.ok || !json.tokenId) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky tokenId fetch failed (${res.status}).`),
    );
  }
  return json.tokenId;
}

export interface HdfcValidateUsernameResult {
  name?: string;
  recaptcha?: boolean;
  loginId?: string;
  message?: string;
  twoFAEnabled?: boolean;
}

/** API 2: Validate username (triggers OTP to mobile/email) */
export async function hdfcValidateUsername(params: {
  apiKey: string;
  tokenId: string;
  username: string;
}): Promise<HdfcValidateUsernameResult> {
  const url = new URL(`${HDFC_SKY_BASE}/login-channel/validate`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("token_id", params.tokenId.trim());

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: hdfcHeaders(true),
    body: JSON.stringify({ username: params.username.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as HdfcValidateUsernameResult;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(
        json,
        `HDFC Sky username validation failed (${res.status}).`,
      ),
    );
  }
  return json;
}

/** API 3: Resend OTP (optional) */
export async function hdfcResendOtp(params: {
  apiKey: string;
  tokenId: string;
}): Promise<Record<string, unknown>> {
  const url = new URL(`${HDFC_SKY_BASE}/twofa/resend`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("token_id", params.tokenId.trim());

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: hdfcHeaders(false),
    cache: "no-store",
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky resend OTP failed (${res.status}).`),
    );
  }
  return json;
}

export interface HdfcValidateOtpResult {
  name?: string;
  loginId?: string;
  twofa?: {
    questions?: Array<{ question?: string }>;
  };
  message?: string;
  twoFAEnabled?: boolean;
}

/** API 4: Validate OTP */
export async function hdfcValidateOtp(params: {
  apiKey: string;
  tokenId: string;
  otp: string;
}): Promise<HdfcValidateOtpResult> {
  const url = new URL(`${HDFC_SKY_BASE}/otp/validate`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("token_id", params.tokenId.trim());

  const res = await fetch(url.toString(), {
    method: "PUT",
    headers: hdfcHeaders(true),
    body: JSON.stringify({ otp: params.otp.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as HdfcValidateOtpResult;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(
        json,
        `HDFC Sky OTP validation failed (${res.status}).`,
      ),
    );
  }
  return json;
}

export interface HdfcValidateTwofaResult {
  requestToken?: string;
  callbackUrl?: string;
  authorised?: boolean;
}

/** API 5: Validate 2FA / PIN -> returns requestToken */
export async function hdfcValidateTwofa(params: {
  apiKey: string;
  tokenId: string;
  answer: string;
}): Promise<HdfcValidateTwofaResult> {
  const url = new URL(`${HDFC_SKY_BASE}/twofa/validate`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("token_id", params.tokenId.trim());

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: hdfcHeaders(true),
    body: JSON.stringify({ answer: params.answer.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as HdfcValidateTwofaResult;
  if (!res.ok || !json.requestToken) {
    throw new Error(
      extractHdfcError(
        json,
        `HDFC Sky 2FA/PIN validation failed (${res.status}).`,
      ),
    );
  }
  return json;
}

export interface HdfcAuthoriseResult {
  callbackUrl?: string;
  requestToken?: string;
}

/** API 6: Authorise consent */
export async function hdfcAuthorise(params: {
  apiKey: string;
  tokenId: string;
  requestToken: string;
  consent?: boolean;
}): Promise<HdfcAuthoriseResult> {
  const url = new URL(`${HDFC_SKY_BASE}/authorise`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("token_id", params.tokenId.trim());
  url.searchParams.set("consent", String(params.consent ?? true));
  url.searchParams.set("request_token", params.requestToken.trim());

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: hdfcHeaders(false),
    cache: "no-store",
  });

  const json = (await res.json()) as HdfcAuthoriseResult;
  if (!res.ok || !json.requestToken) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky authorise failed (${res.status}).`),
    );
  }
  return json;
}

/** API 7: Exchange requestToken + apiSecret -> accessToken */
export async function hdfcGenerateAccessToken(params: {
  apiKey: string;
  apiSecret: string;
  requestToken: string;
}): Promise<string> {
  const url = new URL(`${HDFC_SKY_BASE}/access-token`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("request_token", params.requestToken.trim());

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: hdfcHeaders(true),
    body: JSON.stringify({ apiSecret: params.apiSecret.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as { accessToken?: string };
  if (!res.ok || !json.accessToken) {
    throw new Error(
      extractHdfcError(
        json,
        `HDFC Sky access token generation failed (${res.status}).`,
      ),
    );
  }
  return json.accessToken;
}

function hdfcAuthHeaders(
  accessToken: string,
  hasJsonBody = false,
): Record<string, string> {
  return {
    ...hdfcHeaders(hasJsonBody),
    Authorization: accessToken.trim(),
  };
}

export interface HdfcPlaceOrderPayload {
  client_id: string;
  exchange: "NSE" | "BSE" | "NFO" | "CDS" | "MCX";
  instrument_token: string;
  order_side: "BUY" | "SELL";
  order_type: "MARKET" | "LIMIT" | "SL" | "SLM";
  product: "CNC" | "MIS" | "NRML" | "MTF";
  quantity: number;
  price: number;
  trigger_price?: number;
  disclosed_quantity?: number;
  validity: "DAY" | "IOC";
  device?: string;
  execution_type?: "REGULAR";
  user_order_id?: number;
}

export interface HdfcModifyOrderPayload {
  quantity?: number;
  price?: number;
  trigger_price?: number;
  order_type?: "MARKET" | "LIMIT" | "SL" | "SLM";
  validity?: "DAY" | "IOC";
  disclosed_quantity?: number;
}

export interface HdfcOrderBookItem {
  order_id?: string | number;
  oms_order_id?: string;
  exchange_order_id?: string;
  user_order_id?: string | number;
  exchange?: string;
  trading_symbol?: string;
  instrument_token?: string | number;
  order_side?: string;
  transaction_type?: string;
  order_type?: string;
  product?: string;
  quantity?: number;
  filled_quantity?: number;
  pending_quantity?: number;
  price?: number;
  average_price?: number;
  trigger_price?: number;
  validity?: string;
  order_status?: string;
  status?: string;
  rejection_reason?: string;
  order_entry_time?: string;
  exchange_time?: string;
}

export interface HdfcTradeBookItem {
  trade_id?: string;
  order_id?: string;
  oms_order_id?: string;
  exchange?: string;
  trading_symbol?: string;
  order_side?: string;
  quantity?: number;
  price?: number;
  trade_time?: string;
}

interface HdfcEnvelope<T> {
  status?: string;
  message?: string;
  data?: T;
}

export async function hdfcPlaceOrder(params: {
  apiKey: string;
  accessToken: string;
  payload: HdfcPlaceOrderPayload;
}): Promise<Record<string, unknown>> {
  const url = new URL(`${HDFC_SKY_BASE}/orders`);
  url.searchParams.set("api_key", params.apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: hdfcAuthHeaders(params.accessToken, true),
    body: JSON.stringify(params.payload),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky place order failed (${res.status}).`),
    );
  }
  return json;
}

export async function hdfcModifyOrder(params: {
  apiKey: string;
  accessToken: string;
  orderId: string;
  payload: HdfcModifyOrderPayload;
}): Promise<Record<string, unknown>> {
  const url = new URL(
    `${HDFC_SKY_BASE}/orders/${encodeURIComponent(params.orderId)}`,
  );
  url.searchParams.set("api_key", params.apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "PUT",
    headers: hdfcAuthHeaders(params.accessToken, true),
    body: JSON.stringify(params.payload),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky modify order failed (${res.status}).`),
    );
  }
  return json;
}

export async function hdfcCancelOrder(params: {
  apiKey: string;
  accessToken: string;
  orderId: string;
}): Promise<Record<string, unknown>> {
  const url = new URL(
    `${HDFC_SKY_BASE}/orders/${encodeURIComponent(params.orderId)}`,
  );
  url.searchParams.set("api_key", params.apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "DELETE",
    headers: hdfcAuthHeaders(params.accessToken, false),
    cache: "no-store",
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky cancel order failed (${res.status}).`),
    );
  }
  return json;
}

export async function hdfcGetOrders(params: {
  apiKey: string;
  accessToken: string;
}): Promise<HdfcOrderBookItem[]> {
  const url = new URL(`${HDFC_SKY_BASE}/orders`);
  url.searchParams.set("api_key", params.apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: hdfcAuthHeaders(params.accessToken, false),
    cache: "no-store",
  });

  const json = (await res.json()) as
    | HdfcEnvelope<HdfcOrderBookItem[]>
    | HdfcOrderBookItem[];
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky order book failed (${res.status}).`),
    );
  }

  if (Array.isArray(json)) return json;
  if (Array.isArray(json.data)) return json.data;
  return [];
}

export async function hdfcGetTrades(params: {
  apiKey: string;
  accessToken: string;
}): Promise<HdfcTradeBookItem[]> {
  const url = new URL(`${HDFC_SKY_BASE}/trades`);
  url.searchParams.set("api_key", params.apiKey.trim());

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: hdfcAuthHeaders(params.accessToken, false),
    cache: "no-store",
  });

  const json = (await res.json()) as
    | HdfcEnvelope<HdfcTradeBookItem[]>
    | HdfcTradeBookItem[];
  if (!res.ok) {
    throw new Error(
      extractHdfcError(json, `HDFC Sky trade book failed (${res.status}).`),
    );
  }

  if (Array.isArray(json)) return json;
  if (Array.isArray(json.data)) return json.data;
  return [];
}
