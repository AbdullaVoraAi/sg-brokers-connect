import os from "node:os";
import { resolveTotpCode } from "./totp";

const ANGEL_BASE_URL = "https://apiconnect.angelone.in";

export interface AngelTokens {
  jwtToken: string;
  refreshToken: string;
  feedToken: string;
  state?: string;
}

export interface AngelProfile {
  clientcode: string;
  name: string;
  email: string;
  mobileno: string;
  exchanges: string[] | string;
  products: string[] | string;
  lastlogintime: string;
  brokerid: string;
}

export interface AngelRmsFunds {
  net: string;
  availablecash: string;
  availableintradaypayin?: string;
  availablelimitmargin?: string;
  collateral?: string;
}

interface AngelApiEnvelope<T> {
  status: boolean;
  message: string;
  errorcode?: string;
  data: T | null;
}

function getNetworkMetadata(): {
  localIp: string;
  publicIp: string;
  macAddress: string;
} {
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

  return {
    localIp,
    publicIp: localIp,
    macAddress,
  };
}

export function buildAngelHeaders(
  apiKey: string,
  jwtToken?: string,
): Record<string, string> {
  const { localIp, publicIp, macAddress } = getNetworkMetadata();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-UserType": "USER",
    "X-SourceID": "WEB",
    "X-ClientLocalIP": localIp,
    "X-ClientPublicIP": publicIp,
    "X-MACAddress": macAddress,
    "X-PrivateKey": apiKey,
  };

  if (jwtToken) {
    const cleanToken = jwtToken.replace(/^Bearer\s+/i, "").trim();
    headers.Authorization = `Bearer ${cleanToken}`;
  }

  return headers;
}

export async function angelLoginByPassword(params: {
  clientcode: string;
  password: string;
  totpSecret: string;
  apiKey: string;
}): Promise<AngelTokens> {
  const totp = resolveTotpCode(params.totpSecret);
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/auth/angelbroking/user/v1/loginByPassword`,
    {
      method: "POST",
      headers: buildAngelHeaders(params.apiKey),
      body: JSON.stringify({
        clientcode: params.clientcode.trim(),
        password: params.password,
        totp,
      }),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelTokens>;
  if (!res.ok || !json.status || !json.data?.jwtToken) {
    throw new Error(
      json.message ||
        `Angel One login failed (${json.errorcode ?? res.status}).`,
    );
  }

  return json.data;
}

export async function angelGenerateTokens(params: {
  apiKey: string;
  jwtToken: string;
  refreshToken: string;
}): Promise<AngelTokens> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/auth/angelbroking/jwt/v1/generateTokens`,
    {
      method: "POST",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      body: JSON.stringify({
        refreshToken: params.refreshToken,
      }),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelTokens>;
  if (!res.ok || !json.status || !json.data?.jwtToken) {
    const err = new Error(
      json.message ||
        `Angel One token refresh failed (${json.errorcode ?? res.status}).`,
    ) as Error & { errorcode?: string; endpoint?: string };
    err.errorcode = json.errorcode;
    err.endpoint = "generateTokens";
    throw err;
  }

  return json.data;
}

export async function angelGetProfile(params: {
  apiKey: string;
  jwtToken: string;
}): Promise<AngelProfile> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/secure/angelbroking/user/v1/getProfile`,
    {
      method: "GET",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelProfile>;
  if (!res.ok || !json.status || !json.data) {
    const err = new Error(
      json.message ||
        `Angel One getProfile failed (${json.errorcode ?? res.status}).`,
    ) as Error & { statusCode?: number; errorcode?: string };
    err.statusCode = res.status;
    err.errorcode = json.errorcode;
    throw err;
  }

  return json.data;
}

export async function angelGetRmsFunds(params: {
  apiKey: string;
  jwtToken: string;
}): Promise<AngelRmsFunds | null> {
  try {
    const res = await fetch(
      `${ANGEL_BASE_URL}/rest/secure/angelbroking/user/v1/getRMS`,
      {
        method: "GET",
        headers: buildAngelHeaders(params.apiKey, params.jwtToken),
        cache: "no-store",
      },
    );

    const json = (await res.json()) as AngelApiEnvelope<AngelRmsFunds>;
    if (!res.ok || !json.status || !json.data) {
      return null;
    }
    return json.data;
  } catch {
    return null;
  }
}

export interface AngelPlaceOrderPayload {
  variety: "NORMAL" | "STOPLOSS" | "ROBO";
  tradingsymbol: string;
  symboltoken: string;
  transactiontype: "BUY" | "SELL";
  exchange: "NSE" | "BSE" | "NFO" | "MCX" | "BFO";
  ordertype: "MARKET" | "LIMIT" | "STOPLOSS_LIMIT" | "STOPLOSS_MARKET";
  producttype: "DELIVERY" | "CARRYFORWARD" | "MARGIN" | "INTRADAY" | "BO";
  duration: "DAY" | "IOC";
  price: string;
  triggerprice?: string;
  squareoff: string;
  stoploss: string;
  quantity: string;
  scripconsent: "yes";
  ordertag?: string;
}

export interface AngelPlaceOrderResult {
  script?: string;
  orderid: string;
  uniqueorderid?: string;
}

interface AngelScripMatch {
  exchange: string;
  tradingsymbol: string;
  symboltoken: string;
}

export async function angelSearchScrip(params: {
  apiKey: string;
  jwtToken: string;
  exchange: string;
  searchscrip: string;
}): Promise<AngelScripMatch | null> {
  try {
    const res = await fetch(
      `${ANGEL_BASE_URL}/rest/secure/angelbroking/order/v1/searchScrip`,
      {
        method: "POST",
        headers: buildAngelHeaders(params.apiKey, params.jwtToken),
        body: JSON.stringify({
          exchange: params.exchange,
          searchscrip: params.searchscrip,
        }),
        cache: "no-store",
      },
    );
    const json = (await res.json()) as AngelApiEnvelope<AngelScripMatch[]>;
    if (!res.ok || !json.status || !Array.isArray(json.data) || json.data.length === 0) {
      return null;
    }
    const upper = params.searchscrip.trim().toUpperCase();
    return (
      json.data.find(
        (m) =>
          m.tradingsymbol.toUpperCase() === `${upper}-EQ` ||
          m.tradingsymbol.toUpperCase() === upper,
      ) ?? json.data[0]
    );
  } catch {
    return null;
  }
}

export async function angelPlaceOrder(params: {
  apiKey: string;
  jwtToken: string;
  payload: AngelPlaceOrderPayload;
}): Promise<AngelPlaceOrderResult> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/secure/angelbroking/order/v1/placeOrder`,
    {
      method: "POST",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      body: JSON.stringify(params.payload),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelPlaceOrderResult>;
  if (!res.ok || !json.status || !json.data?.orderid) {
    throw new Error(
      json.message ||
        `Angel One placeOrder failed (${json.errorcode ?? res.status}).`,
    );
  }

  return json.data;
}

export interface AngelOrderBookItem {
  variety?: string;
  ordertype?: string;
  producttype?: string;
  duration?: string;
  price?: number | string;
  triggerprice?: number | string;
  quantity?: number | string;
  disclosedquantity?: number | string;
  squareoff?: number | string;
  stoploss?: number | string;
  trailingstoploss?: number | string;
  tradingsymbol: string;
  transactiontype: "BUY" | "SELL" | string;
  exchange: string;
  symboltoken?: string | null;
  lotsize?: number | string;
  averageprice?: number | string;
  filledshares?: number | string;
  unfilledshares?: number | string;
  orderid: string | number;
  text?: string;
  status?: string;
  orderstatus?: string;
  updatetime?: string;
  exchtime?: string;
  exchorderupdatetime?: string;
  fillid?: string;
  filltime?: string;
  parentorderid?: string;
  uniqueorderid?: string;
  exchangeorderid?: string;
  ordertag?: string;
}

export interface AngelTradeBookItem {
  exchange: string;
  producttype: string;
  tradingsymbol: string;
  instrumenttype?: string;
  symbolgroup?: string;
  marketlot?: number | string;
  tradevalue: number | string;
  transactiontype: "BUY" | "SELL" | string;
  fillprice: number | string;
  fillsize: number | string;
  orderid: string | number;
  fillid: string | number;
  filltime: string;
}

export async function angelGetOrderBook(params: {
  apiKey: string;
  jwtToken: string;
}): Promise<AngelOrderBookItem[]> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/secure/angelbroking/order/v1/getOrderBook`,
    {
      method: "GET",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelOrderBookItem[]>;
  if (!res.ok || !json.status) {
    const err = new Error(
      json.message ||
        `Angel One getOrderBook failed (${json.errorcode ?? res.status}).`,
    ) as Error & { errorcode?: string; endpoint?: string };
    err.errorcode = json.errorcode;
    err.endpoint = "getOrderBook";
    throw err;
  }

  return Array.isArray(json.data) ? json.data : [];
}

export async function angelGetTradeBook(params: {
  apiKey: string;
  jwtToken: string;
}): Promise<AngelTradeBookItem[]> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/secure/angelbroking/order/v1/getTradeBook`,
    {
      method: "GET",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelTradeBookItem[]>;
  if (!res.ok || !json.status) {
    throw new Error(
      json.message ||
        `Angel One getTradeBook failed (${json.errorcode ?? res.status}).`,
    );
  }

  return Array.isArray(json.data) ? json.data : [];
}

export async function angelGetOrderDetails(params: {
  apiKey: string;
  jwtToken: string;
  uniqueOrderId: string;
}): Promise<AngelOrderBookItem> {
  const res = await fetch(
    `${ANGEL_BASE_URL}/rest/secure/angelbroking/order/v1/details/${encodeURIComponent(
      params.uniqueOrderId,
    )}`,
    {
      method: "GET",
      headers: buildAngelHeaders(params.apiKey, params.jwtToken),
      cache: "no-store",
    },
  );

  const json = (await res.json()) as AngelApiEnvelope<AngelOrderBookItem>;
  if (!res.ok || !json.status || !json.data) {
    throw new Error(
      json.message ||
        `Angel One order details failed (${json.errorcode ?? res.status}).`,
    );
  }

  return json.data;
}
