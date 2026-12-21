import crypto from "node:crypto";

const KITE_LOGIN_URL = "https://kite.zerodha.com/connect/login";
const KITE_API_BASE = "https://api.kite.trade";

export interface KiteSession {
  user_id: string;
  user_name?: string;
  user_shortname?: string;
  email?: string;
  user_type?: string;
  broker?: string;
  exchanges?: string[];
  products?: string[];
  order_types?: string[];
  avatar_url?: string;
  access_token: string;
  public_token?: string;
  login_time?: string;
}

export interface KiteProfile {
  user_id: string;
  user_name?: string;
  user_shortname?: string;
  email?: string;
  user_type?: string;
  broker?: string;
  exchanges?: string[];
  products?: string[];
  order_types?: string[];
  avatar_url?: string;
}

export interface KiteMarginSegment {
  enabled?: boolean;
  net?: number;
  available?: {
    adhoc_margin?: number;
    cash?: number;
    opening_balance?: number;
    live_balance?: number;
    collateral?: number;
    intraday_payin?: number;
  };
  utilised?: {
    debits?: number;
    exposure?: number;
    m2m_realised?: number;
    m2m_unrealised?: number;
    option_premium?: number;
    payout?: number;
    span?: number;
    holding_sales?: number;
    turnover?: number;
    liquid_collateral?: number;
    stock_collateral?: number;
  };
}

export interface KiteMargins {
  equity?: KiteMarginSegment;
  commodity?: KiteMarginSegment;
}

export interface KitePlaceOrderPayload {
  exchange: "NSE" | "BSE" | "NFO" | "CDS" | "BCD" | "MCX";
  tradingsymbol: string;
  transaction_type: "BUY" | "SELL";
  order_type: "MARKET" | "LIMIT" | "SL" | "SL-M";
  quantity: number;
  product: "CNC" | "MIS" | "NRML";
  validity?: "DAY" | "IOC" | "TTL";
  price?: number;
  trigger_price?: number;
  tag?: string;
}

export interface KiteModifyOrderPayload {
  order_type?: "MARKET" | "LIMIT" | "SL" | "SL-M";
  quantity?: number;
  price?: number;
  trigger_price?: number;
  validity?: "DAY" | "IOC" | "TTL";
}

export interface KiteOrderResponse {
  order_id: string;
}

export interface KiteOrderBookItem {
  order_id: string;
  exchange_order_id?: string;
  parent_order_id?: string | null;
  status?: string;
  status_message?: string | null;
  status_message_raw?: string | null;
  order_timestamp?: string;
  exchange_update_timestamp?: string | null;
  exchange_timestamp?: string | null;
  variety?: string;
  exchange?: string;
  tradingsymbol?: string;
  instrument_token?: number;
  order_type?: string;
  transaction_type?: string;
  validity?: string;
  product?: string;
  quantity?: number;
  disclosed_quantity?: number;
  price?: number;
  trigger_price?: number;
  average_price?: number;
  filled_quantity?: number;
  pending_quantity?: number;
  cancelled_quantity?: number;
  tag?: string | null;
}

export interface KiteTradeBookItem {
  trade_id: string;
  order_id: string;
  exchange?: string;
  tradingsymbol?: string;
  instrument_token?: number;
  product?: string;
  average_price?: number;
  quantity?: number;
  fill_timestamp?: string;
  order_timestamp?: string;
  transaction_type?: string;
}

interface KiteEnvelope<T> {
  status: "success" | "error";
  data?: T;
  message?: string;
  error_type?: string;
}

export function buildKiteLoginUrl(apiKey: string): string {
  const url = new URL(KITE_LOGIN_URL);
  url.searchParams.set("v", "3");
  url.searchParams.set("api_key", apiKey.trim());
  return url.toString();
}

function buildKiteHeaders(
  apiKey: string,
  accessToken?: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Kite-Version": "3",
    Accept: "application/json",
  };
  if (accessToken) {
    headers.Authorization = `token ${apiKey.trim()}:${accessToken.trim()}`;
  }
  return headers;
}

function computeKiteChecksum(
  apiKey: string,
  requestToken: string,
  apiSecret: string,
): string {
  return crypto
    .createHash("sha256")
    .update(`${apiKey.trim()}${requestToken.trim()}${apiSecret.trim()}`)
    .digest("hex");
}

export async function kiteGenerateSession(params: {
  apiKey: string;
  apiSecret: string;
  requestToken: string;
}): Promise<KiteSession> {
  const checksum = computeKiteChecksum(
    params.apiKey,
    params.requestToken,
    params.apiSecret,
  );

  const form = new URLSearchParams({
    api_key: params.apiKey.trim(),
    request_token: params.requestToken.trim(),
    checksum,
  });

  const res = await fetch(`${KITE_API_BASE}/session/token`, {
    method: "POST",
    headers: {
      "X-Kite-Version": "3",
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: form.toString(),
    cache: "no-store",
  });

  const json = (await res.json()) as KiteEnvelope<KiteSession>;
  if (!res.ok || json.status !== "success" || !json.data?.access_token) {
    throw new Error(
      json.message || `Kite session exchange failed (${res.status}).`,
    );
  }

  return json.data;
}

export async function kiteDeleteSession(params: {
  apiKey: string;
  accessToken: string;
}): Promise<void> {
  const url = new URL(`${KITE_API_BASE}/session/token`);
  url.searchParams.set("api_key", params.apiKey.trim());
  url.searchParams.set("access_token", params.accessToken.trim());

  await fetch(url.toString(), {
    method: "DELETE",
    headers: buildKiteHeaders(params.apiKey, params.accessToken),
    cache: "no-store",
  });
}

export async function kiteGetProfile(params: {
  apiKey: string;
  accessToken: string;
}): Promise<KiteProfile> {
  const res = await fetch(`${KITE_API_BASE}/user/profile`, {
    method: "GET",
    headers: buildKiteHeaders(params.apiKey, params.accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as KiteEnvelope<KiteProfile>;
  if (!res.ok || json.status !== "success" || !json.data) {
    const err = new Error(
      json.message || `Kite profile request failed (${res.status}).`,
    ) as Error & { errorType?: string };
    err.errorType = json.error_type;
    throw err;
  }

  return json.data;
}

export async function kiteGetMargins(params: {
  apiKey: string;
  accessToken: string;
}): Promise<KiteMargins> {
  const res = await fetch(`${KITE_API_BASE}/user/margins`, {
    method: "GET",
    headers: buildKiteHeaders(params.apiKey, params.accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as KiteEnvelope<KiteMargins>;
  if (!res.ok || json.status !== "success" || !json.data) {
    const err = new Error(
      json.message || `Kite margins request failed (${res.status}).`,
    ) as Error & { errorType?: string };
    err.errorType = json.error_type;
    throw err;
  }

  return json.data;
}

export async function kitePlaceOrder(params: {
  apiKey: string;
  accessToken: string;
  payload: KitePlaceOrderPayload;
  variety?: string;
}): Promise<KiteOrderResponse> {
  const variety = params.variety || "regular";
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(params.payload)) {
    if (value !== undefined && value !== null && value !== "") {
      form.set(key, String(value));
    }
  }

  const res = await fetch(
    `${KITE_API_BASE}/orders/${encodeURIComponent(variety)}`,
    {
      method: "POST",
      headers: {
        ...buildKiteHeaders(params.apiKey, params.accessToken),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KiteEnvelope<KiteOrderResponse>;
  if (!res.ok || json.status !== "success" || !json.data?.order_id) {
    throw new Error(
      json.message || `Kite place order failed (${res.status}).`,
    );
  }

  return json.data;
}

export async function kiteModifyOrder(params: {
  apiKey: string;
  accessToken: string;
  orderId: string;
  payload: KiteModifyOrderPayload;
  variety?: string;
}): Promise<KiteOrderResponse> {
  const variety = params.variety || "regular";
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(params.payload)) {
    if (value !== undefined && value !== null && value !== "") {
      form.set(key, String(value));
    }
  }

  const res = await fetch(
    `${KITE_API_BASE}/orders/${encodeURIComponent(variety)}/${encodeURIComponent(params.orderId)}`,
    {
      method: "PUT",
      headers: {
        ...buildKiteHeaders(params.apiKey, params.accessToken),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KiteEnvelope<KiteOrderResponse>;
  if (!res.ok || json.status !== "success" || !json.data?.order_id) {
    throw new Error(
      json.message || `Kite modify order failed (${res.status}).`,
    );
  }

  return json.data;
}

export async function kiteCancelOrder(params: {
  apiKey: string;
  accessToken: string;
  orderId: string;
  variety?: string;
}): Promise<KiteOrderResponse> {
  const variety = params.variety || "regular";
  const res = await fetch(
    `${KITE_API_BASE}/orders/${encodeURIComponent(variety)}/${encodeURIComponent(params.orderId)}`,
    {
      method: "DELETE",
      headers: buildKiteHeaders(params.apiKey, params.accessToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KiteEnvelope<KiteOrderResponse>;
  if (!res.ok || json.status !== "success" || !json.data?.order_id) {
    throw new Error(
      json.message || `Kite cancel order failed (${res.status}).`,
    );
  }

  return json.data;
}

export async function kiteGetOrders(params: {
  apiKey: string;
  accessToken: string;
}): Promise<KiteOrderBookItem[]> {
  const res = await fetch(`${KITE_API_BASE}/orders`, {
    method: "GET",
    headers: buildKiteHeaders(params.apiKey, params.accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as KiteEnvelope<KiteOrderBookItem[]>;
  if (!res.ok || json.status !== "success") {
    throw new Error(
      json.message || `Kite order book failed (${res.status}).`,
    );
  }

  return Array.isArray(json.data) ? json.data : [];
}

export async function kiteGetTrades(params: {
  apiKey: string;
  accessToken: string;
}): Promise<KiteTradeBookItem[]> {
  const res = await fetch(`${KITE_API_BASE}/trades`, {
    method: "GET",
    headers: buildKiteHeaders(params.apiKey, params.accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as KiteEnvelope<KiteTradeBookItem[]>;
  if (!res.ok || json.status !== "success") {
    throw new Error(
      json.message || `Kite trade book failed (${res.status}).`,
    );
  }

  return Array.isArray(json.data) ? json.data : [];
}
