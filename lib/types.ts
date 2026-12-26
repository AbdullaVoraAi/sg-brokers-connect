export type Exchange = "NSE" | "BSE";
export type OrderSide = "BUY" | "SELL";
export type ProductType = "CNC" | "MIS" | "NRML";
export type OrderType = "MARKET" | "LIMIT" | "SL" | "SL-M";
export type OrderValidity = "DAY" | "IOC" | "GTT";
export type OrderStatus =
  | "OPEN"
  | "EXECUTED"
  | "PARTIAL"
  | "CANCELLED"
  | "REJECTED";

export type BrokerId =
  | "zerodha"
  | "groww"
  | "angelone"
  | "upstox"
  | "dhan"
  | "icicidirect"
  | "hdfcsky"
  | "kotakneo"
  | "5paisa"
  | "fyers"
  | "motilal"
  | "aliceblue";

export interface StockQuote {
  symbol: string;
  name: string;
  sector: string;
  ltp: number;
  prevClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  volume: string;
}

export interface MarketIndex {
  name: string;
  value: number;
  change: number;
  changePercent: number;
}

export interface MarketOrder {
  id: string;
  uniqueOrderId?: string;
  statusText?: string;
  symbol: string;
  companyName: string;
  exchange: Exchange;
  side: OrderSide;
  product: ProductType;
  orderType: OrderType;
  quantity: number;
  filledQuantity: number;
  price: number;
  triggerPrice?: number;
  ltp: number;
  validity: OrderValidity;
  status: OrderStatus;
  brokerId: BrokerId | null;
  brokerName: string;
  stopLoss?: number;
  target?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderInput {
  symbol: string;
  symboltoken?: string;
  variety?: "NORMAL" | "STOPLOSS" | "ROBO";
  exchange: Exchange;
  side: OrderSide;
  product: ProductType;
  orderType: OrderType;
  quantity: number;
  price?: number;
  triggerPrice?: number;
  validity: OrderValidity;
  brokerId?: BrokerId | null;
  stopLoss?: number;
  target?: number;
  notes?: string;
}

export interface UpdateOrderInput {
  quantity?: number;
  price?: number;
  triggerPrice?: number;
  status?: OrderStatus;
}

export interface BrokerInfo {
  id: BrokerId;
  name: string;
  shortName: string;
  tagline: string;
  authType: "oauth" | "apikey";
  accentColor: string;
  popular: boolean;
  segments: string[];
}

export interface ConnectedBroker {
  brokerId: BrokerId;
  clientId: string;
  connectedAt: string;
  status: "CONNECTED";
  hasApiKey?: boolean;
  hasApiSecret?: boolean;
  hasTotpSecret?: boolean;
  hasAccessToken?: boolean;
  hasJwtToken?: boolean;
  tokenRefId?: string;
  sessionName?: string;
  expiry?: string;
  sessionActive?: boolean;
}

export interface BrokerSavedMeta {
  brokerId: BrokerId;
  clientId: string;
  hasApiKey: boolean;
  hasApiSecret: boolean;
  hasTotpSecret: boolean;
  hasAccessToken: boolean;
  hasJwtToken: boolean;
  tokenRefId?: string;
  sessionName?: string;
  expiry?: string;
  sessionActive?: boolean;
  connectedAt?: string;
  mobileNumber?: string;
  baseUrl?: string;
  userId?: string;
  redirectUri?: string;
}

export interface BrokerCredentialsJson {
  clientId?: string;
  apiKey?: string;
  apiSecret?: string;
  totpSecret?: string;
  accessToken?: string;
  tokenRefId?: string;
  sessionName?: string;
  expiry?: string;
  isActive?: boolean;
  jwtToken?: string;
  refreshToken?: string;
  feedToken?: string;
  state?: string;
  connectedAt?: string;
  mobileNumber?: string;
  sid?: string;
  baseUrl?: string;
  userId?: string;
  redirectUri?: string;
}

export interface BrokerCredentialsInput {
  apiKey?: string;
  totpSecret?: string;
}

export interface StoreData {
  orders: MarketOrder[];
  connectedBrokers: ConnectedBroker[];
  activeBrokerId: BrokerId | null;
  brokerSecrets?: Partial<Record<BrokerId, BrokerCredentialsInput>>;
}
