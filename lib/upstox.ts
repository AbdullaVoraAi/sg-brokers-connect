import { generateSync } from "otplib";

const UPSTOX_TOTP_LOGIN_URL =
  "https://api.upstox.com/v2/totp-login/authorization/token";
const UPSTOX_PROFILE_URL = "https://api.upstox.com/v2/user/profile";
const UPSTOX_FUNDS_URL = "https://api.upstox.com/v2/user/get-funds-and-margin";
const UPSTOX_PLACE_ORDER_URL = "https://api-hft.upstox.com/v2/order/place";
const UPSTOX_MODIFY_ORDER_URL = "https://api-hft.upstox.com/v2/order/modify";
const UPSTOX_CANCEL_ORDER_URL = "https://api-hft.upstox.com/v2/order/cancel";
const UPSTOX_ORDER_BOOK_URL = "https://api.upstox.com/v2/order/retrieve-all";
const UPSTOX_ORDER_DETAILS_URL = "https://api.upstox.com/v2/order/details";
const UPSTOX_TRADE_BOOK_URL =
  "https://api.upstox.com/v2/order/trades/get-trades-for-day";

export interface UpstoxSession {
  access_token: string;
  user_id?: string;
  user_name?: string;
  email?: string;
  exchanges?: string[];
  products?: string[];
  order_types?: string[];
  broker?: string;
  is_active?: boolean;
}

export interface UpstoxProfile {
  user_id?: string;
  user_name?: string;
  email?: string;
  exchanges?: string[];
  products?: string[];
  order_types?: string[];
  broker?: string;
  is_active?: boolean;
}

export interface UpstoxFundsSegment {
  used_margin?: number;
  payin_amount?: number;
  span_margin?: number;
  adhoc_margin?: number;
  notional_cash?: number;
  available_margin?: number;
  exposure_margin?: number;
}

export interface UpstoxFunds {
  equity?: UpstoxFundsSegment;
  commodity?: UpstoxFundsSegment;
}

export interface UpstoxPlaceOrderPayload {
  quantity: number;
  product: "D" | "I" | "CO" | "MTF";
  validity: "DAY" | "IOC";
  price: number;
  instrument_token: string;
  order_type: "MARKET" | "LIMIT" | "SL" | "SL-M";
  transaction_type: "BUY" | "SELL";
  disclosed_quantity?: number;
  trigger_price?: number;
  is_amo?: boolean;
  tag?: string;
}

export interface UpstoxModifyOrderPayload {
  order_id: string;
  quantity?: number;
  validity?: "DAY" | "IOC";
  price?: number;
  order_type?: "MARKET" | "LIMIT" | "SL" | "SL-M";
  disclosed_quantity?: number;
  trigger_price?: number;
}

export interface UpstoxOrderResponse {
  order_id?: string;
  order_ids?: string[];
}

export interface UpstoxOrderBookItem {
  exchange?: string;
  product?: string;
  price?: number;
  quantity?: number;
  status?: string;
  status_message?: string | null;
  tag?: string | null;
  instrument_token?: string;
  trading_symbol?: string;
  order_type?: string;
  validity?: string;
  trigger_price?: number;
  disclosed_quantity?: number;
  transaction_type?: string;
  average_price?: number;
  filled_quantity?: number;
  pending_quantity?: number;
  order_id: string;
  exchange_order_id?: string;
  order_timestamp?: string;
  exchange_timestamp?: string;
}

export interface UpstoxTradeBookItem {
  exchange?: string;
  product?: string;
  trading_symbol?: string;
  instrument_token?: string;
  order_type?: string;
  transaction_type?: string;
  quantity?: number;
  exchange_order_id?: string;
  order_id?: string;
  trade_id?: string;
  average_price?: number;
  exchange_timestamp?: string;
}

interface UpstoxEnvelope<T> {
  status?: string;
  data?: T;
  errors?: Array<{ message?: string; errorCode?: string }>;
  message?: string;
}

function generateUpstoxTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }

  const normalizedSecret = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalizedSecret) {
    throw new Error("Upstox TOTP Secret Key is required.");
  }

  return generateSync({ secret: normalizedSecret });
}

function extractUpstoxError(
  json: UpstoxEnvelope<unknown>,
  fallback: string,
): string {
  const firstErr = json.errors?.[0]?.message;
  return firstErr || json.message || fallback;
}

export async function upstoxLoginWithTotp(params: {
  apiKey: string;
  totpOrSecret: string;
  pin: string;
}): Promise<UpstoxSession> {
  const totp = generateUpstoxTotp(params.totpOrSecret);

  const res = await fetch(UPSTOX_TOTP_LOGIN_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
      "x-api-key": params.apiKey.trim(),
    },
    body: JSON.stringify({
      totp,
      pin: params.pin.trim(),
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxSession &
    UpstoxEnvelope<UpstoxSession>;
  const accessToken = json.access_token || json.data?.access_token;

  if (!res.ok || !accessToken) {
    throw new Error(
      extractUpstoxError(json, `Upstox TOTP login failed (${res.status}).`),
    );
  }

  const sessionData = json.data ?? json;
  return {
    ...sessionData,
    access_token: accessToken,
  };
}

function buildUpstoxAuthHeaders(accessToken: string): Record<string, string> {
  return {
    Accept: "application/json",
    Authorization: `Bearer ${accessToken.trim()}`,
  };
}

export async function upstoxGetProfile(
  accessToken: string,
): Promise<UpstoxProfile> {
  const res = await fetch(UPSTOX_PROFILE_URL, {
    method: "GET",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxProfile>;
  if (!res.ok || !json.data) {
    throw new Error(
      extractUpstoxError(
        json,
        `Upstox profile request failed (${res.status}).`,
      ),
    );
  }

  return json.data;
}

export async function upstoxGetFunds(
  accessToken: string,
): Promise<UpstoxFunds> {
  const res = await fetch(UPSTOX_FUNDS_URL, {
    method: "GET",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxFunds>;
  if (!res.ok || !json.data) {
    throw new Error(
      extractUpstoxError(json, `Upstox funds request failed (${res.status}).`),
    );
  }

  return json.data;
}

export async function upstoxPlaceOrder(
  accessToken: string,
  payload: UpstoxPlaceOrderPayload,
): Promise<UpstoxOrderResponse> {
  const res = await fetch(UPSTOX_PLACE_ORDER_URL, {
    method: "POST",
    headers: {
      ...buildUpstoxAuthHeaders(accessToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxOrderResponse>;
  if (!res.ok || !json.data?.order_id) {
    throw new Error(
      extractUpstoxError(json, `Upstox place order failed (${res.status}).`),
    );
  }

  return json.data;
}

export async function upstoxModifyOrder(
  accessToken: string,
  payload: UpstoxModifyOrderPayload,
): Promise<UpstoxOrderResponse> {
  const res = await fetch(UPSTOX_MODIFY_ORDER_URL, {
    method: "PUT",
    headers: {
      ...buildUpstoxAuthHeaders(accessToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxOrderResponse>;
  if (!res.ok || !json.data) {
    throw new Error(
      extractUpstoxError(json, `Upstox modify order failed (${res.status}).`),
    );
  }

  return json.data;
}

export async function upstoxCancelOrder(
  accessToken: string,
  orderId: string,
): Promise<UpstoxOrderResponse> {
  const url = new URL(UPSTOX_CANCEL_ORDER_URL);
  url.searchParams.set("order_id", orderId.trim());

  const res = await fetch(url.toString(), {
    method: "DELETE",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxOrderResponse>;
  if (!res.ok || !json.data) {
    throw new Error(
      extractUpstoxError(json, `Upstox cancel order failed (${res.status}).`),
    );
  }

  return json.data;
}

export async function upstoxGetOrderBook(
  accessToken: string,
): Promise<UpstoxOrderBookItem[]> {
  const res = await fetch(UPSTOX_ORDER_BOOK_URL, {
    method: "GET",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxOrderBookItem[]>;
  if (!res.ok) {
    throw new Error(
      extractUpstoxError(json, `Upstox order book failed (${res.status}).`),
    );
  }

  return Array.isArray(json.data) ? json.data : [];
}

export async function upstoxGetOrderDetails(
  accessToken: string,
  orderId: string,
): Promise<UpstoxOrderBookItem> {
  const url = new URL(UPSTOX_ORDER_DETAILS_URL);
  url.searchParams.set("order_id", orderId.trim());

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxOrderBookItem>;
  if (!res.ok || !json.data) {
    throw new Error(
      extractUpstoxError(json, `Upstox order details failed (${res.status}).`),
    );
  }

  return json.data;
}

export async function upstoxGetTradeBook(
  accessToken: string,
): Promise<UpstoxTradeBookItem[]> {
  const res = await fetch(UPSTOX_TRADE_BOOK_URL, {
    method: "GET",
    headers: buildUpstoxAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as UpstoxEnvelope<UpstoxTradeBookItem[]>;
  if (!res.ok) {
    throw new Error(
      extractUpstoxError(json, `Upstox trade book failed (${res.status}).`),
    );
  }

  return Array.isArray(json.data) ? json.data : [];
}
