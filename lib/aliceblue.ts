import crypto from "node:crypto";

const ALICE_LOGIN_BASE = "https://ant.aliceblueonline.com";
const ALICE_API_BASE = "https://a3.aliceblueonline.com";

export interface AliceSession {
  userId: string;
  clientId?: string;
  userSession: string;
}

export interface AliceProfile {
  clientId?: string;
  clientName?: string;
  isTotpEnabled?: string;
  isPoaProvided?: string;
  accountStatus?: string;
  exchanges?: string[];
  products?: string[];
  orderComplexity?: string[];
  [key: string]: unknown;
}

export interface AliceLimits {
  tradingLimit?: number;
  openingCashLimit?: number;
  intradayPayin?: number;
  collateralMargin?: number;
  creditForSell?: number;
  adhocMargin?: number;
  utilizedMargin?: number;
  blockedForPayout?: number;
  utilizedSpanMargin?: number;
  utilizedExposureMargin?: number;
  [key: string]: unknown;
}

export interface AlicePlaceOrderPayload {
  instrumentId: string;
  exchange: "NSE" | "BSE" | "NFO" | "BFO" | "MCX" | "CDS";
  transactionType: "BUY" | "SELL";
  quantity: number;
  orderComplexity: "REGULAR" | "AMO";
  product: "DELIVERY" | "INTRADAY" | "LONGTERM" | "MTF";
  orderType: "LIMIT" | "MARKET" | "SL" | "SLM";
  validity: "DAY" | "IOC";
  price: number;
  slTriggerPrice?: number;
  disclosedQuantity?: number;
  orderTag?: string;
}

export interface AliceModifyOrderPayload {
  brokerOrderId: string;
  quantity: number;
  orderType: "LIMIT" | "MARKET" | "SL" | "SLM";
  price: number;
  slTriggerPrice?: number;
  validity: "DAY" | "IOC";
  disclosedQuantity?: number;
}

export interface AliceOrderResponse {
  requestTime?: string;
  brokerOrderId?: string;
  stat?: string;
  emsg?: string;
}

export interface AliceOrderBookItem {
  brokerOrderId: string;
  exchangeOrderId?: string;
  tradingSymbol?: string;
  exchange?: string;
  transactionType?: string;
  quantity?: number;
  product?: string;
  orderType?: string;
  price?: number;
  averageTradedPrice?: number;
  orderStatus?: string;
  rejectionReason?: string;
  pendingQuantity?: number;
  filledQuantity?: number;
  orderTime?: string;
}

export interface AliceTradeBookItem {
  brokerOrderId?: string;
  exchangeOrderId?: string;
  exchangeTradeId?: string;
  tradingSymbol?: string;
  transactionType?: string;
  tradedPrice?: number;
  filledQuantity?: number;
  orderTime?: string;
  fillTimestamp?: string;
}

export function buildAliceLoginUrl(appCode: string): string {
  const url = new URL(ALICE_LOGIN_BASE);
  url.searchParams.set("appcode", appCode.trim());
  return url.toString();
}

function aliceAuthHeaders(userSession: string): Record<string, string> {
  return {
    Authorization: `Bearer ${userSession.trim()}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

function extractAliceError(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const msg = obj.emsg || obj.message || obj.error;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return fallback;
}

/** POST /open-api/od/v1/vendor/getUserDetails */
export async function aliceGetUserSession(params: {
  userId: string;
  authCode: string;
  apiSecret: string;
}): Promise<AliceSession> {
  const checksum = crypto
    .createHash("sha256")
    .update(
      `${params.userId.trim()}${params.authCode.trim()}${params.apiSecret.trim()}`,
    )
    .digest("hex");

  const res = await fetch(
    `${ALICE_API_BASE}/open-api/od/v1/vendor/getUserDetails`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ checksum }),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AliceSession & {
    stat?: string;
    emsg?: string;
  };
  if (!res.ok || json.stat === "Not_Ok" || !json.userSession) {
    throw new Error(
      extractAliceError(
        json,
        `Alice Blue session exchange failed (${res.status}).`,
      ),
    );
  }
  return {
    userId: json.userId || params.userId.trim(),
    clientId: json.clientId,
    userSession: json.userSession,
  };
}

/** GET /open-api/od/v1/profile */
export async function aliceGetProfile(
  userSession: string,
): Promise<AliceProfile> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/profile`, {
    method: "GET",
    headers: aliceAuthHeaders(userSession),
    cache: "no-store",
  });

  const json = (await res.json()) as AliceProfile & {
    stat?: string;
    emsg?: string;
    result?: AliceProfile;
  };
  if (!res.ok || json.stat === "Not_Ok") {
    throw new Error(
      extractAliceError(json, `Alice Blue profile failed (${res.status}).`),
    );
  }
  return json.result ?? json;
}

/** GET /open-api/od/v1/limits */
export async function aliceGetLimits(
  userSession: string,
): Promise<AliceLimits> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/limits`, {
    method: "GET",
    headers: aliceAuthHeaders(userSession),
    cache: "no-store",
  });

  const json = (await res.json()) as AliceLimits & {
    stat?: string;
    emsg?: string;
    result?: AliceLimits;
  };
  if (!res.ok || json.stat === "Not_Ok") {
    throw new Error(
      extractAliceError(json, `Alice Blue limits failed (${res.status}).`),
    );
  }
  return json.result ?? json;
}

/** POST /open-api/od/v1/orders/placeorder */
export async function alicePlaceOrder(
  userSession: string,
  payload: AlicePlaceOrderPayload,
): Promise<AliceOrderResponse> {
  const res = await fetch(
    `${ALICE_API_BASE}/open-api/od/v1/orders/placeorder`,
    {
      method: "POST",
      headers: aliceAuthHeaders(userSession),
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AliceOrderResponse;
  if (!res.ok || json.stat === "Not_Ok" || !json.brokerOrderId) {
    throw new Error(
      extractAliceError(json, `Alice Blue place order failed (${res.status}).`),
    );
  }
  return json;
}

/** POST /open-api/od/v1/orders/modify */
export async function aliceModifyOrder(
  userSession: string,
  payload: AliceModifyOrderPayload,
): Promise<AliceOrderResponse> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/orders/modify`, {
    method: "POST",
    headers: aliceAuthHeaders(userSession),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as AliceOrderResponse;
  if (!res.ok || json.stat === "Not_Ok") {
    throw new Error(
      extractAliceError(
        json,
        `Alice Blue modify order failed (${res.status}).`,
      ),
    );
  }
  return json;
}

/** POST /open-api/od/v1/orders/cancel */
export async function aliceCancelOrder(
  userSession: string,
  brokerOrderId: string,
): Promise<AliceOrderResponse> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/orders/cancel`, {
    method: "POST",
    headers: aliceAuthHeaders(userSession),
    body: JSON.stringify({ brokerOrderId: brokerOrderId.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as AliceOrderResponse;
  if (!res.ok || json.stat === "Not_Ok") {
    throw new Error(
      extractAliceError(
        json,
        `Alice Blue cancel order failed (${res.status}).`,
      ),
    );
  }
  return json;
}

/** GET /open-api/od/v1/orders/book */
export async function aliceGetOrderBook(
  userSession: string,
): Promise<AliceOrderBookItem[]> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/orders/book`, {
    method: "GET",
    headers: aliceAuthHeaders(userSession),
    cache: "no-store",
  });

  const json = (await res.json()) as
    | AliceOrderBookItem[]
    | { stat?: string; emsg?: string; result?: AliceOrderBookItem[] };
  if (!res.ok || (!Array.isArray(json) && json.stat === "Not_Ok")) {
    throw new Error(
      extractAliceError(json, `Alice Blue order book failed (${res.status}).`),
    );
  }
  if (Array.isArray(json)) return json;
  return Array.isArray(json.result) ? json.result : [];
}

/** POST /open-api/od/v1/orders/history */
export async function aliceGetOrderHistory(
  userSession: string,
  brokerOrderId: string,
): Promise<unknown> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/orders/history`, {
    method: "POST",
    headers: aliceAuthHeaders(userSession),
    body: JSON.stringify({ brokerOrderId: brokerOrderId.trim() }),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || json.stat === "Not_Ok") {
    throw new Error(
      extractAliceError(
        json,
        `Alice Blue order history failed (${res.status}).`,
      ),
    );
  }
  return json;
}

/** GET /open-api/od/v1/orders/trades */
export async function aliceGetTradeBook(
  userSession: string,
): Promise<AliceTradeBookItem[]> {
  const res = await fetch(`${ALICE_API_BASE}/open-api/od/v1/orders/trades`, {
    method: "GET",
    headers: aliceAuthHeaders(userSession),
    cache: "no-store",
  });

  const json = (await res.json()) as
    | AliceTradeBookItem[]
    | { stat?: string; emsg?: string; result?: AliceTradeBookItem[] };
  if (!res.ok || (!Array.isArray(json) && json.stat === "Not_Ok")) {
    throw new Error(
      extractAliceError(json, `Alice Blue trade book failed (${res.status}).`),
    );
  }
  if (Array.isArray(json)) return json;
  return Array.isArray(json.result) ? json.result : [];
}
