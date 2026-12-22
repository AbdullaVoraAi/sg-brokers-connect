import crypto from "node:crypto";

const BREEZE_LOGIN_URL = "https://api.icicidirect.com/apiuser/login";
const BREEZE_API_BASE = "https://api.icicidirect.com/breezeapi/api/v1";

export interface IciciCustomerDetails {
  session_token?: string;
  idirect_userid?: string;
  idirect_user_name?: string;
  idirect_ORD_TYP?: string;
  idirect_lastlogin_time?: string;
  exg_trade_date?: Record<string, string>;
  exg_status?: Record<string, string>;
  segments_allowed?: Record<string, string>;
}

export interface IciciFunds {
  bank_account?: string;
  total_bank_balance?: number | string;
  allocated_equity?: number | string;
  allocated_fno?: number | string;
  allocated_commodity?: number | string;
  allocated_currency?: number | string;
  block_by_trade_equity?: number | string;
  block_by_trade_fno?: number | string;
  block_by_trade_balance?: number | string;
  unallocated_balance?: number | string;
}

interface BreezeEnvelope<T> {
  Status?: number;
  Success?: T | null;
  Error?: string | null;
}

export function buildIciciLoginUrl(apiKey: string): string {
  const encodedKey = encodeURIComponent(apiKey.trim());
  return `${BREEZE_LOGIN_URL}?api_key=${encodedKey}`;
}

function getBreezeTimestamp(): string {
  return `${new Date().toISOString().slice(0, 19)}.000Z`;
}

function buildBreezeHeaders(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  bodyString?: string;
}): Record<string, string> {
  const timestamp = getBreezeTimestamp();
  const payload = params.bodyString ?? "";
  const checksum = crypto
    .createHash("sha256")
    .update(`${timestamp}${payload}${params.apiSecret.trim()}`)
    .digest("hex");

  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-AppKey": params.apiKey.trim(),
    "X-SessionToken": params.sessionToken.trim(),
    "X-Timestamp": timestamp,
    "X-Checksum": `token ${checksum}`,
  };
}

/**
 * Exchanges the API_Session value from ICICI login redirect for a Breeze session_token
 * and returns customer profile details.
 */
export async function iciciGetCustomerDetails(params: {
  apiKey: string;
  apiSession: string;
}): Promise<IciciCustomerDetails> {
  const res = await fetch(`${BREEZE_API_BASE}/customerdetails`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    // Breeze customerdetails accepts JSON body on GET in its REST spec
    body: JSON.stringify({
      SessionToken: params.apiSession.trim(),
      AppKey: params.apiKey.trim(),
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciCustomerDetails>;
  if (!res.ok || json.Error || !json.Success) {
    throw new Error(
      json.Error || `ICICI customerdetails failed (${res.status}).`,
    );
  }

  return json.Success;
}

export async function iciciGetFunds(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
}): Promise<IciciFunds> {
  const bodyString = "{}";
  const res = await fetch(`${BREEZE_API_BASE}/funds`, {
    method: "GET",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciFunds>;
  if (!res.ok || json.Error || !json.Success) {
    throw new Error(json.Error || `ICICI funds request failed (${res.status}).`);
  }

  return json.Success;
}

export interface IciciPlaceOrderPayload {
  stock_code: string;
  exchange_code: "NSE" | "BSE" | "NFO" | "BFO" | "MCX";
  product: "cash" | "margin" | "futures" | "options" | "btst" | "mtf";
  action: "buy" | "sell";
  order_type: "limit" | "market" | "stoploss";
  stoploss?: string;
  quantity: string;
  price: string;
  validity: "day" | "ioc" | "vtc";
  disclosed_quantity?: string;
  user_remark?: string;
}

export interface IciciModifyOrderPayload {
  order_id: string;
  exchange_code: "NSE" | "BSE" | "NFO" | "BFO" | "MCX";
  order_type?: "limit" | "market" | "stoploss";
  stoploss?: string;
  quantity?: string;
  price?: string;
  validity?: "day" | "ioc" | "vtc";
  disclosed_quantity?: string;
}

export interface IciciOrderResponse {
  order_id?: string;
  message?: string;
}

export interface IciciOrderBookItem {
  order_id: string;
  exchange_order_id?: string;
  exchange_code?: string;
  stock_code?: string;
  product_type?: string;
  action?: string;
  order_type?: string;
  stoploss?: string | number;
  quantity?: string | number;
  price?: string | number;
  average_price?: string | number;
  pending_quantity?: string | number;
  validity?: string;
  status?: string;
  order_datetime?: string;
  exchange_ack_date?: string;
  user_remark?: string;
  text?: string;
}

export interface IciciTradeBookItem {
  order_id?: string;
  stock_code?: string;
  action?: string;
  quantity?: string | number;
  average_cost?: string | number;
  exchange_code?: string;
  trade_date?: string;
  product_type?: string;
}

export async function iciciPlaceOrder(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  payload: IciciPlaceOrderPayload;
}): Promise<IciciOrderResponse> {
  const bodyString = JSON.stringify(params.payload);
  const res = await fetch(`${BREEZE_API_BASE}/order`, {
    method: "POST",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciOrderResponse>;
  if (!res.ok || json.Error || !json.Success) {
    throw new Error(json.Error || `ICICI place order failed (${res.status}).`);
  }

  return json.Success;
}

export async function iciciModifyOrder(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  payload: IciciModifyOrderPayload;
}): Promise<IciciOrderResponse> {
  const bodyString = JSON.stringify(params.payload);
  const res = await fetch(`${BREEZE_API_BASE}/order`, {
    method: "PUT",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciOrderResponse>;
  if (!res.ok || json.Error || !json.Success) {
    throw new Error(json.Error || `ICICI modify order failed (${res.status}).`);
  }

  return json.Success;
}

export async function iciciCancelOrder(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  orderId: string;
  exchangeCode?: string;
}): Promise<IciciOrderResponse> {
  const bodyString = JSON.stringify({
    exchange_code: params.exchangeCode || "NSE",
    order_id: params.orderId,
  });
  const res = await fetch(`${BREEZE_API_BASE}/order`, {
    method: "DELETE",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciOrderResponse>;
  if (!res.ok || json.Error || !json.Success) {
    throw new Error(json.Error || `ICICI cancel order failed (${res.status}).`);
  }

  return json.Success;
}

function getTodayIsoRange(): { from_date: string; to_date: string } {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return {
    from_date: `${y}-${m}-${d}T00:00:00.000Z`,
    to_date: `${y}-${m}-${d}T23:59:59.000Z`,
  };
}

export async function iciciGetOrderList(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  exchangeCode?: string;
}): Promise<IciciOrderBookItem[]> {
  const { from_date, to_date } = getTodayIsoRange();
  const bodyString = JSON.stringify({
    exchange_code: params.exchangeCode || "NSE",
    from_date,
    to_date,
  });

  const res = await fetch(`${BREEZE_API_BASE}/order`, {
    method: "GET",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciOrderBookItem[]>;
  if (!res.ok || json.Error) {
    throw new Error(json.Error || `ICICI order list failed (${res.status}).`);
  }

  return Array.isArray(json.Success) ? json.Success : [];
}

export async function iciciGetOrderDetail(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  orderId: string;
  exchangeCode?: string;
}): Promise<IciciOrderBookItem[]> {
  const bodyString = JSON.stringify({
    exchange_code: params.exchangeCode || "NSE",
    order_id: params.orderId,
  });

  const res = await fetch(`${BREEZE_API_BASE}/order`, {
    method: "GET",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciOrderBookItem[]>;
  if (!res.ok || json.Error) {
    throw new Error(json.Error || `ICICI order detail failed (${res.status}).`);
  }

  return Array.isArray(json.Success) ? json.Success : [];
}

export async function iciciGetTradeList(params: {
  apiKey: string;
  apiSecret: string;
  sessionToken: string;
  exchangeCode?: string;
}): Promise<IciciTradeBookItem[]> {
  const { from_date, to_date } = getTodayIsoRange();
  const bodyString = JSON.stringify({
    exchange_code: params.exchangeCode || "NSE",
    from_date,
    to_date,
  });

  const res = await fetch(`${BREEZE_API_BASE}/trades`, {
    method: "GET",
    headers: buildBreezeHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      sessionToken: params.sessionToken,
      bodyString,
    }),
    body: bodyString,
    cache: "no-store",
  });

  const json = (await res.json()) as BreezeEnvelope<IciciTradeBookItem[]>;
  if (!res.ok || json.Error) {
    throw new Error(json.Error || `ICICI trade list failed (${res.status}).`);
  }

  return Array.isArray(json.Success) ? json.Success : [];
}
