import crypto from "node:crypto";

const FYERS_BASE_URL = "https://api-t1.fyers.in/api/v3";

export interface FyersProfile {
  fy_id?: string;
  name?: string;
  email_id?: string;
  mobile_number?: string;
  pan?: string;
  pin_change_date?: string;
  totp?: boolean;
  [key: string]: unknown;
}

export interface FyersFundItem {
  id?: number;
  title?: string;
  equityAmount?: number;
  commodityAmount?: number;
}

export interface FyersFundsResponse {
  fund_limit?: FyersFundItem[];
  [key: string]: unknown;
}

interface FyersEnvelope<T> {
  s?: string;
  code?: number;
  message?: string;
  access_token?: string;
  data?: T;
  fund_limit?: FyersFundItem[];
}

export function buildFyersAuthUrl(params: {
  appId: string;
  redirectUri: string;
  state?: string;
}): string {
  const url = new URL(`${FYERS_BASE_URL}/generate-authcode`);
  url.searchParams.set("client_id", params.appId.trim());
  url.searchParams.set("redirect_uri", params.redirectUri.trim());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", params.state || "sg_fyers");
  return url.toString();
}

function buildFyersAppIdHash(appId: string, appSecret: string): string {
  return crypto
    .createHash("sha256")
    .update(`${appId.trim()}:${appSecret.trim()}`)
    .digest("hex");
}

function buildFyersAuthHeader(appId: string, accessToken: string): string {
  return `${appId.trim()}:${accessToken.trim()}`;
}

export async function fyersValidateAuthCode(params: {
  appId: string;
  appSecret: string;
  authCode: string;
}): Promise<string> {
  const appIdHash = buildFyersAppIdHash(params.appId, params.appSecret);

  const res = await fetch(`${FYERS_BASE_URL}/validate-authcode`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      appIdHash,
      code: params.authCode.trim(),
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FyersEnvelope<unknown>;
  if (!res.ok || json.s !== "ok" || !json.access_token) {
    throw new Error(
      json.message || `Fyers validate-authcode failed (${res.status}).`,
    );
  }

  return json.access_token;
}

export async function fyersGetProfile(params: {
  appId: string;
  accessToken: string;
}): Promise<FyersProfile> {
  const res = await fetch(`${FYERS_BASE_URL}/profile`, {
    method: "GET",
    headers: {
      Authorization: buildFyersAuthHeader(params.appId, params.accessToken),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const json = (await res.json()) as FyersEnvelope<FyersProfile>;
  if (!res.ok || json.s !== "ok" || !json.data) {
    throw new Error(json.message || `Fyers profile failed (${res.status}).`);
  }

  return json.data;
}

export async function fyersGetFunds(params: {
  appId: string;
  accessToken: string;
}): Promise<FyersFundsResponse> {
  const res = await fetch(`${FYERS_BASE_URL}/funds`, {
    method: "GET",
    headers: {
      Authorization: buildFyersAuthHeader(params.appId, params.accessToken),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const json = (await res.json()) as FyersEnvelope<FyersFundsResponse>;
  if (!res.ok || json.s !== "ok") {
    throw new Error(json.message || `Fyers funds failed (${res.status}).`);
  }

  return { fund_limit: json.fund_limit ?? json.data?.fund_limit ?? [] };
}

export function extractFyersAvailableBalance(
  funds?: FyersFundsResponse | null,
): number | null {
  const list = funds?.fund_limit;
  if (!Array.isArray(list) || list.length === 0) return null;

  const preferred =
    list.find(
      (i) => i.id === 10 || /available balance/i.test(String(i.title ?? "")),
    ) ?? list.find((i) => /total balance/i.test(String(i.title ?? "")));

  const amt = preferred?.equityAmount;
  return typeof amt === "number" && Number.isFinite(amt) ? amt : null;
}

export interface FyersAuthParams {
  appId: string;
  accessToken: string;
}

export interface FyersPlaceOrderPayload {
  symbol: string;
  qty: number;
  type: 1 | 2 | 3 | 4; // 1=Limit, 2=Market, 3=SL-M, 4=SL-L
  side: 1 | -1; // 1=Buy, -1=Sell
  productType: "CNC" | "INTRADAY" | "MARGIN" | "CO" | "BO";
  limitPrice?: number;
  stopPrice?: number;
  validity?: "DAY" | "IOC";
  disclosedQty?: number;
  offlineOrder?: boolean;
  orderTag?: string;
}

export interface FyersModifyOrderPayload {
  id: string;
  type: 1 | 2 | 3 | 4;
  limitPrice?: number;
  qty?: number;
  stopPrice?: number;
}

export interface FyersOrderResponse {
  s?: string;
  code?: number;
  message?: string;
  id?: string;
  exchOrdId?: string;
}

export interface FyersOrderBookItem {
  id: string;
  exchOrdId?: string;
  id_fyers?: string;
  symbol?: string;
  qty?: number;
  remainingQuantity?: number;
  filledQty?: number;
  status?: number; // 1=Cancelled, 2=Traded, 4=Transit, 5=Rejected, 6=Pending, 7=Expired
  limitPrice?: number;
  stopPrice?: number;
  productType?: string;
  type?: number;
  side?: number;
  orderDateTime?: string;
  tradedPrice?: number;
  message?: string;
}

export interface FyersTradeBookItem {
  client_id?: string;
  order_number?: string;
  exchange_order_no?: string;
  exchange?: number;
  product_type?: string;
  traded_qty?: number;
  trade_price?: number;
  trade_value?: number;
  trade_number?: string;
  order_date_time?: string;
  order_tag?: string;
}

function fyersJsonHeaders(auth: FyersAuthParams): Record<string, string> {
  return {
    Authorization: buildFyersAuthHeader(auth.appId, auth.accessToken),
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

/** 5.1 POST /orders/sync */
export async function fyersPlaceOrder(
  auth: FyersAuthParams,
  payload: FyersPlaceOrderPayload,
): Promise<FyersOrderResponse> {
  const res = await fetch(`${FYERS_BASE_URL}/orders/sync`, {
    method: "POST",
    headers: fyersJsonHeaders(auth),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as FyersOrderResponse;
  if (!res.ok || json.s !== "ok") {
    throw new Error(json.message || `Fyers place order failed (${res.status}).`);
  }
  return json;
}

/** 5.2 PATCH /orders/sync */
export async function fyersModifyOrder(
  auth: FyersAuthParams,
  payload: FyersModifyOrderPayload,
): Promise<FyersOrderResponse> {
  const res = await fetch(`${FYERS_BASE_URL}/orders/sync`, {
    method: "PATCH",
    headers: fyersJsonHeaders(auth),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as FyersOrderResponse;
  if (!res.ok || json.s !== "ok") {
    throw new Error(
      json.message || `Fyers modify order failed (${res.status}).`,
    );
  }
  return json;
}

/** 5.3 DELETE /orders/sync */
export async function fyersCancelOrder(
  auth: FyersAuthParams,
  orderId: string,
): Promise<FyersOrderResponse> {
  const res = await fetch(`${FYERS_BASE_URL}/orders/sync`, {
    method: "DELETE",
    headers: fyersJsonHeaders(auth),
    body: JSON.stringify({ id: orderId.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as FyersOrderResponse;
  if (!res.ok || json.s !== "ok") {
    throw new Error(
      json.message || `Fyers cancel order failed (${res.status}).`,
    );
  }
  return json;
}

/** 5.4 GET /orders */
export async function fyersGetOrders(
  auth: FyersAuthParams,
): Promise<FyersOrderBookItem[]> {
  const res = await fetch(`${FYERS_BASE_URL}/orders`, {
    method: "GET",
    headers: fyersJsonHeaders(auth),
    cache: "no-store",
  });

  const json = (await res.json()) as {
    s?: string;
    message?: string;
    orderBook?: FyersOrderBookItem[];
    data?: FyersOrderBookItem[];
  };
  if (!res.ok || json.s !== "ok") {
    throw new Error(json.message || `Fyers order book failed (${res.status}).`);
  }
  return Array.isArray(json.orderBook)
    ? json.orderBook
    : Array.isArray(json.data)
      ? json.data
      : [];
}

/** 5.5 GET /orders/{order_id} */
export async function fyersGetOrderById(
  auth: FyersAuthParams,
  orderId: string,
): Promise<unknown> {
  const res = await fetch(
    `${FYERS_BASE_URL}/orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: fyersJsonHeaders(auth),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as {
    s?: string;
    message?: string;
    orderBook?: unknown[];
    data?: unknown;
  };
  if (!res.ok || json.s !== "ok") {
    throw new Error(
      json.message || `Fyers order detail failed (${res.status}).`,
    );
  }
  return json.orderBook?.[0] ?? json.data ?? json;
}

/** 5.6 GET /tradebook */
export async function fyersGetTradeBook(
  auth: FyersAuthParams,
): Promise<FyersTradeBookItem[]> {
  const res = await fetch(`${FYERS_BASE_URL}/tradebook`, {
    method: "GET",
    headers: fyersJsonHeaders(auth),
    cache: "no-store",
  });

  const json = (await res.json()) as {
    s?: string;
    message?: string;
    tradeBook?: FyersTradeBookItem[];
    data?: FyersTradeBookItem[];
  };
  if (!res.ok || json.s !== "ok") {
    throw new Error(json.message || `Fyers trade book failed (${res.status}).`);
  }
  return Array.isArray(json.tradeBook)
    ? json.tradeBook
    : Array.isArray(json.data)
      ? json.data
      : [];
}

/** 5.7 GET /positions */
export async function fyersGetPositions(
  auth: FyersAuthParams,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${FYERS_BASE_URL}/positions`, {
    method: "GET",
    headers: fyersJsonHeaders(auth),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || json.s !== "ok") {
    throw new Error(
      (typeof json.message === "string" && json.message) ||
        `Fyers positions failed (${res.status}).`,
    );
  }
  return json;
}
