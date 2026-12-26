import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "./db";
import type {
  BrokerCredentialsJson,
  BrokerId,
  BrokerSavedMeta,
  ConnectedBroker,
} from "./types";

const DEFAULT_USER_ID = "default";

interface BrokerConnectionRow extends RowDataPacket {
  broker_id: BrokerId;
  credentials: BrokerCredentialsJson | string;
  is_active: number;
  updated_at: Date | string;
}

function parseCredentials(
  raw: BrokerCredentialsJson | string | null | undefined,
): BrokerCredentialsJson {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === "object"
        ? (parsed as BrokerCredentialsJson)
        : {};
    } catch {
      return {};
    }
  }
  return raw;
}

function isRowConnected(
  brokerId: BrokerId,
  creds: BrokerCredentialsJson,
): boolean {
  if (
    brokerId === "groww" ||
    brokerId === "dhan" ||
    brokerId === "zerodha" ||
    brokerId === "upstox" ||
    brokerId === "icicidirect" ||
    brokerId === "hdfcsky" ||
    brokerId === "kotakneo" ||
    brokerId === "5paisa" ||
    brokerId === "fyers" ||
    brokerId === "motilal" ||
    brokerId === "aliceblue"
  ) {
    return Boolean(creds.accessToken);
  }
  if (brokerId === "angelone") {
    return Boolean(creds.jwtToken);
  }
  return Boolean(creds.clientId);
}

function toSavedMeta(row: BrokerConnectionRow): BrokerSavedMeta {
  const creds = parseCredentials(row.credentials);
  return {
    brokerId: row.broker_id,
    clientId: creds.clientId ?? "",
    hasApiKey: Boolean(creds.apiKey),
    hasApiSecret: Boolean(creds.apiSecret),
    hasTotpSecret: Boolean(creds.totpSecret),
    hasAccessToken: Boolean(creds.accessToken),
    hasJwtToken: Boolean(creds.jwtToken),
    tokenRefId: creds.tokenRefId,
    sessionName: creds.sessionName,
    expiry: creds.expiry,
    sessionActive: creds.isActive,
    connectedAt: creds.connectedAt,
    mobileNumber: creds.mobileNumber,
    baseUrl: creds.baseUrl,
    userId: creds.userId,
    redirectUri: creds.redirectUri,
  };
}

function toConnectedBroker(row: BrokerConnectionRow): ConnectedBroker | null {
  const creds = parseCredentials(row.credentials);
  if (!isRowConnected(row.broker_id, creds)) return null;

  return {
    brokerId: row.broker_id,
    clientId: creds.clientId ?? "",
    connectedAt:
      creds.connectedAt ??
      (row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at)),
    status: "CONNECTED",
    hasApiKey: Boolean(creds.apiKey),
    hasApiSecret: Boolean(creds.apiSecret),
    hasTotpSecret: Boolean(creds.totpSecret),
    hasAccessToken: Boolean(creds.accessToken),
    hasJwtToken: Boolean(creds.jwtToken),
    tokenRefId: creds.tokenRefId,
    sessionName: creds.sessionName,
    expiry: creds.expiry,
    sessionActive: creds.isActive,
  };
}

export async function listBrokersFromDb(
  userId = DEFAULT_USER_ID,
): Promise<{
  connectedBrokers: ConnectedBroker[];
  savedBrokers: Partial<Record<BrokerId, BrokerSavedMeta>>;
  activeBrokerId: BrokerId | null;
}> {
  const rows = await dbQuery<BrokerConnectionRow[]>(
    `SELECT broker_id, credentials, is_active, updated_at
     FROM broker_connections
     WHERE user_id = ?
     ORDER BY updated_at DESC`,
    [userId],
  );

  const connectedBrokers: ConnectedBroker[] = [];
  const savedBrokers: Partial<Record<BrokerId, BrokerSavedMeta>> = {};
  let activeBrokerId: BrokerId | null = null;

  for (const row of rows) {
    savedBrokers[row.broker_id] = toSavedMeta(row);
    const connected = toConnectedBroker(row);
    if (connected) {
      connectedBrokers.push(connected);
      if (row.is_active === 1) {
        activeBrokerId = row.broker_id;
      }
    }
  }

  if (!activeBrokerId && connectedBrokers.length > 0) {
    activeBrokerId = connectedBrokers[0].brokerId;
  }

  return { connectedBrokers, savedBrokers, activeBrokerId };
}

export async function getBrokerCredentialsFromDb(
  brokerId: BrokerId,
  userId = DEFAULT_USER_ID,
): Promise<BrokerCredentialsJson | null> {
  const rows = await dbQuery<BrokerConnectionRow[]>(
    `SELECT broker_id, credentials, is_active, updated_at
     FROM broker_connections
     WHERE user_id = ? AND broker_id = ?
     LIMIT 1`,
    [userId, brokerId],
  );

  if (!rows.length) return null;
  return parseCredentials(rows[0].credentials);
}

export async function upsertBrokerCredentialsInDb(
  brokerId: BrokerId,
  patch: BrokerCredentialsJson,
  options?: { setActive?: boolean; userId?: string },
): Promise<{
  connectedBrokers: ConnectedBroker[];
  savedBrokers: Partial<Record<BrokerId, BrokerSavedMeta>>;
  activeBrokerId: BrokerId | null;
}> {
  const userId = options?.userId ?? DEFAULT_USER_ID;
  const existing = (await getBrokerCredentialsFromDb(brokerId, userId)) ?? {};

  const merged: BrokerCredentialsJson = { ...existing };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      (merged as Record<string, unknown>)[key] = value;
    }
  }

  const shouldSetActive = Boolean(options?.setActive);

  await dbExecute(
    `INSERT INTO broker_connections (user_id, broker_id, credentials, is_active)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       credentials = VALUES(credentials),
       is_active = IF(? = 1, 1, is_active),
       updated_at = CURRENT_TIMESTAMP`,
    [
      userId,
      brokerId,
      JSON.stringify(merged),
      shouldSetActive ? 1 : 0,
      shouldSetActive ? 1 : 0,
    ],
  );

  if (shouldSetActive) {
    await dbExecute(
      `UPDATE broker_connections
       SET is_active = CASE WHEN broker_id = ? THEN 1 ELSE 0 END
       WHERE user_id = ?`,
      [brokerId, userId],
    );
  }

  return listBrokersFromDb(userId);
}

export async function setActiveBrokerInDb(
  brokerId: BrokerId,
  userId = DEFAULT_USER_ID,
): Promise<{
  connectedBrokers: ConnectedBroker[];
  savedBrokers: Partial<Record<BrokerId, BrokerSavedMeta>>;
  activeBrokerId: BrokerId | null;
}> {
  const creds = await getBrokerCredentialsFromDb(brokerId, userId);
  if (!creds || !isRowConnected(brokerId, creds)) {
    throw new Error("Broker must be connected before activating.");
  }

  await dbExecute(
    `UPDATE broker_connections
     SET is_active = CASE WHEN broker_id = ? THEN 1 ELSE 0 END
     WHERE user_id = ?`,
    [brokerId, userId],
  );

  return listBrokersFromDb(userId);
}

export async function deleteBrokerFromDb(
  brokerId: BrokerId,
  userId = DEFAULT_USER_ID,
): Promise<{
  connectedBrokers: ConnectedBroker[];
  savedBrokers: Partial<Record<BrokerId, BrokerSavedMeta>>;
  activeBrokerId: BrokerId | null;
}> {
  await dbExecute(
    `DELETE FROM broker_connections
     WHERE user_id = ? AND broker_id = ?`,
    [userId, brokerId],
  );

  return listBrokersFromDb(userId);
}
