import { generateSync } from "otplib";

const DHAN_AUTH_URL = "https://auth.dhan.co/app/generateAccessToken";
const DHAN_PROFILE_URL = "https://api.dhan.co/v2/profile";
const DHAN_FUNDLIMIT_URL = "https://api.dhan.co/v2/fundlimit";
const DHAN_ORDERS_URL = "https://api.dhan.co/v2/orders";
const DHAN_TRADES_URL = "https://api.dhan.co/v2/trades";

export interface DhanAccessSession {
  dhanClientId: string;
  dhanClientName?: string;
  dhanClientUcc?: string;
  givenPowerOfAttorney?: boolean;
  accessToken: string;
  expiryTime?: string;
}

export type DhanProfile = Record<string, unknown>;

export interface DhanFundLimit {
  dhanClientId?: string;
  availabelBalance?: number;
  availableBalance?: number;
  sodLimit?: number;
  collateralAmount?: number;
  receiveableAmount?: number;
  utilizedAmount?: number;
  blockedPayoutAmount?: number;
  withdrawableBalance?: number;
}

export type DhanTransactionType = "BUY" | "SELL";
export type DhanExchangeSegment =
  | "NSE_EQ"
  | "NSE_FNO"
  | "NSE_CURRENCY"
  | "BSE_EQ"
  | "BSE_FNO"
  | "BSE_CURRENCY"
  | "MCX_COMM";
export type DhanProductType = "CNC" | "INTRADAY" | "MARGIN" | "MTF";
export type DhanOrderType =
  | "LIMIT"
  | "MARKET"
  | "STOP_LOSS"
  | "STOP_LOSS_MARKET";
export type DhanValidity = "DAY" | "IOC";

export interface DhanPlaceOrderPayload {
  dhanClientId: string;
  correlationId?: string;
  transactionType: DhanTransactionType;
  exchangeSegment: DhanExchangeSegment;
  productType: DhanProductType;
  orderType: DhanOrderType;
  validity: DhanValidity;
  securityId: string;
  quantity: number;
  disclosedQuantity?: number;
  price?: number;
  triggerPrice?: number;
  afterMarketOrder?: boolean;
}

export interface DhanModifyOrderPayload {
  dhanClientId: string;
  orderId: string;
  orderType: DhanOrderType;
  legName?: "ENTRY_LEG" | "TARGET_LEG" | "STOP_LOSS_LEG";
  quantity: number;
  price?: number;
  disclosedQuantity?: number;
  triggerPrice?: number;
  validity: DhanValidity;
}

export interface DhanOrderResponse {
  orderId?: string;
  orderStatus?: string;
}

export interface DhanOrderBookItem {
  dhanClientId?: string;
  orderId: string;
  exchangeOrderId?: string;
  correlationId?: string;
  orderStatus?: string;
  transactionType?: DhanTransactionType;
  exchangeSegment?: DhanExchangeSegment;
  productType?: DhanProductType;
  orderType?: DhanOrderType;
  validity?: DhanValidity;
  tradingSymbol?: string;
  securityId?: string;
  quantity?: number;
  disclosedQuantity?: number;
  price?: number;
  triggerPrice?: number;
  afterMarketOrder?: boolean;
  filledQty?: number;
  remainingQuantity?: number;
  averageTradedPrice?: number;
  omsErrorCode?: string;
  omsErrorDescription?: string;
  createTime?: string;
  updateTime?: string;
  exchangeTime?: string;
}

export interface DhanTradeBookItem {
  dhanClientId?: string;
  orderId?: string;
  exchangeOrderId?: string;
  exchangeTradeId?: string;
  transactionType?: DhanTransactionType;
  exchangeSegment?: DhanExchangeSegment;
  productType?: DhanProductType;
  orderType?: DhanOrderType;
  tradingSymbol?: string;
  securityId?: string;
  tradedQuantity?: number;
  tradedPrice?: number;
  createTime?: string;
  updateTime?: string;
  exchangeTime?: string;
}

interface DhanErrorPayload {
  message?: string;
  errorMessage?: string;
  error?: string;
  errorCode?: string;
}

function generateDhanTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }

  const normalizedSecret = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalizedSecret) {
    throw new Error("Dhan TOTP Secret Key is required.");
  }

  return generateSync({ secret: normalizedSecret });
}

function buildDhanHeaders(accessToken: string): Record<string, string> {
  return {
    "access-token": accessToken.trim(),
    Accept: "application/json",
  };
}

export async function dhanGenerateAccessToken(params: {
  dhanClientId: string;
  pin: string;
  totpOrSecret: string;
}): Promise<DhanAccessSession> {
  const dhanClientId = params.dhanClientId.trim();
  const pin = params.pin.trim();
  const totp = generateDhanTotp(params.totpOrSecret);

  const url = new URL(DHAN_AUTH_URL);
  url.searchParams.set("dhanClientId", dhanClientId);
  url.searchParams.set("pin", pin);
  url.searchParams.set("totp", totp);

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const json = (await res.json()) as DhanAccessSession & DhanErrorPayload;
  if (!res.ok || !json.accessToken) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan access token request failed (${res.status}).`,
    );
  }

  return {
    dhanClientId: json.dhanClientId || dhanClientId,
    dhanClientName: json.dhanClientName,
    dhanClientUcc: json.dhanClientUcc,
    givenPowerOfAttorney: json.givenPowerOfAttorney,
    accessToken: json.accessToken,
    expiryTime: json.expiryTime,
  };
}

export async function dhanFetchProfile(
  accessToken: string,
): Promise<DhanProfile> {
  const res = await fetch(DHAN_PROFILE_URL, {
    method: "GET",
    headers: buildDhanHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as DhanProfile & DhanErrorPayload;
  if (!res.ok) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan profile request failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanFetchFundLimit(
  accessToken: string,
): Promise<DhanFundLimit> {
  const res = await fetch(DHAN_FUNDLIMIT_URL, {
    method: "GET",
    headers: buildDhanHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as DhanFundLimit & DhanErrorPayload;
  if (!res.ok) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan fund limit request failed (${res.status}).`,
    );
  }

  return json;
}

function buildDhanJsonHeaders(accessToken: string): Record<string, string> {
  return {
    ...buildDhanHeaders(accessToken),
    "Content-Type": "application/json",
  };
}

export async function dhanPlaceOrder(
  accessToken: string,
  payload: DhanPlaceOrderPayload,
): Promise<DhanOrderResponse> {
  const res = await fetch(DHAN_ORDERS_URL, {
    method: "POST",
    headers: buildDhanJsonHeaders(accessToken),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as DhanOrderResponse & DhanErrorPayload;
  if (!res.ok || !json.orderId) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan order placement failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanModifyOrder(
  accessToken: string,
  orderId: string,
  payload: DhanModifyOrderPayload,
): Promise<DhanOrderResponse> {
  const res = await fetch(
    `${DHAN_ORDERS_URL}/${encodeURIComponent(orderId)}`,
    {
      method: "PUT",
      headers: buildDhanJsonHeaders(accessToken),
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as DhanOrderResponse & DhanErrorPayload;
  if (!res.ok) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan order modify failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanCancelOrder(
  accessToken: string,
  orderId: string,
): Promise<DhanOrderResponse> {
  const res = await fetch(
    `${DHAN_ORDERS_URL}/${encodeURIComponent(orderId)}`,
    {
      method: "DELETE",
      headers: buildDhanHeaders(accessToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as DhanOrderResponse & DhanErrorPayload;
  if (!res.ok) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan order cancel failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanGetOrders(
  accessToken: string,
): Promise<DhanOrderBookItem[]> {
  const res = await fetch(DHAN_ORDERS_URL, {
    method: "GET",
    headers: buildDhanHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as DhanOrderBookItem[] | DhanErrorPayload;
  if (!res.ok || !Array.isArray(json)) {
    const err = json as DhanErrorPayload;
    throw new Error(
      err.errorMessage ||
        err.message ||
        err.error ||
        `Dhan order book request failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanGetOrderById(
  accessToken: string,
  orderId: string,
): Promise<DhanOrderBookItem> {
  const res = await fetch(
    `${DHAN_ORDERS_URL}/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: buildDhanHeaders(accessToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as DhanOrderBookItem & DhanErrorPayload;
  if (!res.ok) {
    throw new Error(
      json.errorMessage ||
        json.message ||
        json.error ||
        `Dhan order detail request failed (${res.status}).`,
    );
  }

  return json;
}

export async function dhanGetTrades(
  accessToken: string,
): Promise<DhanTradeBookItem[]> {
  const res = await fetch(DHAN_TRADES_URL, {
    method: "GET",
    headers: buildDhanHeaders(accessToken),
    cache: "no-store",
  });

  const json = (await res.json()) as DhanTradeBookItem[] | DhanErrorPayload;
  if (!res.ok || !Array.isArray(json)) {
    const err = json as DhanErrorPayload;
    throw new Error(
      err.errorMessage ||
        err.message ||
        err.error ||
        `Dhan trade book request failed (${res.status}).`,
    );
  }

  return json;
}
