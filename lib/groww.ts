import { generateSync } from "otplib";

const GROWW_TOKEN_URL = "https://api.groww.in/v1/token/api/access";
const GROWW_USER_DETAIL_URL = "https://api.groww.in/v1/user/detail";
const GROWW_MARGINS_URL = "https://api.groww.in/v1/margins/detail/user";
const GROWW_CREATE_ORDER_URL = "https://api.groww.in/v1/order/create";

export interface GrowwAccessSession {
  token: string;
  tokenRefId?: string;
  sessionName?: string;
  expiry?: string;
  isActive?: boolean;
}

export interface GrowwUserDetail {
  vendor_user_id?: string;
  ucc?: string;
  nse_enabled?: boolean;
  bse_enabled?: boolean;
  ddpi_enabled?: boolean;
  active_segments?: string[];
}

export interface GrowwMarginDetail {
  clear_cash?: number;
  net_margin_used?: number;
  brokerage_and_charges?: number;
  collateral_used?: number;
  collateral_available?: number;
  adhoc_margin?: number;
}

export interface GrowwPlaceOrderPayload {
  trading_symbol: string;
  quantity: number;
  price?: number;
  trigger_price?: number;
  validity: "DAY" | "IOC";
  exchange: "NSE" | "BSE";
  segment: "CASH" | "FNO";
  product: "CNC" | "MIS" | "NRML";
  order_type: "MARKET" | "LIMIT" | "SL" | "SL-M";
  transaction_type: "BUY" | "SELL";
  order_reference_id: string;
}

export interface GrowwPlaceOrderResult {
  groww_order_id?: string;
  order_status?: string;
  order_reference_id?: string;
  remark?: string;
}

interface GrowwApiEnvelope<T> {
  status?: string;
  payload?: T;
  message?: string;
  error?: string;
}

interface GrowwErrorPayload {
  message?: string;
  error?: string;
  status?: string;
}

function generateGrowwTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }

  const normalizedSecret = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalizedSecret) {
    throw new Error("Groww TOTP Secret Key is required.");
  }

  return generateSync({ secret: normalizedSecret });
}

export async function growwGenerateAccessToken(params: {
  totpToken: string;
  totpOrSecret: string;
}): Promise<GrowwAccessSession> {
  const cleanBearer = params.totpToken.replace(/^Bearer\s+/i, "").trim();
  const totp = generateGrowwTotp(params.totpOrSecret);

  const res = await fetch(GROWW_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cleanBearer}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      key_type: "totp",
      totp,
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as GrowwAccessSession & GrowwErrorPayload;
  if (!res.ok || !json.token) {
    throw new Error(
      json.message ||
        json.error ||
        `Groww access token request failed (${res.status}).`,
    );
  }

  return {
    token: json.token,
    tokenRefId: json.tokenRefId,
    sessionName: json.sessionName,
    expiry: json.expiry,
    isActive: json.isActive,
  };
}

function buildGrowwAuthHeaders(token: string): Record<string, string> {
  const cleanBearer = token.replace(/^Bearer\s+/i, "").trim();
  return {
    Authorization: `Bearer ${cleanBearer}`,
    Accept: "application/json",
    "X-API-VERSION": "1.0",
  };
}

export async function growwFetchUserDetail(
  accessToken: string,
): Promise<GrowwUserDetail> {
  const res = await fetch(GROWW_USER_DETAIL_URL, {
    method: "GET",
    headers: buildGrowwAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as GrowwApiEnvelope<GrowwUserDetail>;
  if (!res.ok || json.status !== "SUCCESS" || !json.payload) {
    throw new Error(
      json.message ||
        json.error ||
        `Groww user detail request failed (${res.status}).`,
    );
  }

  return json.payload;
}

export async function growwFetchMargins(
  accessToken: string,
): Promise<GrowwMarginDetail> {
  const res = await fetch(GROWW_MARGINS_URL, {
    method: "GET",
    headers: buildGrowwAuthHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as GrowwApiEnvelope<GrowwMarginDetail>;
  if (!res.ok || json.status !== "SUCCESS" || !json.payload) {
    throw new Error(
      json.message ||
        json.error ||
        `Groww margins request failed (${res.status}).`,
    );
  }

  return json.payload;
}

export async function growwPlaceOrder(
  accessToken: string,
  payload: GrowwPlaceOrderPayload,
): Promise<GrowwPlaceOrderResult> {
  const res = await fetch(GROWW_CREATE_ORDER_URL, {
    method: "POST",
    headers: {
      ...buildGrowwAuthHeaders(accessToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as GrowwApiEnvelope<GrowwPlaceOrderResult>;
  if (!res.ok || json.status !== "SUCCESS" || !json.payload) {
    throw new Error(
      json.message ||
        json.error ||
        json.payload?.remark ||
        `Groww order placement failed (${res.status}).`,
    );
  }

  return json.payload;
}
