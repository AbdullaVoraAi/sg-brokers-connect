"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  AngelOrderBookItem,
  AngelProfile,
  AngelRmsFunds,
  AngelTradeBookItem,
} from "@/lib/angelone";
import type { DhanFundLimit, DhanProfile } from "@/lib/dhan";
import type { GrowwMarginDetail, GrowwUserDetail } from "@/lib/groww";
import type { IciciCustomerDetails, IciciFunds } from "@/lib/icicidirect";
import type { UpstoxFunds, UpstoxProfile } from "@/lib/upstox";
import type { KiteMargins, KiteProfile } from "@/lib/zerodha";
import { BROKERS_CATALOG } from "@/lib/market-data";
import type {
  BrokerId,
  BrokerInfo,
  BrokerSavedMeta,
  ConnectedBroker,
  CreateOrderInput,
  MarketOrder,
} from "@/lib/types";
import { BrokerConnectModal } from "./BrokerConnectModal";
import { type ConnectedAccountSummary, Header } from "./Header";
import { OrderCardsGrid } from "./OrderCardsGrid";
import { OrderForm, type PrefillOrderDraft } from "./OrderForm";

export interface BrokerModalSnapshot {
  angelone?: {
    meta?: BrokerSavedMeta;
    profile?: AngelProfile;
    funds?: AngelRmsFunds | null;
  };
  groww?: {
    meta?: BrokerSavedMeta;
    user?: GrowwUserDetail | null;
    margins?: GrowwMarginDetail | null;
  };
  dhan?: {
    meta?: BrokerSavedMeta;
    clientName?: string;
    clientUcc?: string;
    profile?: DhanProfile | null;
    fundLimit?: DhanFundLimit | null;
  };
  zerodha?: {
    meta?: BrokerSavedMeta;
    profile?: KiteProfile | null;
    margins?: KiteMargins | null;
  };
  upstox?: {
    meta?: BrokerSavedMeta;
    profile?: UpstoxProfile | null;
    funds?: UpstoxFunds | null;
  };
  icicidirect?: {
    meta?: BrokerSavedMeta;
    profile?: IciciCustomerDetails | null;
    funds?: IciciFunds | null;
  };
}

export function TradingDashboard() {
  const [orders, setOrders] = useState<MarketOrder[]>([]);
  const [catalog, setCatalog] = useState<BrokerInfo[]>(BROKERS_CATALOG);
  const [connectedBrokers, setConnectedBrokers] = useState<ConnectedBroker[]>(
    [],
  );
  const [savedBrokers, setSavedBrokers] = useState<
    Partial<Record<BrokerId, BrokerSavedMeta>>
  >({});
  const [activeBrokerId, setActiveBrokerId] = useState<BrokerId | null>(null);
  const [loading, setLoading] = useState(true);
  const [brokerModalOpen, setBrokerModalOpen] = useState(false);
  const [prefill, setPrefill] = useState<PrefillOrderDraft | null>(null);

  // Live broker data kept strictly in React state (never persisted to localStorage)
  const [angelProfile, setAngelProfile] = useState<AngelProfile | undefined>();
  const [angelFunds, setAngelFunds] = useState<AngelRmsFunds | null>(null);
  const [angelOrders, setAngelOrders] = useState<MarketOrder[]>([]);
  const [angelTrades, setAngelTrades] = useState<AngelTradeBookItem[]>([]);
  const [syncingAngelOrders, setSyncingAngelOrders] = useState(false);
  const [angelSessionError, setAngelSessionError] = useState<string | null>(
    null,
  );

  const [growwUser, setGrowwUser] = useState<GrowwUserDetail | null>(null);
  const [growwMargins, setGrowwMargins] = useState<GrowwMarginDetail | null>(
    null,
  );

  const [dhanClientName, setDhanClientName] = useState<string | undefined>();
  const [dhanClientUcc, setDhanClientUcc] = useState<string | undefined>();
  const [dhanProfile, setDhanProfile] = useState<DhanProfile | null>(null);
  const [dhanFundLimit, setDhanFundLimit] = useState<DhanFundLimit | null>(
    null,
  );

  const [zerodhaProfile, setZerodhaProfile] = useState<KiteProfile | null>(
    null,
  );
  const [zerodhaMargins, setZerodhaMargins] = useState<KiteMargins | null>(
    null,
  );
  const [zerodhaOrders, setZerodhaOrders] = useState<MarketOrder[]>([]);
  const [zerodhaError, setZerodhaError] = useState<string | null>(null);

  const [upstoxProfile, setUpstoxProfile] = useState<UpstoxProfile | null>(
    null,
  );
  const [upstoxFunds, setUpstoxFunds] = useState<UpstoxFunds | null>(null);
  const [upstoxOrders, setUpstoxOrders] = useState<MarketOrder[]>([]);

  const [iciciProfile, setIciciProfile] =
    useState<IciciCustomerDetails | null>(null);
  const [iciciFunds, setIciciFunds] = useState<IciciFunds | null>(null);
  const [iciciOrders, setIciciOrders] = useState<MarketOrder[]>([]);

  const [selectedBrokerFilter, setSelectedBrokerFilter] = useState<
    BrokerId | "ALL"
  >("ALL");

  const syncAngelOrdersAndTrades = useCallback(async () => {
    setSyncingAngelOrders(true);
    try {
      const res = await fetch("/api/brokers/angelone/orders", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        orders?: MarketOrder[];
        trades?: AngelTradeBookItem[];
      };
      setAngelOrders(data.orders ?? []);
      setAngelTrades(data.trades ?? []);
    } finally {
      setSyncingAngelOrders(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const [ordersRes, brokersRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/brokers", { cache: "no-store" }),
      ]);

      if (ordersRes.ok) {
        const ordersData = (await ordersRes.json()) as {
          orders: MarketOrder[];
        };
        setOrders(ordersData.orders ?? []);
      }

      let serverConnected: ConnectedBroker[] = [];
      let serverSaved: Partial<Record<BrokerId, BrokerSavedMeta>> = {};

      if (brokersRes.ok) {
        const brokersData = (await brokersRes.json()) as {
          catalog: BrokerInfo[];
          connectedBrokers: ConnectedBroker[];
          savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
          activeBrokerId: BrokerId | null;
        };
        if (brokersData.catalog?.length) setCatalog(brokersData.catalog);
        serverConnected = brokersData.connectedBrokers ?? [];
        serverSaved = brokersData.savedBrokers ?? {};
        setConnectedBrokers(serverConnected);
        setSavedBrokers(serverSaved);
        setActiveBrokerId(brokersData.activeBrokerId ?? null);
      }

      const angelMeta = serverSaved.angelone;
      if (angelMeta?.hasJwtToken) {
        try {
          const profileRes = await fetch("/api/brokers/angelone/profile", {
            cache: "no-store",
          });
          if (profileRes.ok) {
            setAngelSessionError(null);
            const pData = (await profileRes.json()) as {
              profile?: AngelProfile;
              funds?: AngelRmsFunds | null;
            };
            if (pData.profile) setAngelProfile(pData.profile);
            if (pData.funds !== undefined) setAngelFunds(pData.funds);
            await syncAngelOrdersAndTrades();
          } else if (profileRes.status === 401) {
            const errBody = (await profileRes.json().catch(() => ({}))) as {
              error?: string;
            };
            setAngelSessionError(
              errBody.error ||
                "Angel One daily session expired. Please re-login.",
            );
          }
        } catch {
          // Ignore transient network error
        }
      }

      const growwMeta = serverSaved.groww;
      if (growwMeta?.hasAccessToken) {
        try {
          const growwProfileRes = await fetch("/api/brokers/groww/profile", {
            cache: "no-store",
          });
          if (growwProfileRes.ok) {
            const gData = (await growwProfileRes.json()) as {
              userDetail?: GrowwUserDetail;
              margins?: GrowwMarginDetail;
            };
            setGrowwUser(gData.userDetail ?? null);
            setGrowwMargins(gData.margins ?? null);
          }
        } catch {
          // Ignore transient network error
        }
      }

      const dhanMeta = serverSaved.dhan;
      if (dhanMeta?.hasAccessToken) {
        try {
          const dhanProfileRes = await fetch("/api/brokers/dhan/profile", {
            cache: "no-store",
          });
          if (dhanProfileRes.ok) {
            const dData = (await dhanProfileRes.json()) as {
              profile?: DhanProfile;
              fundLimit?: DhanFundLimit;
            };
            setDhanProfile(dData.profile ?? null);
            setDhanFundLimit(dData.fundLimit ?? null);
          }
        } catch {
          // Ignore transient network error
        }
      }

      const zerodhaMeta = serverSaved.zerodha;
      if (zerodhaMeta?.hasAccessToken) {
        try {
          const [zProfileRes, zOrdersRes] = await Promise.all([
            fetch("/api/brokers/zerodha/profile", { cache: "no-store" }),
            fetch("/api/brokers/zerodha/orders", { cache: "no-store" }),
          ]);
          if (zProfileRes.ok) {
            setZerodhaError(null);
            const zData = (await zProfileRes.json()) as {
              profile?: KiteProfile;
              margins?: KiteMargins | null;
            };
            setZerodhaProfile(zData.profile ?? null);
            setZerodhaMargins(zData.margins ?? null);
          } else if (zProfileRes.status === 401) {
            const errBody = (await zProfileRes.json().catch(() => ({}))) as {
              error?: string;
            };
            setZerodhaError(
              errBody.error ||
                "Zerodha daily session expired. Please login with Kite again.",
            );
          }
          if (zOrdersRes.ok) {
            const oData = (await zOrdersRes.json()) as {
              orders?: MarketOrder[];
            };
            setZerodhaOrders(oData.orders ?? []);
          }
        } catch {
          // Ignore transient network error
        }
      }

      const upstoxMeta = serverSaved.upstox;
      if (upstoxMeta?.hasAccessToken) {
        try {
          const [uProfileRes, uOrdersRes] = await Promise.all([
            fetch("/api/brokers/upstox/profile", { cache: "no-store" }),
            fetch("/api/brokers/upstox/orders", { cache: "no-store" }),
          ]);
          if (uProfileRes.ok) {
            const uData = (await uProfileRes.json()) as {
              profile?: UpstoxProfile;
              funds?: UpstoxFunds | null;
            };
            setUpstoxProfile(uData.profile ?? null);
            setUpstoxFunds(uData.funds ?? null);
          }
          if (uOrdersRes.ok) {
            const oData = (await uOrdersRes.json()) as {
              orders?: MarketOrder[];
            };
            setUpstoxOrders(oData.orders ?? []);
          }
        } catch {
          // Ignore transient network error
        }
      }

      const iciciMeta = serverSaved.icicidirect;
      if (iciciMeta?.hasAccessToken) {
        try {
          const [iRes, iOrdersRes] = await Promise.all([
            fetch("/api/brokers/icicidirect/profile", { cache: "no-store" }),
            fetch("/api/brokers/icicidirect/orders", { cache: "no-store" }),
          ]);
          if (iRes.ok) {
            const iData = (await iRes.json()) as {
              profile?: IciciCustomerDetails;
              funds?: IciciFunds | null;
            };
            if (iData.profile) setIciciProfile(iData.profile);
            setIciciFunds(iData.funds ?? null);
          }
          if (iOrdersRes.ok) {
            const oData = (await iOrdersRes.json()) as {
              orders?: MarketOrder[];
            };
            setIciciOrders(oData.orders ?? []);
          }
        } catch {
          // Ignore transient network error
        }
      }
    } finally {
      setLoading(false);
    }
  }, [syncAngelOrdersAndTrades]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const zErr = params.get("zerodha_error");
    const zOk = params.get("zerodha");
    if (zErr) {
      setZerodhaError(zErr);
      setBrokerModalOpen(true);
      params.delete("zerodha_error");
      const next = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${next ? `?${next}` : ""}`,
      );
    } else if (zOk === "connected") {
      setZerodhaError(null);
      params.delete("zerodha");
      const next = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${next ? `?${next}` : ""}`,
      );
    }
    void loadDashboard();
  }, [loadDashboard]);

  const activeBroker = useMemo(
    () => catalog.find((b) => b.id === activeBrokerId),
    [catalog, activeBrokerId],
  );

  const handlePlaceOrder = async (input: CreateOrderInput) => {
    if (input.brokerId === "angelone") {
      const res = await fetch("/api/brokers/angelone/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Angel One order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      void syncAngelOrdersAndTrades();
      return;
    }

    if (input.brokerId === "groww") {
      const res = await fetch("/api/brokers/groww/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Groww order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      return;
    }

    if (input.brokerId === "dhan") {
      const res = await fetch("/api/brokers/dhan/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Dhan order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      return;
    }

    if (input.brokerId === "zerodha") {
      const res = await fetch("/api/brokers/zerodha/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Zerodha order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      return;
    }

    if (input.brokerId === "upstox") {
      const res = await fetch("/api/brokers/upstox/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Upstox order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      return;
    }

    if (input.brokerId === "icicidirect") {
      const res = await fetch("/api/brokers/icicidirect/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json()) as {
        order?: MarketOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "ICICI Direct order placement failed.");
      }

      setOrders((prev) => [data.order!, ...prev]);
      return;
    }

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const data = (await res.json()) as { order?: MarketOrder; error?: string };
    if (!res.ok || !data.order) {
      throw new Error(data.error ?? "Failed to place order.");
    }
    setOrders((prev) => [data.order!, ...prev]);
  };

  const handleCancelOrder = async (id: string) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { order: MarketOrder };
    setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
  };

  const handleModifyOrder = async (
    id: string,
    patch: { quantity: number; price: number },
  ) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { order: MarketOrder };
    setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
  };

  const handleDeleteOrder = async (id: string) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setOrders((prev) => prev.filter((o) => o.id !== id));
  };

  const handleRepeatOrder = (order: MarketOrder) => {
    setPrefill({
      symbol: order.symbol,
      exchange: order.exchange,
      side: order.side,
      product: order.product,
      orderType: order.orderType,
      quantity: order.quantity,
      price: order.price,
      triggerPrice: order.triggerPrice,
      validity: order.validity,
      nonce: Date.now(),
    });
  };

  const handleSaveGrowwCredentials = async (
    clientId: string,
    apiKey: string,
    totpSecret: string,
  ) => {
    const res = await fetch("/api/brokers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_credentials",
        brokerId: "groww",
        clientId: clientId.trim().toUpperCase(),
        apiKey: apiKey.trim(),
        totpSecret: totpSecret.trim(),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        connectedBrokers?: ConnectedBroker[];
        savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
        activeBrokerId?: BrokerId | null;
      };
      if (data.connectedBrokers) setConnectedBrokers(data.connectedBrokers);
      if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
      if (data.activeBrokerId !== undefined) {
        setActiveBrokerId(data.activeBrokerId);
      }
    }
  };

  const handleConnectBroker = async (
    brokerId: BrokerId,
    clientId: string,
    credentials?: {
      password?: string;
      apiKey?: string;
      totpSecret?: string;
      totp?: string;
    },
  ) => {
    if (brokerId === "groww") {
      const res = await fetch("/api/brokers/groww/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          totpToken: credentials?.apiKey,
          totpSecret: credentials?.totpSecret,
          totp: credentials?.totp,
        }),
      });

      const data = (await res.json()) as {
        userDetail?: GrowwUserDetail | null;
        margins?: GrowwMarginDetail | null;
        connectedBrokers?: ConnectedBroker[];
        savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
        activeBrokerId?: BrokerId | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Groww access token generation failed.");
      }

      setGrowwUser(data.userDetail ?? null);
      setGrowwMargins(data.margins ?? null);
      setConnectedBrokers(data.connectedBrokers ?? []);
      if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
      setActiveBrokerId(data.activeBrokerId ?? "groww");
      return;
    }

    if (brokerId === "dhan") {
      const res = await fetch("/api/brokers/dhan/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dhanClientId: clientId,
          pin: credentials?.password,
          totpSecret: credentials?.totpSecret,
        }),
      });

      const data = (await res.json()) as {
        session?: {
          dhanClientId?: string;
          dhanClientName?: string;
          dhanClientUcc?: string;
        };
        profile?: DhanProfile | null;
        fundLimit?: DhanFundLimit | null;
        connectedBrokers?: ConnectedBroker[];
        savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
        activeBrokerId?: BrokerId | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Dhan access token generation failed.");
      }

      setDhanClientName(data.session?.dhanClientName);
      setDhanClientUcc(data.session?.dhanClientUcc);
      setDhanProfile(data.profile ?? null);
      setDhanFundLimit(data.fundLimit ?? null);
      setConnectedBrokers(data.connectedBrokers ?? []);
      if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
      setActiveBrokerId(data.activeBrokerId ?? "dhan");
      return;
    }

    if (brokerId === "upstox") {
      const res = await fetch("/api/brokers/upstox/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: credentials?.apiKey,
          totpSecret: credentials?.totpSecret,
          pin: credentials?.password,
        }),
      });

      const data = (await res.json()) as {
        profile?: UpstoxProfile | null;
        funds?: UpstoxFunds | null;
        connectedBrokers?: ConnectedBroker[];
        savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
        activeBrokerId?: BrokerId | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Upstox TOTP login failed.");
      }

      setUpstoxProfile(data.profile ?? null);
      setUpstoxFunds(data.funds ?? null);
      setConnectedBrokers(data.connectedBrokers ?? []);
      if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
      setActiveBrokerId(data.activeBrokerId ?? "upstox");
      return;
    }

    if (brokerId === "angelone") {
      const res = await fetch("/api/brokers/angelone/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientcode: clientId,
          password: credentials?.password,
          apiKey: credentials?.apiKey,
          totpSecret: credentials?.totpSecret,
        }),
      });

      const data = (await res.json()) as {
        profile?: AngelProfile;
        funds?: AngelRmsFunds | null;
        connectedBrokers?: ConnectedBroker[];
        savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
        activeBrokerId?: BrokerId | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Angel One SmartAPI login failed.");
      }

      if (data.profile) setAngelProfile(data.profile);
      setAngelFunds(data.funds ?? null);
      setConnectedBrokers(data.connectedBrokers ?? []);
      if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
      setActiveBrokerId(data.activeBrokerId ?? "angelone");
      setAngelSessionError(null);
      void syncAngelOrdersAndTrades();
      return;
    }

    const res = await fetch("/api/brokers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "connect",
        brokerId,
        clientId,
        apiKey: credentials?.apiKey,
        totpSecret: credentials?.totpSecret,
        setActive: true,
      }),
    });

    const data = (await res.json()) as {
      connectedBrokers?: ConnectedBroker[];
      savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
      activeBrokerId?: BrokerId | null;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to connect broker.");
    }

    setConnectedBrokers(data.connectedBrokers ?? []);
    if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
    setActiveBrokerId(data.activeBrokerId ?? null);
  };

  const handleRefreshAngelOne = async () => {
    const res = await fetch("/api/brokers/angelone/profile", {
      cache: "no-store",
    });

    const data = (await res.json()) as {
      profile?: AngelProfile;
      funds?: AngelRmsFunds | null;
      error?: string;
    };

    if (!res.ok || !data.profile) {
      throw new Error(data.error ?? "Failed to refresh Angel One profile.");
    }

    setAngelProfile(data.profile);
    if (data.funds !== undefined) setAngelFunds(data.funds);
    setAngelSessionError(null);
  };

  const handleActivateBroker = async (brokerId: BrokerId) => {
    const res = await fetch("/api/brokers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "activate", brokerId }),
    });
    const data = (await res.json()) as {
      connectedBrokers?: ConnectedBroker[];
      savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
      activeBrokerId?: BrokerId | null;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to switch active broker.");
    }
    setConnectedBrokers(data.connectedBrokers ?? []);
    if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
    setActiveBrokerId(data.activeBrokerId ?? null);
  };

  const handleDisconnectBroker = async (brokerId: BrokerId) => {
    const res = await fetch(
      `/api/brokers?brokerId=${encodeURIComponent(brokerId)}`,
      { method: "DELETE" },
    );
    const data = (await res.json()) as {
      connectedBrokers?: ConnectedBroker[];
      savedBrokers?: Partial<Record<BrokerId, BrokerSavedMeta>>;
      activeBrokerId?: BrokerId | null;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to disconnect broker.");
    }
    if (brokerId === "angelone") {
      setAngelProfile(undefined);
      setAngelFunds(null);
      setAngelOrders([]);
      setAngelTrades([]);
      setAngelSessionError(null);
    } else if (brokerId === "groww") {
      setGrowwUser(null);
      setGrowwMargins(null);
    } else if (brokerId === "dhan") {
      setDhanClientName(undefined);
      setDhanClientUcc(undefined);
      setDhanProfile(null);
      setDhanFundLimit(null);
    } else if (brokerId === "zerodha") {
      setZerodhaProfile(null);
      setZerodhaMargins(null);
      setZerodhaOrders([]);
      setZerodhaError(null);
    } else if (brokerId === "upstox") {
      setUpstoxProfile(null);
      setUpstoxFunds(null);
      setUpstoxOrders([]);
    } else if (brokerId === "icicidirect") {
      setIciciProfile(null);
      setIciciFunds(null);
      setIciciOrders([]);
    }
    setConnectedBrokers(data.connectedBrokers ?? []);
    if (data.savedBrokers) setSavedBrokers(data.savedBrokers);
    setActiveBrokerId(data.activeBrokerId ?? null);
  };

  const handleFetchAngelOrderDetails = async (
    uniqueOrderId: string,
  ): Promise<AngelOrderBookItem> => {
    const res = await fetch(
      `/api/brokers/angelone/orders/${encodeURIComponent(uniqueOrderId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );

    const data = (await res.json()) as {
      details?: AngelOrderBookItem;
      error?: string;
    };
    if (!res.ok || !data.details) {
      throw new Error(data.error ?? "Failed to fetch order details.");
    }

    return data.details;
  };

  const mergedOrders = useMemo(() => {
    const seen = new Set<string>();
    const combined: MarketOrder[] = [];
    for (const o of angelOrders) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      combined.push(o);
    }
    for (const o of zerodhaOrders) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      combined.push(o);
    }
    for (const o of upstoxOrders) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      combined.push(o);
    }
    for (const o of iciciOrders) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      combined.push(o);
    }
    for (const o of orders) {
      if (o.brokerId === "angelone" && o.id.startsWith("SG-")) continue;
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      combined.push(o);
    }
    return combined;
  }, [angelOrders, zerodhaOrders, upstoxOrders, iciciOrders, orders]);

  const connectedAccountSummaries: ConnectedAccountSummary[] = useMemo(() => {
    return connectedBrokers.map((conn) => {
      const info = catalog.find((b) => b.id === conn.brokerId);

      let balance: number | null = null;
      if (conn.brokerId === "groww") {
        const cash = growwMargins?.clear_cash;
        balance =
          typeof cash === "number" && Number.isFinite(cash) ? cash : null;
      } else if (conn.brokerId === "dhan") {
        const cash =
          dhanFundLimit?.availabelBalance ?? dhanFundLimit?.availableBalance;
        balance =
          typeof cash === "number" && Number.isFinite(cash) ? cash : null;
      } else if (conn.brokerId === "zerodha") {
        const cash =
          zerodhaMargins?.equity?.available?.live_balance ??
          zerodhaMargins?.equity?.net;
        balance =
          typeof cash === "number" && Number.isFinite(cash) ? cash : null;
      } else if (conn.brokerId === "upstox") {
        const cash = upstoxFunds?.equity?.available_margin;
        balance =
          typeof cash === "number" && Number.isFinite(cash) ? cash : null;
      } else if (conn.brokerId === "icicidirect") {
        const rawBal =
          iciciFunds?.unallocated_balance ?? iciciFunds?.total_bank_balance;
        const parsed =
          rawBal !== undefined && rawBal !== "" ? Number(rawBal) : null;
        balance = parsed !== null && Number.isFinite(parsed) ? parsed : null;
      } else if (conn.brokerId === "angelone") {
        const rawBal = angelFunds?.availablecash ?? angelFunds?.net;
        const parsed =
          rawBal !== undefined && rawBal !== "" ? Number(rawBal) : null;
        balance = parsed !== null && Number.isFinite(parsed) ? parsed : null;
      }

      return {
        brokerId: conn.brokerId,
        brokerName: info?.name ?? conn.brokerId,
        clientId:
          conn.brokerId === "groww"
            ? (growwUser?.ucc ?? conn.clientId)
            : conn.brokerId === "dhan"
              ? (dhanClientUcc ?? conn.clientId)
              : conn.brokerId === "zerodha"
                ? (zerodhaProfile?.user_id ?? conn.clientId)
                : conn.brokerId === "upstox"
                  ? (upstoxProfile?.user_id ?? conn.clientId)
                  : conn.brokerId === "icicidirect"
                    ? (iciciProfile?.idirect_userid ?? conn.clientId)
                    : (angelProfile?.clientcode ?? conn.clientId),
        accountName:
          conn.brokerId === "dhan"
            ? dhanClientName
            : conn.brokerId === "zerodha"
              ? zerodhaProfile?.user_name
              : conn.brokerId === "upstox"
                ? upstoxProfile?.user_name
                : conn.brokerId === "icicidirect"
                  ? iciciProfile?.idirect_user_name
                  : angelProfile?.name,
        balance,
        isActive: conn.brokerId === activeBrokerId,
      };
    });
  }, [
    connectedBrokers,
    catalog,
    activeBrokerId,
    angelProfile,
    angelFunds,
    growwUser,
    growwMargins,
    dhanClientName,
    dhanClientUcc,
    dhanFundLimit,
    zerodhaProfile,
    zerodhaMargins,
    upstoxProfile,
    upstoxFunds,
    iciciProfile,
    iciciFunds,
  ]);

  const modalSnapshot: BrokerModalSnapshot = useMemo(
    () => ({
      angelone: {
        meta: savedBrokers.angelone,
        profile: angelProfile,
        funds: angelFunds,
      },
      groww: {
        meta: savedBrokers.groww,
        user: growwUser,
        margins: growwMargins,
      },
      dhan: {
        meta: savedBrokers.dhan,
        clientName: dhanClientName,
        clientUcc: dhanClientUcc,
        profile: dhanProfile,
        fundLimit: dhanFundLimit,
      },
      zerodha: {
        meta: savedBrokers.zerodha,
        profile: zerodhaProfile,
        margins: zerodhaMargins,
      },
      upstox: {
        meta: savedBrokers.upstox,
        profile: upstoxProfile,
        funds: upstoxFunds,
      },
      icicidirect: {
        meta: savedBrokers.icicidirect,
        profile: iciciProfile,
        funds: iciciFunds,
      },
    }),
    [
      savedBrokers,
      angelProfile,
      angelFunds,
      growwUser,
      growwMargins,
      dhanClientName,
      dhanClientUcc,
      dhanProfile,
      dhanFundLimit,
      zerodhaProfile,
      zerodhaMargins,
      upstoxProfile,
      upstoxFunds,
      iciciProfile,
      iciciFunds,
    ],
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        connectedAccounts={connectedAccountSummaries}
        onSelectBroker={(id) => void handleActivateBroker(id)}
        onOpenBrokerModal={() => setBrokerModalOpen(true)}
      />

      {/* Main Single-Page Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {zerodhaError && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span>
              <strong className="font-semibold text-amber-100">
                Zerodha Kite:
              </strong>{" "}
              {zerodhaError}
            </span>
            <button
              type="button"
              onClick={() => setBrokerModalOpen(true)}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Open Zerodha
            </button>
          </div>
        )}
        {angelSessionError && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span>
              <strong className="font-semibold text-amber-100">
                Angel One Session Expired:
              </strong>{" "}
              {angelSessionError}
            </span>
            <button
              type="button"
              onClick={() => setBrokerModalOpen(true)}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Re-login Angel One
            </button>
          </div>
        )}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Share Market Order Book &amp; Execution
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Monitor live-style stock order cards, place NSE/BSE equity orders,
              and connect your preferred broker app.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBrokerModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 sm:self-auto"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Connect Brokers ({connectedBrokers.length}/{catalog.length})
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Stock Market Order Cards Display */}
          <div className="order-2 lg:order-1 lg:col-span-8">
            <OrderCardsGrid
              orders={mergedOrders}
              tradeBook={angelTrades}
              connectedAccounts={connectedAccountSummaries}
              selectedBrokerFilter={selectedBrokerFilter}
              onSelectBrokerFilter={setSelectedBrokerFilter}
              syncingOrders={syncingAngelOrders}
              onSyncBrokerOrders={syncAngelOrdersAndTrades}
              onFetchOrderDetails={handleFetchAngelOrderDetails}
              loading={loading}
              onCancelOrder={handleCancelOrder}
              onModifyOrder={handleModifyOrder}
              onRepeatOrder={handleRepeatOrder}
              onDeleteOrder={handleDeleteOrder}
            />
          </div>

          {/* Sticky Place Order Form */}
          <div className="order-1 lg:sticky lg:top-20 lg:order-2 lg:col-span-4">
            <OrderForm
              key={prefill?.nonce ?? 0}
              activeBroker={activeBroker}
              connectedAccounts={connectedAccountSummaries}
              onOpenBrokerModal={() => setBrokerModalOpen(true)}
              onSubmitOrder={handlePlaceOrder}
              prefill={prefill}
            />
          </div>
        </div>
      </main>

      {brokerModalOpen && (
        <BrokerConnectModal
          isOpen={brokerModalOpen}
          onClose={() => setBrokerModalOpen(false)}
          catalog={catalog}
          connectedBrokers={connectedBrokers}
          activeBrokerId={activeBrokerId}
          snapshot={modalSnapshot}
          onSaveGrowwCredentials={handleSaveGrowwCredentials}
          onConnect={handleConnectBroker}
          onRefreshAngelOne={handleRefreshAngelOne}
          onActivate={handleActivateBroker}
          onDisconnect={handleDisconnectBroker}
          onReload={() => void loadDashboard()}
        />
      )}
    </div>
  );
}
