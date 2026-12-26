import { generateSync } from "otplib";

const KOTAK_LOGIN_BASE = "https://mis.kotaksecurities.com";
const KOTAK_NEO_FIN_KEY = "neotradeapi";

export interface KotakViewSession {
  token: string;
  sid: string;
  kType?: string;
  status?: string;
}

export interface KotakTradeSession {
  token: string;
  sid: string;
  baseUrl: string;
  kType?: string;
  status?: string;
}

interface KotakEnvelope<T> {
  data?: T;
  message?: string;
  error?: string;
  errMsg?: string;
  stat?: string;
}

function generateKotakTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }

  const normalizedSecret = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalizedSecret) {
    throw new Error("Kotak Neo TOTP Secret Key is required.");
  }

  return generateSync({ secret: normalizedSecret });
}

function normalizeMobileNumber(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]+/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91\d{10}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

function extractKotakError(
  json: KotakEnvelope<unknown>,
  fallback: string,
): string {
  return json.errMsg || json.message || json.error || fallback;
}

/**
 * API 1: TOTP Login -> returns View Token + View SID
 */
export async function kotakTotpLogin(params: {
  apiAccessToken: string;
  mobileNumber: string;
  ucc: string;
  totpOrSecret: string;
}): Promise<KotakViewSession> {
  const plainAuth = params.apiAccessToken.replace(/^Bearer\s+/i, "").trim();
  const totp = generateKotakTotp(params.totpOrSecret);
  const mobileNumber = normalizeMobileNumber(params.mobileNumber);

  const res = await fetch(`${KOTAK_LOGIN_BASE}/login/1.0/tradeApiLogin`, {
    method: "POST",
    headers: {
      Authorization: plainAuth,
      "neo-fin-key": KOTAK_NEO_FIN_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      mobileNumber,
      ucc: params.ucc.trim().toUpperCase(),
      totp,
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as KotakEnvelope<KotakViewSession>;
  if (!res.ok || !json.data?.token || !json.data?.sid) {
    throw new Error(
      extractKotakError(json, `Kotak Neo TOTP login failed (${res.status}).`),
    );
  }

  return json.data;
}

/**
 * API 2: MPIN Validation -> returns Trading Token + Trading SID + dynamic baseUrl
 */
export async function kotakValidateMpin(params: {
  apiAccessToken: string;
  viewToken: string;
  viewSid: string;
  mpin: string;
}): Promise<KotakTradeSession> {
  const plainAuth = params.apiAccessToken.replace(/^Bearer\s+/i, "").trim();

  const res = await fetch(`${KOTAK_LOGIN_BASE}/login/1.0/tradeApiValidate`, {
    method: "POST",
    headers: {
      Authorization: plainAuth,
      "neo-fin-key": KOTAK_NEO_FIN_KEY,
      sid: params.viewSid.trim(),
      Auth: params.viewToken.trim(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      mpin: params.mpin.trim(),
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as KotakEnvelope<KotakTradeSession>;
  if (!res.ok || !json.data?.token || !json.data?.sid || !json.data?.baseUrl) {
    throw new Error(
      extractKotakError(
        json,
        `Kotak Neo MPIN validation failed (${res.status}).`,
      ),
    );
  }

  return json.data;
}

/**
 * Full 2-step Kotak Neo login: TOTP Login -> MPIN Validation
 */
export async function kotakFullLogin(params: {
  apiAccessToken: string;
  mobileNumber: string;
  ucc: string;
  totpOrSecret: string;
  mpin: string;
}): Promise<KotakTradeSession> {
  const viewSession = await kotakTotpLogin({
    apiAccessToken: params.apiAccessToken,
    mobileNumber: params.mobileNumber,
    ucc: params.ucc,
    totpOrSecret: params.totpOrSecret,
  });

  return kotakValidateMpin({
    apiAccessToken: params.apiAccessToken,
    viewToken: viewSession.token,
    viewSid: viewSession.sid,
    mpin: params.mpin,
  });
}

export interface KotakAuthParams {
  baseUrl: string;
  tradingToken: string;
  tradingSid: string;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function buildKotakTradeHeaders(
  auth: KotakAuthParams,
  isFormPost = false,
): Record<string, string> {
  return {
    Auth: auth.tradingToken.trim(),
    Sid: auth.tradingSid.trim(),
    "neo-fin-key": KOTAK_NEO_FIN_KEY,
    accept: "application/json",
    ...(isFormPost
      ? { "Content-Type": "application/x-www-form-urlencoded" }
      : {}),
  };
}

function buildJDataBody(payload: Record<string, unknown>): string {
  const form = new URLSearchParams();
  form.set("jData", JSON.stringify(payload));
  return form.toString();
}

export interface KotakLimits {
  Category?: string;
  EntityId?: string;
  CollateralValue?: string;
  Net?: string;
  MarginUsed?: string;
  AdhocMargin?: string;
  SpanMarginPrsnt?: string;
  ExposureMarginPrsnt?: string;
  NotionalCash?: string;
  UnrealizedMtomPrsnt?: string;
  RealizedMtomPrsnt?: string;
  stCode?: number;
  stat?: string;
}

export interface KotakPlaceOrderJData {
  am: "YES" | "NO";
  dq: string;
  es: "nse_cm" | "bse_cm" | "nse_fo" | "bse_fo" | "cde_fo" | "mcx_fo";
  mp: string;
  pc: "CNC" | "MIS" | "NRML" | "MTF";
  pf: "N" | "Y";
  pr: string;
  pt: "L" | "MKT" | "SL" | "SL-M";
  qt: string;
  rt: "DAY" | "IOC";
  tp: string;
  ts: string;
  tt: "B" | "S";
}

export interface KotakModifyOrderJData {
  am: "YES" | "NO";
  dq: string;
  es: string;
  tk: string;
  mp: string;
  pc: string;
  dd: string;
  pr: string;
  pt: string;
  qt: string;
  rt: string;
  tp?: string;
}

export interface KotakOrderResponse {
  nOrdNo?: string;
  stat?: string;
  stCode?: number;
  errMsg?: string;
}

export interface KotakOrderBookItem {
  nOrdNo: string;
  ordSt?: string;
  trdSym?: string;
  exSeg?: string;
  prod?: string;
  qty?: number | string;
  fldQty?: number | string;
  prc?: string | number;
  avgPrc?: string | number;
  trgPrc?: string | number;
  trnsTp?: string;
  prcTp?: string;
  vldt?: string;
  rejRsn?: string;
  ordEntTm?: string;
  exOrdId?: string;
  flDt?: string;
}

export interface KotakTradeBookItem {
  nOrdNo?: string;
  flId?: string;
  trdSym?: string;
  exSeg?: string;
  trnsTp?: string;
  flQty?: number | string;
  flPrc?: string | number;
  flTm?: string;
}

/** POST {baseUrl}/quick/user/limits */
export async function kotakGetLimits(
  auth: KotakAuthParams,
): Promise<KotakLimits> {
  const res = await fetch(`${normalizeBaseUrl(auth.baseUrl)}/quick/user/limits`, {
    method: "POST",
    headers: buildKotakTradeHeaders(auth, true),
    body: buildJDataBody({ seg: "ALL", exch: "ALL", prod: "ALL" }),
    cache: "no-store",
  });

  const json = (await res.json()) as KotakLimits & KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo limits request failed (${res.status}).`),
    );
  }
  return json;
}

/** POST {baseUrl}/quick/order/rule/ms/place */
export async function kotakPlaceOrder(
  auth: KotakAuthParams,
  jData: KotakPlaceOrderJData,
): Promise<KotakOrderResponse> {
  const res = await fetch(
    `${normalizeBaseUrl(auth.baseUrl)}/quick/order/rule/ms/place`,
    {
      method: "POST",
      headers: buildKotakTradeHeaders(auth, true),
      body: buildJDataBody(jData as unknown as Record<string, unknown>),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KotakOrderResponse & KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo place order failed (${res.status}).`),
    );
  }
  return json;
}

/** POST {baseUrl}/quick/order/vr/modify */
export async function kotakModifyOrder(
  auth: KotakAuthParams,
  jData: KotakModifyOrderJData,
): Promise<KotakOrderResponse> {
  const res = await fetch(
    `${normalizeBaseUrl(auth.baseUrl)}/quick/order/vr/modify`,
    {
      method: "POST",
      headers: buildKotakTradeHeaders(auth, true),
      body: buildJDataBody(jData as unknown as Record<string, unknown>),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KotakOrderResponse & KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo modify order failed (${res.status}).`),
    );
  }
  return json;
}

/** POST {baseUrl}/quick/order/cancel */
export async function kotakCancelOrder(
  auth: KotakAuthParams,
  orderId: string,
): Promise<KotakOrderResponse> {
  const res = await fetch(
    `${normalizeBaseUrl(auth.baseUrl)}/quick/order/cancel`,
    {
      method: "POST",
      headers: buildKotakTradeHeaders(auth, true),
      body: buildJDataBody({ on: orderId, am: "NO" }),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KotakOrderResponse & KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo cancel order failed (${res.status}).`),
    );
  }
  return json;
}

/** GET {baseUrl}/quick/user/orders */
export async function kotakGetOrders(
  auth: KotakAuthParams,
): Promise<KotakOrderBookItem[]> {
  const res = await fetch(`${normalizeBaseUrl(auth.baseUrl)}/quick/user/orders`, {
    method: "GET",
    headers: buildKotakTradeHeaders(auth, false),
    cache: "no-store",
  });

  const json = (await res.json()) as KotakEnvelope<KotakOrderBookItem[]>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo order book failed (${res.status}).`),
    );
  }
  return Array.isArray(json.data) ? json.data : [];
}

/** GET {baseUrl}/quick/user/orders/{order_no} */
export async function kotakGetOrderById(
  auth: KotakAuthParams,
  orderId: string,
): Promise<unknown> {
  const res = await fetch(
    `${normalizeBaseUrl(auth.baseUrl)}/quick/user/orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: buildKotakTradeHeaders(auth, false),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo order detail failed (${res.status}).`),
    );
  }
  return json.data ?? json;
}

/** POST {baseUrl}/quick/order/history */
export async function kotakGetOrderHistory(
  auth: KotakAuthParams,
  orderId: string,
): Promise<unknown> {
  const res = await fetch(
    `${normalizeBaseUrl(auth.baseUrl)}/quick/order/history`,
    {
      method: "POST",
      headers: buildKotakTradeHeaders(auth, true),
      body: buildJDataBody({ nOrdNo: orderId }),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as KotakEnvelope<unknown>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo order history failed (${res.status}).`),
    );
  }
  return json.data ?? json;
}

/** GET {baseUrl}/quick/user/trades */
export async function kotakGetTrades(
  auth: KotakAuthParams,
): Promise<KotakTradeBookItem[]> {
  const res = await fetch(`${normalizeBaseUrl(auth.baseUrl)}/quick/user/trades`, {
    method: "GET",
    headers: buildKotakTradeHeaders(auth, false),
    cache: "no-store",
  });

  const json = (await res.json()) as KotakEnvelope<KotakTradeBookItem[]>;
  if (!res.ok || (json.stat && json.stat.toLowerCase() !== "ok")) {
    throw new Error(
      extractKotakError(json, `Kotak Neo trade book failed (${res.status}).`),
    );
  }
  return Array.isArray(json.data) ? json.data : [];
}
