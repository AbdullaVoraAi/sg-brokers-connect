import crypto from "node:crypto";
import os from "node:os";
import { generateSync } from "otplib";

const MOTILAL_BASE_URL = "https://openapi.motilaloswal.com";

export interface MotilalProfile {
  name?: string;
  clientcode?: string;
  email?: string;
  mobileno?: string;
  exchanges?: string[] | string;
  products?: string[] | string;
  [key: string]: unknown;
}

export interface MotilalMarginSummaryItem {
  srno?: number;
  particulars?: string;
  amount?: number | string;
  [key: string]: unknown;
}

export interface MotilalMarginSummary {
  data?: MotilalMarginSummaryItem[];
  [key: string]: unknown;
}

interface MotilalEnvelope {
  status?: string;
  message?: string;
  errorcode?: string;
  AuthToken?: string;
  isAuthTokenVerified?: string;
  data?: unknown;
}

function getLocalNetworkMeta(): { localIp: string; macAddress: string } {
  let localIp = "127.0.0.1";
  let macAddress = "00:00:00:00:00:00";

  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === "IPv4" && !info.internal) {
        localIp = info.address;
        if (info.mac && info.mac !== "00:00:00:00:00:00") {
          macAddress = info.mac;
        }
        break;
      }
    }
    if (localIp !== "127.0.0.1") break;
  }

  return { localIp, macAddress };
}

function buildMotilalHeaders(params: {
  apiKey: string;
  apiSecret?: string;
  userid?: string;
  authToken?: string;
}): Record<string, string> {
  const { localIp, macAddress } = getLocalNetworkMeta();
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": "MOSL/V.1.1.0",
    apikey: params.apiKey.trim(),
    ...(params.apiSecret ? { apisecretkey: params.apiSecret.trim() } : {}),
    ClientLocalIp: localIp,
    ClientPublicIp: localIp,
    MacAddress: macAddress,
    SourceId: "WEB",
    vendorinfo: params.userid?.trim().toUpperCase() || "",
    osname: "Windows",
    osversion: "10",
    devicemodel: "Web",
    manufacturer: "Browser",
    productname: "SGOrderPlace",
    productversion: "1.0",
    browsername: "Chrome",
    browserversion: "120",
    ...(params.authToken ? { Authorization: params.authToken.trim() } : {}),
  };
}

function hashMotilalPassword(password: string, apiKey: string): string {
  return crypto
    .createHash("sha256")
    .update(`${password}${apiKey.trim()}`)
    .digest("hex");
}

function generateMotilalTotp(totpOrSecret: string): string {
  const trimmed = totpOrSecret.trim();
  if (/^\d{6}$/.test(trimmed)) {
    return trimmed;
  }
  const normalized = trimmed.replace(/[\s-]+/g, "").toUpperCase();
  if (!normalized) {
    throw new Error("Motilal Oswal TOTP Secret Key is required.");
  }
  return generateSync({ secret: normalized });
}

/** POST /rest/login/v7/authdirectapi */
export async function motilalDirectLogin(params: {
  userid: string;
  password: string;
  twoFA: string;
  apiKey: string;
  apiSecret: string;
  totpOrSecret: string;
}): Promise<string> {
  const totp = generateMotilalTotp(params.totpOrSecret);
  const hashedPassword = hashMotilalPassword(params.password, params.apiKey);

  const res = await fetch(`${MOTILAL_BASE_URL}/rest/login/v7/authdirectapi`, {
    method: "POST",
    headers: buildMotilalHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      userid: params.userid,
    }),
    body: JSON.stringify({
      userid: params.userid.trim().toUpperCase(),
      password: hashedPassword,
      "2FA": params.twoFA.trim(),
      totp,
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS" || !json.AuthToken) {
    throw new Error(
      json.message ||
        `Motilal Oswal login failed (${json.errorcode || res.status}).`,
    );
  }
  return json.AuthToken;
}

/** POST /rest/login/v5/getprofile */
export async function motilalGetProfile(params: {
  apiKey: string;
  apiSecret?: string;
  userid: string;
  authToken: string;
}): Promise<MotilalProfile> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/login/v5/getprofile`, {
    method: "POST",
    headers: buildMotilalHeaders({
      apiKey: params.apiKey,
      apiSecret: params.apiSecret,
      userid: params.userid,
      authToken: params.authToken,
    }),
    body: JSON.stringify({}),
    cache: "no-store",
  });

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      json.message ||
        `Motilal Oswal profile failed (${json.errorcode || res.status}).`,
    );
  }

  return (json.data as MotilalProfile) ?? {};
}

/** POST /rest/report/v3/getreportmarginsummary */
export async function motilalGetMarginSummary(params: {
  apiKey: string;
  apiSecret?: string;
  userid: string;
  authToken: string;
}): Promise<MotilalMarginSummaryItem[]> {
  const res = await fetch(
    `${MOTILAL_BASE_URL}/rest/report/v3/getreportmarginsummary`,
    {
      method: "POST",
      headers: buildMotilalHeaders({
        apiKey: params.apiKey,
        apiSecret: params.apiSecret,
        userid: params.userid,
        authToken: params.authToken,
      }),
      body: JSON.stringify({}),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      json.message ||
        `Motilal Oswal margin summary failed (${json.errorcode || res.status}).`,
    );
  }

  return Array.isArray(json.data) ? (json.data as MotilalMarginSummaryItem[]) : [];
}

export function extractMotilalAvailableBalance(
  summary?: MotilalMarginSummaryItem[] | null,
): number | null {
  if (!Array.isArray(summary) || summary.length === 0) return null;
  const preferred =
    summary.find((i) => /total available margin/i.test(String(i.particulars ?? ""))) ??
    summary.find((i) => /available/i.test(String(i.particulars ?? ""))) ??
    summary.find((i) => /net cash|clear/i.test(String(i.particulars ?? "")));

  const raw = preferred?.amount;
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export interface MotilalAuthParams {
  apiKey: string;
  apiSecret?: string;
  userid: string;
  authToken: string;
}

export interface MotilalPlaceOrderPayload {
  clientcode?: string;
  exchange: "NSE" | "BSE" | "NSEFO" | "MCX" | "NSECD";
  symboltoken: number;
  buyorsell: "BUY" | "SELL";
  ordertype: "LIMIT" | "MARKET" | "STOPLOSS";
  producttype: "Normal" | "Delivery" | "Value Plus" | "MTF";
  orderduration: "DAY" | "IOC" | "GTD" | "GTC";
  price: number;
  triggerprice?: number;
  quantityinlot: number;
  disclosedquantity?: number;
  amoorder?: "Y" | "N";
  algoid?: string;
  tag?: string;
}

export interface MotilalModifyOrderPayload {
  clientcode?: string;
  uniqueorderid: string;
  newordertype: "LIMIT" | "MARKET" | "STOPLOSS";
  neworderduration: "DAY" | "IOC" | "GTD" | "GTC";
  newprice: number;
  newtriggerprice?: number;
  quantityinlot?: number;
}

export interface MotilalOrderBookItem {
  uniqueorderid?: string;
  orderid?: string;
  exchangeorderid?: string;
  exchange?: string;
  symbol?: string;
  symboltoken?: string | number;
  buyorsell?: string;
  ordertype?: string;
  producttype?: string;
  orderduration?: string;
  orderqty?: number;
  filledqty?: number;
  price?: number;
  averageprice?: number;
  triggerprice?: number;
  orderstatus?: string;
  error?: string;
  recordinserttime?: string;
}

export interface MotilalTradeBookItem {
  orderid?: string;
  uniqueorderid?: string;
  tradeid?: string;
  exchange?: string;
  symbol?: string;
  buyorsell?: string;
  tradeqty?: number;
  tradeprice?: number;
  tradetime?: string;
}

/** POST /rest/trans/v2/placeorder */
export async function motilalPlaceOrder(
  auth: MotilalAuthParams,
  payload: MotilalPlaceOrderPayload,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/trans/v2/placeorder`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      (typeof json.message === "string" && json.message) ||
        `Motilal Oswal place order failed (${String(json.errorcode ?? res.status)}).`,
    );
  }
  return json;
}

/** POST /rest/trans/v5/modifyorder */
export async function motilalModifyOrder(
  auth: MotilalAuthParams,
  payload: MotilalModifyOrderPayload,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/trans/v5/modifyorder`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      (typeof json.message === "string" && json.message) ||
        `Motilal Oswal modify order failed (${String(json.errorcode ?? res.status)}).`,
    );
  }
  return json;
}

/** POST /rest/trans/v5/cancelorder */
export async function motilalCancelOrder(
  auth: MotilalAuthParams,
  uniqueorderid: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/trans/v5/cancelorder`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify({
      clientcode: "",
      uniqueorderid: uniqueorderid.trim(),
    }),
    cache: "no-store",
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      (typeof json.message === "string" && json.message) ||
        `Motilal Oswal cancel order failed (${String(json.errorcode ?? res.status)}).`,
    );
  }
  return json;
}

/** POST /rest/book/v5/getorderbook */
export async function motilalGetOrderBook(
  auth: MotilalAuthParams,
): Promise<MotilalOrderBookItem[]> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/book/v5/getorderbook`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify({}),
    cache: "no-store",
  });

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      json.message ||
        `Motilal Oswal order book failed (${json.errorcode || res.status}).`,
    );
  }
  return Array.isArray(json.data) ? (json.data as MotilalOrderBookItem[]) : [];
}

/** POST /rest/book/v4/gettradebook */
export async function motilalGetTradeBook(
  auth: MotilalAuthParams,
): Promise<MotilalTradeBookItem[]> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/book/v4/gettradebook`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify({}),
    cache: "no-store",
  });

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      json.message ||
        `Motilal Oswal trade book failed (${json.errorcode || res.status}).`,
    );
  }
  return Array.isArray(json.data) ? (json.data as MotilalTradeBookItem[]) : [];
}

/** POST /rest/book/v4/getposition */
export async function motilalGetPositions(
  auth: MotilalAuthParams,
): Promise<unknown[]> {
  const res = await fetch(`${MOTILAL_BASE_URL}/rest/book/v4/getposition`, {
    method: "POST",
    headers: buildMotilalHeaders(auth),
    body: JSON.stringify({}),
    cache: "no-store",
  });

  const json = (await res.json()) as MotilalEnvelope;
  if (!res.ok || json.status !== "SUCCESS") {
    throw new Error(
      json.message ||
        `Motilal Oswal positions failed (${json.errorcode || res.status}).`,
    );
  }
  return Array.isArray(json.data) ? json.data : [];
}
