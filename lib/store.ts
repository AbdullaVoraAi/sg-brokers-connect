import { promises as fs } from "node:fs";
import path from "node:path";
import { BROKERS_CATALOG, findBrokerInfo } from "./market-data";
import type {
  BrokerCredentialsInput,
  BrokerId,
  ConnectedBroker,
  CreateOrderInput,
  MarketOrder,
  StoreData,
  UpdateOrderInput,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const DEFAULT_STORE: StoreData = {
  orders: [],
  connectedBrokers: [],
  activeBrokerId: null,
  brokerSecrets: {},
};

let writeQueue: Promise<unknown> = Promise.resolve();

function serializeWrite<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

async function ensureStoreFile(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (
      Array.isArray(parsed.orders) &&
      Array.isArray(parsed.connectedBrokers)
    ) {
      return {
        orders: parsed.orders,
        connectedBrokers: parsed.connectedBrokers,
        activeBrokerId: parsed.activeBrokerId ?? null,
        brokerSecrets: parsed.brokerSecrets ?? {},
      };
    }
  } catch {
    // Seed initial file below if missing or invalid
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), "utf-8");
  return structuredClone(DEFAULT_STORE);
}

async function saveStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function sanitizeConnectedBrokers(store: StoreData): ConnectedBroker[] {
  return store.connectedBrokers.map((broker) => {
    const secrets = store.brokerSecrets?.[broker.brokerId];
    return {
      brokerId: broker.brokerId,
      clientId: broker.clientId,
      connectedAt: broker.connectedAt,
      status: broker.status,
      hasApiKey: Boolean(secrets?.apiKey) || broker.hasApiKey,
      hasTotpSecret: Boolean(secrets?.totpSecret) || broker.hasTotpSecret,
    };
  });
}

export async function readStore(): Promise<Omit<StoreData, "brokerSecrets">> {
  const store = await ensureStoreFile();
  return {
    orders: store.orders,
    connectedBrokers: sanitizeConnectedBrokers(store),
    activeBrokerId: store.activeBrokerId,
  };
}

export async function getBrokerSecret(
  brokerId: BrokerId,
): Promise<BrokerCredentialsInput | undefined> {
  const store = await ensureStoreFile();
  return store.brokerSecrets?.[brokerId];
}

export async function createOrder(input: CreateOrderInput): Promise<MarketOrder> {
  return serializeWrite(async () => {
    const store = await ensureStoreFile();
    const ltp = Number(input.price || 0);
    const effectiveBrokerId = input.brokerId ?? store.activeBrokerId;
    const broker = findBrokerInfo(effectiveBrokerId);

    const isInstantMarket =
      input.orderType === "MARKET" || input.orderType === "SL-M";
    const executionPrice =
      input.orderType === "MARKET" ? ltp : Number(input.price || ltp);

    const now = new Date();
    const dateStamp = `${String(now.getUTCFullYear()).slice(-2)}${String(
      now.getUTCMonth() + 1,
    ).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
    const seq = String(store.orders.length + 1).padStart(2, "0");
    const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();

    const cleanSymbol = input.symbol.trim().toUpperCase();
    const newOrder: MarketOrder = {
      id: `SG-${dateStamp}-${seq}${suffix}`,
      symbol: cleanSymbol,
      companyName: cleanSymbol,
      exchange: input.exchange,
      side: input.side,
      product: input.product,
      orderType: input.orderType,
      quantity: input.quantity,
      filledQuantity: isInstantMarket ? input.quantity : 0,
      price: Number(executionPrice.toFixed(2)),
      triggerPrice: input.triggerPrice
        ? Number(input.triggerPrice.toFixed(2))
        : undefined,
      ltp,
      validity: input.validity,
      status: input.orderType === "MARKET" ? "EXECUTED" : "OPEN",
      brokerId: broker?.id ?? null,
      brokerName: broker?.name ?? "Direct Paper Desk",
      stopLoss: input.stopLoss ? Number(input.stopLoss.toFixed(2)) : undefined,
      target: input.target ? Number(input.target.toFixed(2)) : undefined,
      notes: input.notes?.trim() || undefined,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    store.orders.unshift(newOrder);
    await saveStore(store);
    return newOrder;
  });
}

export async function updateOrder(
  id: string,
  patch: UpdateOrderInput,
): Promise<MarketOrder | null> {
  return serializeWrite(async () => {
    const store = await ensureStoreFile();
    const idx = store.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;

    const existing = store.orders[idx];
    const updated: MarketOrder = {
      ...existing,
      quantity:
        typeof patch.quantity === "number" && patch.quantity > 0
          ? patch.quantity
          : existing.quantity,
      price:
        typeof patch.price === "number" && patch.price > 0
          ? Number(patch.price.toFixed(2))
          : existing.price,
      triggerPrice:
        typeof patch.triggerPrice === "number" && patch.triggerPrice > 0
          ? Number(patch.triggerPrice.toFixed(2))
          : existing.triggerPrice,
      status: patch.status ?? existing.status,
      updatedAt: new Date().toISOString(),
    };

    store.orders[idx] = updated;
    await saveStore(store);
    return updated;
  });
}

export async function deleteOrder(id: string): Promise<boolean> {
  return serializeWrite(async () => {
    const store = await ensureStoreFile();
    const initialLen = store.orders.length;
    store.orders = store.orders.filter((o) => o.id !== id);
    if (store.orders.length === initialLen) return false;
    await saveStore(store);
    return true;
  });
}

export async function connectBroker(
  brokerId: BrokerId,
  clientId: string,
  setActive = true,
  credentials?: BrokerCredentialsInput,
): Promise<{
  connectedBrokers: ConnectedBroker[];
  activeBrokerId: BrokerId | null;
}> {
  return serializeWrite(async () => {
    const isValid = BROKERS_CATALOG.some((b) => b.id === brokerId);
    if (!isValid) {
      throw new Error(`Unsupported broker: ${brokerId}`);
    }

    const store = await ensureStoreFile();
    const normalizedClientId =
      clientId.trim().toUpperCase() ||
      `${brokerId.slice(0, 2).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;

    const existingSecrets = store.brokerSecrets?.[brokerId] ?? {};
    const nextApiKey = credentials?.apiKey?.trim() || existingSecrets.apiKey;
    const nextTotpSecret =
      credentials?.totpSecret?.trim() || existingSecrets.totpSecret;

    if (nextApiKey || nextTotpSecret) {
      store.brokerSecrets = {
        ...(store.brokerSecrets ?? {}),
        [brokerId]: {
          ...(nextApiKey ? { apiKey: nextApiKey } : {}),
          ...(nextTotpSecret ? { totpSecret: nextTotpSecret } : {}),
        },
      };
    }

    const existingIdx = store.connectedBrokers.findIndex(
      (b) => b.brokerId === brokerId,
    );
    const entry: ConnectedBroker = {
      brokerId,
      clientId: normalizedClientId,
      connectedAt: new Date().toISOString(),
      status: "CONNECTED",
      hasApiKey: Boolean(nextApiKey),
      hasTotpSecret: Boolean(nextTotpSecret),
    };

    if (existingIdx >= 0) {
      store.connectedBrokers[existingIdx] = entry;
    } else {
      store.connectedBrokers.push(entry);
    }

    if (setActive || !store.activeBrokerId) {
      store.activeBrokerId = brokerId;
    }

    await saveStore(store);
    return {
      connectedBrokers: sanitizeConnectedBrokers(store),
      activeBrokerId: store.activeBrokerId,
    };
  });
}

export async function setActiveBroker(brokerId: BrokerId): Promise<{
  connectedBrokers: ConnectedBroker[];
  activeBrokerId: BrokerId | null;
}> {
  return serializeWrite(async () => {
    const store = await ensureStoreFile();
    const isConnected = store.connectedBrokers.some(
      (b) => b.brokerId === brokerId,
    );
    if (!isConnected) {
      throw new Error("Broker must be connected before activating.");
    }
    store.activeBrokerId = brokerId;
    await saveStore(store);
    return {
      connectedBrokers: sanitizeConnectedBrokers(store),
      activeBrokerId: store.activeBrokerId,
    };
  });
}

export async function disconnectBroker(brokerId: BrokerId): Promise<{
  connectedBrokers: ConnectedBroker[];
  activeBrokerId: BrokerId | null;
}> {
  return serializeWrite(async () => {
    const store = await ensureStoreFile();
    store.connectedBrokers = store.connectedBrokers.filter(
      (b) => b.brokerId !== brokerId,
    );
    if (store.brokerSecrets?.[brokerId]) {
      const nextSecrets = { ...store.brokerSecrets };
      delete nextSecrets[brokerId];
      store.brokerSecrets = nextSecrets;
    }
    if (store.activeBrokerId === brokerId) {
      store.activeBrokerId = store.connectedBrokers[0]?.brokerId ?? null;
    }
    await saveStore(store);
    return {
      connectedBrokers: sanitizeConnectedBrokers(store),
      activeBrokerId: store.activeBrokerId,
    };
  });
}
