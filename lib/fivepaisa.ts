import { generateSync } from "otplib";

const FIVEPAISA_BASE_URL = "https://Openapi.5paisa.com/VendorsAPI/Service1.svc";

export interface FivePaisaSession {
  accessToken: string;
  clientCode?: string;
  clientName?: string;
  requestToken?: string;
}

export interface FivePaisaEquityMargin {
  NetAvailableMargin?: number;
  Cash?: number;
  ClearCash?: number;
  Collateral?: number;
  MarginUtilized?: number;
  GrossAvailableMargin?: number;
  AvailableMargin?: number;
  [key: string]: unknown;
}

export interface FivePaisaMarginResponse {
  EquityMargin?: FivePaisaEquityMargin[];
  Message?: string;
  Status?: number;
  [key: string]: unknown;
}

interface FivePaisaEnvelope<T> {
  head?: {
    status?: string;
    statusDescription?: string;
    [key: string]: unknown;
  };
  body?: T & {
    Message?: string;
    Status?: number;
  };
}

function generateFivePaisaTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }

  const normalizedSecret = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalizedSecret) {
    throw new Error("5paisa TOTP Secret Key is required.");
  }

  return generateSync({ secret: normalizedSecret });
}

function extractFivePaisaError(
  json: FivePaisaEnvelope<Record<string, unknown>>,
  fallback: string,
): string {
  return (
    json.body?.Message ||
    (typeof json.head?.statusDescription === "string"
      ? json.head.statusDescription
      : "") ||
    fallback
  );
}

/** Step 1: TOTPLogin -> RequestToken */
export async function fivePaisaTotpLogin(params: {
  userKey: string;
  clientCode: string;
  totpOrSecret: string;
  pin: string;
}): Promise<string> {
  const totp = generateFivePaisaTotp(params.totpOrSecret);

  const res = await fetch(`${FIVEPAISA_BASE_URL}/TOTPLogin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      head: { Key: params.userKey.trim() },
      body: {
        Email_ID: params.clientCode.trim(),
        TOTP: totp,
        PIN: params.pin.trim(),
      },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<{
    RequestToken?: string;
    Message?: string;
    Status?: number;
  }>;

  const requestToken = json.body?.RequestToken;
  if (!res.ok || !requestToken) {
    throw new Error(
      extractFivePaisaError(json, `5paisa TOTP login failed (${res.status}).`),
    );
  }

  return requestToken;
}

/** Step 2: GetAccessToken -> AccessToken */
export async function fivePaisaGetAccessToken(params: {
  userKey: string;
  requestToken: string;
  encryptionKey: string;
  userId: string;
}): Promise<FivePaisaSession> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/GetAccessToken`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      head: { Key: params.userKey.trim() },
      body: {
        RequestToken: params.requestToken.trim(),
        EncryKey: params.encryptionKey.trim(),
        UserId: params.userId.trim(),
      },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<{
    AccessToken?: string;
    ClientCode?: string;
    ClientName?: string;
    Message?: string;
    Status?: number;
  }>;

  const accessToken = json.body?.AccessToken;
  if (!res.ok || !accessToken) {
    throw new Error(
      extractFivePaisaError(
        json,
        `5paisa GetAccessToken failed (${res.status}).`,
      ),
    );
  }

  return {
    accessToken,
    clientCode: json.body?.ClientCode,
    clientName: json.body?.ClientName,
    requestToken: params.requestToken,
  };
}

/** Full 2-step 5paisa login: TOTPLogin -> GetAccessToken */
export async function fivePaisaFullLogin(params: {
  userKey: string;
  encryptionKey: string;
  userId: string;
  clientCode: string;
  totpOrSecret: string;
  pin: string;
}): Promise<FivePaisaSession> {
  const requestToken = await fivePaisaTotpLogin({
    userKey: params.userKey,
    clientCode: params.clientCode,
    totpOrSecret: params.totpOrSecret,
    pin: params.pin,
  });

  return fivePaisaGetAccessToken({
    userKey: params.userKey,
    requestToken,
    encryptionKey: params.encryptionKey,
    userId: params.userId,
  });
}

/** V4/Margin -> Live available balance & margin */
export async function fivePaisaGetMargin(params: {
  userKey: string;
  accessToken: string;
  clientCode: string;
}): Promise<FivePaisaMarginResponse> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V4/Margin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `bearer ${params.accessToken.trim()}`,
    },
    body: JSON.stringify({
      head: { key: params.userKey.trim() },
      body: { ClientCode: params.clientCode.trim() },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<FivePaisaMarginResponse>;
  if (!res.ok || !json.body) {
    throw new Error(
      extractFivePaisaError(json, `5paisa margin fetch failed (${res.status}).`),
    );
  }

  return json.body;
}

export interface FivePaisaAuthParams {
  userKey: string;
  accessToken: string;
  clientCode: string;
}

function buildFivePaisaAuthHeaders(accessToken: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `bearer ${accessToken.trim()}`,
  };
}

export interface FivePaisaPlaceOrderBody {
  OrderType: "B" | "S";
  Exchange: "N" | "B" | "M";
  ExchangeType: "C" | "D" | "U";
  ScripCode?: string;
  ScripData?: string;
  Price: number;
  Qty: number;
  StopLossPrice?: number;
  DisQty?: number;
  IsIntraday?: boolean;
  AHPlaced?: "Y" | "N";
  isMTF?: boolean;
  RemoteOrderID: string;
}

export interface FivePaisaPlaceOrderResult {
  BrokerOrderID?: number;
  Exch?: string;
  ExchOrderID?: string;
  ExchType?: string;
  Status?: number;
  Message?: string;
  Time?: string;
  [key: string]: unknown;
}

export interface FivePaisaModifyOrderBody {
  ExchangeOrderID: string;
  Price?: number;
  Qty?: number;
  StopLossPrice?: number;
  DisQty?: number;
}

export interface FivePaisaOrderBookItem {
  AveragePrice?: string | number;
  BrokerOrderId?: number | string;
  BuySell?: "B" | "S" | string;
  Exch?: "N" | "B" | "M" | string;
  ExchOrderID?: string;
  ExchType?: string;
  PendingQty?: number;
  Qty?: number;
  Rate?: number | string;
  SLTriggerRate?: number | string;
  ScripCode?: number | string;
  ScripName?: string;
  OrderStatus?: string;
  Status?: string;
  Reason?: string;
  RemoteOrderID?: string;
  DelvIntra?: string;
  OrderDateTime?: string;
}

export interface FivePaisaTradeBookItem {
  BuySell?: string;
  Exch?: string;
  ExchOrderID?: string;
  ExchangeTradeID?: string;
  Qty?: number;
  Rate?: number;
  RemoteOrderID?: string;
  ScripCode?: number | string;
  ScripName?: string;
}

/** 1. POST /V1/PlaceOrderRequest */
export async function fivePaisaPlaceOrder(
  auth: FivePaisaAuthParams,
  body: FivePaisaPlaceOrderBody,
): Promise<FivePaisaPlaceOrderResult> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V1/PlaceOrderRequest`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body,
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<FivePaisaPlaceOrderResult>;
  if (!res.ok || !json.body || (json.body.Status !== undefined && json.body.Status !== 0)) {
    throw new Error(
      extractFivePaisaError(json, `5paisa place order failed (${res.status}).`),
    );
  }
  return json.body;
}

/** 2. POST /V1/ModifyOrderRequest */
export async function fivePaisaModifyOrder(
  auth: FivePaisaAuthParams,
  body: FivePaisaModifyOrderBody,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V1/ModifyOrderRequest`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body,
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<Record<string, unknown>>;
  if (!res.ok || (json.head?.status && json.head.status !== "0")) {
    throw new Error(
      extractFivePaisaError(json, `5paisa modify order failed (${res.status}).`),
    );
  }
  return json.body ?? {};
}

/** 3. POST /V1/CancelOrderRequest */
export async function fivePaisaCancelOrder(
  auth: FivePaisaAuthParams,
  exchOrderId: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V1/CancelOrderRequest`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body: { ExchOrderID: exchOrderId.trim() },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<Record<string, unknown>>;
  if (!res.ok || (json.body?.Status !== undefined && json.body.Status !== 0)) {
    throw new Error(
      extractFivePaisaError(json, `5paisa cancel order failed (${res.status}).`),
    );
  }
  return json.body ?? {};
}

/** 4. POST /V3/OrderBook */
export async function fivePaisaGetOrderBook(
  auth: FivePaisaAuthParams,
): Promise<FivePaisaOrderBookItem[]> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V3/OrderBook`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body: { ClientCode: auth.clientCode.trim() },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<{
    OrderBookDetail?: FivePaisaOrderBookItem[];
  }>;
  if (!res.ok || (json.body?.Status !== undefined && json.body.Status !== 0)) {
    throw new Error(
      extractFivePaisaError(json, `5paisa order book failed (${res.status}).`),
    );
  }
  return Array.isArray(json.body?.OrderBookDetail)
    ? json.body.OrderBookDetail
    : [];
}

/** 5. POST /V2/OrderStatus */
export async function fivePaisaGetOrderStatus(
  auth: FivePaisaAuthParams,
  params: { remoteOrderId: string; exch?: "N" | "B" | "M" },
): Promise<unknown> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V2/OrderStatus`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body: {
        ClientCode: auth.clientCode.trim(),
        OrdStatusReqList: [
          {
            Exch: params.exch || "N",
            RemoteOrderID: params.remoteOrderId.trim(),
          },
        ],
      },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<{
    OrdStatusResLst?: unknown[];
  }>;
  if (!res.ok || (json.body?.Status !== undefined && json.body.Status !== 0)) {
    throw new Error(
      extractFivePaisaError(json, `5paisa order status failed (${res.status}).`),
    );
  }
  return json.body?.OrdStatusResLst ?? json.body ?? {};
}

/** 6. POST /V1/TradeBook */
export async function fivePaisaGetTradeBook(
  auth: FivePaisaAuthParams,
): Promise<FivePaisaTradeBookItem[]> {
  const res = await fetch(`${FIVEPAISA_BASE_URL}/V1/TradeBook`, {
    method: "POST",
    headers: buildFivePaisaAuthHeaders(auth.accessToken),
    body: JSON.stringify({
      head: { key: auth.userKey.trim() },
      body: { ClientCode: auth.clientCode.trim() },
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as FivePaisaEnvelope<{
    TradeBookDetail?: FivePaisaTradeBookItem[];
  }>;
  if (!res.ok || (json.body?.Status !== undefined && json.body.Status !== 0)) {
    throw new Error(
      extractFivePaisaError(json, `5paisa trade book failed (${res.status}).`),
    );
  }
  return Array.isArray(json.body?.TradeBookDetail)
    ? json.body.TradeBookDetail
    : [];
}
