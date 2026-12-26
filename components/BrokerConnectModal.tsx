"use client";

import { useMemo, useState } from "react";
import type { BrokerId, BrokerInfo, ConnectedBroker } from "@/lib/types";
import { BrokerLogo } from "./icons/BrokerLogos";
import type { BrokerModalSnapshot } from "./TradingDashboard";

interface BrokerConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: BrokerInfo[];
  connectedBrokers: ConnectedBroker[];
  activeBrokerId: BrokerId | null;
  snapshot: BrokerModalSnapshot;
  onSaveGrowwCredentials: (
    clientId: string,
    apiKey: string,
    totpSecret: string,
  ) => void | Promise<void>;
  onConnect: (
    brokerId: BrokerId,
    clientId: string,
    credentials?: {
      password?: string;
      apiKey?: string;
      totpSecret?: string;
      totp?: string;
    },
  ) => Promise<void>;
  onRefreshAngelOne: () => Promise<void>;
  onActivate: (brokerId: BrokerId) => Promise<void>;
  onDisconnect: (brokerId: BrokerId) => Promise<void>;
  onReload?: () => void;
}

type BrokerFilter = "ALL" | "POPULAR" | "CONNECTED";

export function BrokerConnectModal({
  isOpen,
  onClose,
  catalog,
  connectedBrokers,
  activeBrokerId,
  snapshot,
  onSaveGrowwCredentials,
  onConnect,
  onRefreshAngelOne,
  onActivate,
  onDisconnect,
  onReload,
}: BrokerConnectModalProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<BrokerFilter>("ALL");
  const [selectedBroker, setSelectedBroker] = useState<BrokerInfo | null>(null);
  const [clientId, setClientId] = useState("");
  const [password, setPassword] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showTotpSecret, setShowTotpSecret] = useState(false);
  const [angelStepsDone, setAngelStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [angelStage, setAngelStage] = useState<"steps" | "form" | "profile">(
    "steps",
  );
  const [editAngelSaved, setEditAngelSaved] = useState(false);
  const [growwStepsDone, setGrowwStepsDone] = useState({
    s1: false,
    s2: false,
  });
  const [growwStage, setGrowwStage] = useState<
    "steps" | "form" | "connect" | "connected"
  >("form");
  const [dhanStepsDone, setDhanStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
    s4: false,
  });
  const [dhanStage, setDhanStage] = useState<"steps" | "form" | "connected">(
    "steps",
  );
  const [zerodhaStepsDone, setZerodhaStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [zerodhaStage, setZerodhaStage] = useState<
    "steps" | "form" | "connect" | "connected"
  >("steps");
  const [apiSecret, setApiSecret] = useState("");
  const [showApiSecret, setShowApiSecret] = useState(false);
  const [upstoxStepsDone, setUpstoxStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
    s4: false,
    s5: false,
    s6: false,
  });
  const [upstoxStage, setUpstoxStage] = useState<"steps" | "form" | "connected">(
    "steps",
  );
  const [iciciStepsDone, setIciciStepsDone] = useState({
    s1: false,
    s2: false,
  });
  const [iciciStage, setIciciStage] = useState<
    "steps" | "form" | "session" | "connected"
  >("steps");
  const [iciciApiSession, setIciciApiSession] = useState("");
  const [hdfcStepsDone, setHdfcStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [hdfcStage, setHdfcStage] = useState<
    "steps" | "credentials" | "otp" | "pin" | "connected"
  >("steps");
  const [hdfcTokenId, setHdfcTokenId] = useState("");
  const [hdfcOtpMsg, setHdfcOtpMsg] = useState<string | null>(null);
  const [hdfcOtp, setHdfcOtp] = useState("");
  const [hdfcQuestion, setHdfcQuestion] = useState("Please enter your PIN");
  const [hdfcPin, setHdfcPin] = useState("");
  const [kotakStepsDone, setKotakStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
    s4: false,
  });
  const [kotakStage, setKotakStage] = useState<"steps" | "form" | "connected">(
    "steps",
  );
  const [kotakMobile, setKotakMobile] = useState("");
  const [fpStepsDone, setFpStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
    s4: false,
  });
  const [fpStage, setFpStage] = useState<"steps" | "form" | "connected">(
    "steps",
  );
  const [fpUserId, setFpUserId] = useState("");
  const [fyersStepsDone, setFyersStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [fyersStage, setFyersStage] = useState<
    "steps" | "form" | "connect" | "connected"
  >("steps");
  const [fyersRedirectUri, setFyersRedirectUri] = useState("");
  const [motilalStepsDone, setMotilalStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [motilalStage, setMotilalStage] = useState<
    "steps" | "form" | "connected"
  >("steps");
  const [motilalTwoFA, setMotilalTwoFA] = useState("");
  const [aliceStepsDone, setAliceStepsDone] = useState({
    s1: false,
    s2: false,
    s3: false,
  });
  const [aliceStage, setAliceStage] = useState<
    "steps" | "form" | "connect" | "connected"
  >("steps");
  const [refreshingAngel, setRefreshingAngel] = useState(false);
  const [angelInfoMsg, setAngelInfoMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<BrokerId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const angelMeta = snapshot.angelone?.meta;
  const angelProfile = snapshot.angelone?.profile;
  const growwMeta = snapshot.groww?.meta;
  const growwUser = snapshot.groww?.user;
  const growwMargins = snapshot.groww?.margins;
  const dhanMeta = snapshot.dhan?.meta;
  const dhanClientName = snapshot.dhan?.clientName;
  const dhanClientUcc = snapshot.dhan?.clientUcc;
  const dhanProfile = snapshot.dhan?.profile;
  const dhanFundLimit = snapshot.dhan?.fundLimit;
  const zerodhaMeta = snapshot.zerodha?.meta;
  const zerodhaProfile = snapshot.zerodha?.profile;
  const zerodhaMargins = snapshot.zerodha?.margins;
  const upstoxMeta = snapshot.upstox?.meta;
  const upstoxProfile = snapshot.upstox?.profile;
  const upstoxFunds = snapshot.upstox?.funds;
  const iciciMeta = snapshot.icicidirect?.meta;
  const iciciProfile = snapshot.icicidirect?.profile;
  const iciciFunds = snapshot.icicidirect?.funds;
  const hdfcMeta = snapshot.hdfcsky?.meta;
  const kotakMeta = snapshot.kotakneo?.meta;
  const kotakLimits = snapshot.kotakneo?.limits;
  const fpMeta = snapshot["5paisa"]?.meta;
  const fpMargin = snapshot["5paisa"]?.margin;
  const fyersMeta = snapshot.fyers?.meta;
  const fyersProfile = snapshot.fyers?.profile;
  const fyersFunds = snapshot.fyers?.funds;
  const motilalMeta = snapshot.motilal?.meta;
  const motilalProfile = snapshot.motilal?.profile;
  const motilalMargins = snapshot.motilal?.margins;
  const aliceMeta = snapshot.aliceblue?.meta;
  const aliceProfile = snapshot.aliceblue?.profile;
  const aliceLimits = snapshot.aliceblue?.limits;

  const connectedMap = useMemo(() => {
    const map = new Map<BrokerId, ConnectedBroker>();
    for (const item of connectedBrokers) {
      map.set(item.brokerId, item);
    }
    return map;
  }, [connectedBrokers]);

  const filteredBrokers = useMemo(() => {
    return catalog.filter((broker) => {
      const matchesSearch =
        broker.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        broker.tagline.toLowerCase().includes(search.trim().toLowerCase());
      if (!matchesSearch) return false;
      if (filter === "POPULAR") return broker.popular;
      if (filter === "CONNECTED") return connectedMap.has(broker.id);
      return true;
    });
  }, [catalog, search, filter, connectedMap]);

  if (!isOpen) return null;

  const openBrokerAuth = (broker: BrokerInfo) => {
    setErrorMsg(null);
    setAngelInfoMsg(null);
    setSelectedBroker(broker);
    setShowPassword(false);
    setShowApiKey(false);
    setShowTotpSecret(false);
    setEditAngelSaved(false);
    const existing = connectedMap.get(broker.id);

    if (broker.id === "angelone") {
      setClientId(angelMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setTotpSecret("");
      setAngelStepsDone({
        s1: Boolean(angelMeta?.clientId ?? existing?.clientId),
        s2: Boolean(angelMeta?.hasApiKey ?? existing?.hasApiKey),
        s3: Boolean(angelMeta?.hasJwtToken ?? existing?.hasTotpSecret),
      });
      setAngelStage(
        angelMeta?.hasJwtToken ? "profile" : existing ? "form" : "steps",
      );
      return;
    }

    if (broker.id === "groww") {
      setClientId(growwMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setTotpSecret("");
      setTotpCode("");
      setGrowwStepsDone({
        s1: Boolean(growwMeta?.clientId ?? existing?.clientId),
        s2: Boolean(growwMeta?.hasAccessToken ?? existing?.hasApiKey),
      });
      setGrowwStage(
        growwMeta?.hasAccessToken
          ? "connected"
          : growwMeta?.clientId &&
              growwMeta?.hasApiKey &&
              growwMeta?.hasTotpSecret
            ? "connect"
            : "form",
      );
      return;
    }

    if (broker.id === "dhan") {
      setClientId(dhanMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setTotpSecret("");
      setTotpCode("");
      setDhanStepsDone({
        s1: Boolean(dhanMeta?.clientId ?? existing?.clientId),
        s2: Boolean(dhanMeta?.hasTotpSecret ?? existing?.hasTotpSecret),
        s3: Boolean(dhanMeta?.hasTotpSecret ?? existing?.hasTotpSecret),
        s4: Boolean(dhanMeta?.hasTotpSecret ?? existing?.hasTotpSecret),
      });
      setDhanStage(
        dhanMeta?.hasAccessToken
          ? "connected"
          : dhanMeta?.clientId && dhanMeta?.hasTotpSecret
            ? "form"
            : "steps",
      );
      return;
    }

    if (broker.id === "zerodha") {
      setClientId(zerodhaMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      setZerodhaStepsDone({
        s1: Boolean(zerodhaMeta?.hasApiKey ?? existing?.hasApiKey),
        s2: Boolean(zerodhaMeta?.hasApiSecret ?? existing?.hasApiSecret),
        s3: Boolean(zerodhaMeta?.hasAccessToken),
      });
      setZerodhaStage(
        zerodhaMeta?.hasAccessToken
          ? "connected"
          : zerodhaMeta?.hasApiKey && zerodhaMeta?.hasApiSecret
            ? "connect"
            : "steps",
      );
      return;
    }

    if (broker.id === "upstox") {
      setClientId(upstoxMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(upstoxMeta?.hasApiKey && upstoxMeta?.hasTotpSecret);
      setUpstoxStepsDone({
        s1: hasSaved,
        s2: hasSaved,
        s3: hasSaved,
        s4: hasSaved,
        s5: hasSaved,
        s6: hasSaved,
      });
      setUpstoxStage(
        upstoxMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "form"
            : "steps",
      );
      return;
    }

    if (broker.id === "icicidirect") {
      setClientId(iciciMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      setIciciApiSession("");
      const hasSaved = Boolean(iciciMeta?.hasApiKey && iciciMeta?.hasApiSecret);
      setIciciStepsDone({
        s1: hasSaved,
        s2: Boolean(iciciMeta?.hasTotpSecret),
      });
      setIciciStage(
        iciciMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "session"
            : "steps",
      );
      return;
    }

    if (broker.id === "hdfcsky") {
      setClientId(hdfcMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      setHdfcTokenId("");
      setHdfcOtp("");
      setHdfcPin("");
      setHdfcOtpMsg(null);
      const hasSaved = Boolean(hdfcMeta?.hasApiKey && hdfcMeta?.hasApiSecret);
      setHdfcStepsDone({
        s1: hasSaved,
        s2: hasSaved,
        s3: hasSaved,
      });
      setHdfcStage(
        hdfcMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "credentials"
            : "steps",
      );
      return;
    }

    if (broker.id === "kotakneo") {
      setClientId(kotakMeta?.clientId ?? existing?.clientId ?? "");
      setKotakMobile(kotakMeta?.mobileNumber ?? "");
      setPassword("");
      setApiKey("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(
        kotakMeta?.clientId &&
          kotakMeta?.mobileNumber &&
          kotakMeta?.hasApiKey &&
          kotakMeta?.hasTotpSecret,
      );
      setKotakStepsDone({
        s1: Boolean(kotakMeta?.hasApiKey),
        s2: Boolean(kotakMeta?.hasTotpSecret),
        s3: Boolean(kotakMeta?.clientId && kotakMeta?.mobileNumber),
        s4: hasSaved,
      });
      setKotakStage(
        kotakMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "form"
            : "steps",
      );
      return;
    }

    if (broker.id === "5paisa") {
      setClientId(fpMeta?.clientId ?? existing?.clientId ?? "");
      setFpUserId(fpMeta?.userId ?? "");
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(
        fpMeta?.clientId &&
          fpMeta?.userId &&
          fpMeta?.hasApiKey &&
          fpMeta?.hasApiSecret &&
          fpMeta?.hasTotpSecret,
      );
      setFpStepsDone({
        s1: Boolean(fpMeta?.hasApiKey && fpMeta?.hasApiSecret),
        s2: Boolean(fpMeta?.hasTotpSecret),
        s3: Boolean(fpMeta?.clientId),
        s4: hasSaved,
      });
      setFpStage(
        fpMeta?.hasAccessToken ? "connected" : hasSaved ? "form" : "steps",
      );
      return;
    }

    if (broker.id === "aliceblue") {
      setClientId(aliceMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(aliceMeta?.hasApiKey && aliceMeta?.hasApiSecret);
      setAliceStepsDone({
        s1: hasSaved,
        s2: hasSaved,
        s3: hasSaved,
      });
      setAliceStage(
        aliceMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "connect"
            : "steps",
      );
      return;
    }

    if (broker.id === "fyers") {
      setClientId(fyersMeta?.clientId ?? existing?.clientId ?? "");
      setFyersRedirectUri(
        fyersMeta?.redirectUri ??
          (typeof window !== "undefined"
            ? `${window.location.origin}/api/brokers/fyers/callback`
            : "http://localhost:3000/api/brokers/fyers/callback"),
      );
      setPassword("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(fyersMeta?.hasApiKey && fyersMeta?.hasApiSecret);
      setFyersStepsDone({
        s1: hasSaved,
        s2: hasSaved,
        s3: Boolean(fyersMeta?.hasTotpSecret),
      });
      setFyersStage(
        fyersMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "connect"
            : "steps",
      );
      return;
    }

    if (broker.id === "motilal") {
      setClientId(motilalMeta?.clientId ?? existing?.clientId ?? "");
      setPassword("");
      setMotilalTwoFA("");
      setApiKey("");
      setApiSecret("");
      setTotpSecret("");
      setTotpCode("");
      const hasSaved = Boolean(
        motilalMeta?.clientId &&
          motilalMeta?.hasApiKey &&
          motilalMeta?.hasApiSecret &&
          motilalMeta?.hasTotpSecret,
      );
      setMotilalStepsDone({
        s1: Boolean(motilalMeta?.hasApiKey && motilalMeta?.hasApiSecret),
        s2: Boolean(motilalMeta?.hasTotpSecret),
        s3: hasSaved,
      });
      setMotilalStage(
        motilalMeta?.hasAccessToken
          ? "connected"
          : hasSaved
            ? "form"
            : "steps",
      );
      return;
    }

    setClientId(existing?.clientId ?? "");
    setPassword("");
    setApiKey("");
    setTotpSecret("");
    setTotpCode("");
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBroker) return;

    if (!clientId.trim() && selectedBroker.id !== "upstox") {
      setErrorMsg("Enter your Broker Client ID.");
      return;
    }

    if (selectedBroker.id === "angelone") {
      const existingAngel = connectedMap.get("angelone");
      if (!password.trim()) {
        setErrorMsg("Enter your 4-digit Angel One MPIN / Password.");
        return;
      }
      if (!apiKey.trim() && !existingAngel?.hasApiKey) {
        setErrorMsg("Paste your Angel One SmartAPI Key (X-PrivateKey).");
        return;
      }
      if (!totpSecret.trim() && !existingAngel?.hasTotpSecret) {
        setErrorMsg("Paste your base32 TOTP Secret Key (or 6-digit TOTP).");
        return;
      }
    } else if (selectedBroker.id === "groww") {
      if (!apiKey.trim() && !growwMeta?.hasApiKey) {
        setErrorMsg("Paste your Groww TOTP Token.");
        return;
      }
      if (!totpSecret.trim() && !growwMeta?.hasTotpSecret) {
        setErrorMsg("Paste your Groww TOTP Secret Key.");
        return;
      }
    } else if (selectedBroker.id === "dhan") {
      if (!password.trim()) {
        setErrorMsg("Enter your Dhan PIN.");
        return;
      }
      if (!totpSecret.trim() && !dhanMeta?.hasTotpSecret) {
        setErrorMsg("Paste your Dhan TOTP Secret Key.");
        return;
      }
    } else if (selectedBroker.id === "upstox") {
      if (!apiKey.trim() && !upstoxMeta?.hasApiKey) {
        setErrorMsg("Enter your Upstox API Key.");
        return;
      }
      if (!totpSecret.trim() && !upstoxMeta?.hasTotpSecret) {
        setErrorMsg("Paste your Upstox TOTP Secret Key.");
        return;
      }
      if (!password.trim()) {
        setErrorMsg("Enter your 6-digit Upstox PIN.");
        return;
      }
    } else if (selectedBroker.authType === "apikey" && !apiKey.trim()) {
      setErrorMsg("Enter your API Key.");
      return;
    }

    setBusyId(selectedBroker.id);
    setErrorMsg(null);
    try {
      await onConnect(selectedBroker.id, clientId.trim(), {
        password: password.trim() || undefined,
        apiKey: apiKey.trim() || undefined,
        totpSecret: totpSecret.trim() || undefined,
        totp: totpCode.trim() || undefined,
      });
      if (selectedBroker.id === "angelone") {
        setAngelStage("profile");
        setAngelInfoMsg("Logged in via SmartAPI & profile synced.");
      } else if (selectedBroker.id === "groww") {
        setGrowwStage("connected");
      } else if (selectedBroker.id === "dhan") {
        setPassword("");
        setDhanStage("connected");
      } else if (selectedBroker.id === "upstox") {
        setPassword("");
        setUpstoxStage("connected");
      } else {
        setSelectedBroker(null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to connect broker.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshAngel = async () => {
    setRefreshingAngel(true);
    setErrorMsg(null);
    setAngelInfoMsg(null);
    try {
      await onRefreshAngelOne();
      setAngelInfoMsg("Profile synced using stored JWT / Refresh Token.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to refresh Angel One.",
      );
    } finally {
      setRefreshingAngel(false);
    }
  };

  const handleActivate = async (brokerId: BrokerId) => {
    setBusyId(brokerId);
    setErrorMsg(null);
    try {
      await onActivate(brokerId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to switch active broker.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDisconnect = async (brokerId: BrokerId) => {
    setBusyId(brokerId);
    setErrorMsg(null);
    try {
      await onDisconnect(brokerId);
      if (selectedBroker?.id === brokerId) {
        setSelectedBroker(null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to disconnect broker.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleZerodhaKiteLogin = async (opts?: {
    apiKey?: string;
    apiSecret?: string;
  }) => {
    setBusyId("zerodha");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/brokers/zerodha/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: opts?.apiKey,
          apiSecret: opts?.apiSecret,
        }),
      });
      const data = (await res.json()) as {
        loginUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.loginUrl) {
        throw new Error(data.error ?? "Failed to initiate Zerodha Kite login.");
      }
      window.location.href = data.loginUrl;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to start Zerodha login.",
      );
      setBusyId(null);
    }
  };

  const handleIciciGetLoginUrl = async () => {
    setErrorMsg(null);
    if (!apiKey.trim() && !iciciMeta?.hasApiKey) {
      setErrorMsg("Enter your ICICI Direct App Key (API Key).");
      return;
    }
    if (!apiSecret.trim() && !iciciMeta?.hasApiSecret) {
      setErrorMsg("Enter your ICICI Direct Secret Key (API Secret).");
      return;
    }
    setBusyId("icicidirect");
    try {
      const res = await fetch("/api/brokers/icicidirect/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
          totpSecret: totpSecret.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        loginUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.loginUrl) {
        throw new Error(data.error ?? "Failed to save ICICI credentials.");
      }
      window.open(data.loginUrl, "_blank", "noopener,noreferrer");
      setIciciStage("session");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "ICICI Direct setup failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleIciciConnectSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!iciciApiSession.trim()) {
      setErrorMsg("Paste the API_Session value from the ICICI redirect URL.");
      return;
    }
    setBusyId("icicidirect");
    try {
      const res = await fetch("/api/brokers/icicidirect/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
          totpSecret: totpSecret.trim() || undefined,
          apiSession: iciciApiSession.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "ICICI session exchange failed.");
      }
      setIciciApiSession("");
      setIciciStage("connected");
      onReload?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "ICICI session exchange failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleHdfcSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!clientId.trim()) {
      setErrorMsg("Enter your HDFC Sky Username.");
      return;
    }
    if (!apiKey.trim() && !hdfcMeta?.hasApiKey) {
      setErrorMsg("Enter your HDFC Sky API Key.");
      return;
    }
    if (!apiSecret.trim() && !hdfcMeta?.hasApiSecret) {
      setErrorMsg("Enter your HDFC Sky API Secret.");
      return;
    }
    setBusyId("hdfcsky");
    try {
      const res = await fetch("/api/brokers/hdfcsky/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_otp",
          username: clientId.trim(),
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        tokenId?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.tokenId) {
        throw new Error(data.error ?? "Failed to send HDFC Sky OTP.");
      }
      setHdfcTokenId(data.tokenId);
      setHdfcOtpMsg(
        data.message || "OTP sent to your registered mobile/email.",
      );
      setHdfcOtp("");
      setHdfcStage("otp");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send HDFC Sky OTP.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleHdfcResendOtp = async () => {
    setErrorMsg(null);
    setBusyId("hdfcsky");
    try {
      const res = await fetch("/api/brokers/hdfcsky/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resend_otp",
          apiKey: apiKey.trim() || undefined,
          tokenId: hdfcTokenId,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to resend OTP.");
      }
      setHdfcOtpMsg(
        data.message || "OTP resent to your registered mobile/email.",
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to resend OTP.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleHdfcVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!hdfcOtp.trim()) {
      setErrorMsg("Enter the OTP sent to your mobile/email.");
      return;
    }
    setBusyId("hdfcsky");
    try {
      const res = await fetch("/api/brokers/hdfcsky/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_otp",
          apiKey: apiKey.trim() || undefined,
          tokenId: hdfcTokenId,
          otp: hdfcOtp.trim(),
        }),
      });
      const data = (await res.json()) as {
        question?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Invalid OTP.");
      }
      setHdfcQuestion(data.question || "Please enter your PIN");
      setHdfcPin("");
      setHdfcStage("pin");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid OTP.");
    } finally {
      setBusyId(null);
    }
  };

  const handleHdfcVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!hdfcPin.trim()) {
      setErrorMsg("Enter your HDFC Sky security PIN.");
      return;
    }
    setBusyId("hdfcsky");
    try {
      const res = await fetch("/api/brokers/hdfcsky/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_pin",
          username: clientId.trim(),
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
          tokenId: hdfcTokenId,
          answer: hdfcPin.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "PIN verification failed.");
      }
      setHdfcPin("");
      setHdfcOtp("");
      setHdfcStage("connected");
      onReload?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "PIN verification failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleKotakConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!clientId.trim() && !kotakMeta?.clientId) {
      setErrorMsg("Enter your Kotak Neo UCC (Client Code).");
      return;
    }
    if (!kotakMobile.trim() && !kotakMeta?.mobileNumber) {
      setErrorMsg("Enter your registered mobile number.");
      return;
    }
    if (!apiKey.trim() && !kotakMeta?.hasApiKey) {
      setErrorMsg("Paste your Kotak Neo API Access Token.");
      return;
    }
    if (!totpSecret.trim() && !kotakMeta?.hasTotpSecret) {
      setErrorMsg("Paste your Kotak Neo TOTP Secret Key.");
      return;
    }
    if (!password.trim()) {
      setErrorMsg("Enter your 6-digit Kotak Neo MPIN.");
      return;
    }
    setBusyId("kotakneo");
    try {
      const res = await fetch("/api/brokers/kotakneo/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ucc: clientId.trim() || undefined,
          mobileNumber: kotakMobile.trim() || undefined,
          apiKey: apiKey.trim() || undefined,
          totpSecret: totpSecret.trim() || undefined,
          mpin: password.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Kotak Neo login failed.");
      }
      setPassword("");
      setKotakStage("connected");
      onReload?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Kotak Neo login failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleFivePaisaConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!clientId.trim() && !fpMeta?.clientId) {
      setErrorMsg("Enter your 5paisa Client Code.");
      return;
    }
    if (!fpUserId.trim() && !fpMeta?.userId) {
      setErrorMsg("Enter your 5paisa User ID.");
      return;
    }
    if (!apiKey.trim() && !fpMeta?.hasApiKey) {
      setErrorMsg("Paste your 5paisa User Key (API Key).");
      return;
    }
    if (!apiSecret.trim() && !fpMeta?.hasApiSecret) {
      setErrorMsg("Paste your 5paisa Encryption Key (API Secret).");
      return;
    }
    if (!totpSecret.trim() && !fpMeta?.hasTotpSecret) {
      setErrorMsg("Paste your 5paisa TOTP Secret Key.");
      return;
    }
    if (!password.trim()) {
      setErrorMsg("Enter your 5paisa PIN (MPIN).");
      return;
    }
    setBusyId("5paisa");
    try {
      const res = await fetch("/api/brokers/5paisa/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientId.trim() || undefined,
          userId: fpUserId.trim() || undefined,
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
          totpSecret: totpSecret.trim() || undefined,
          pin: password.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "5paisa login failed.");
      }
      setPassword("");
      setFpStage("connected");
      onReload?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "5paisa login failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAliceLogin = async (opts?: {
    apiKey?: string;
    apiSecret?: string;
  }) => {
    setBusyId("aliceblue");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/brokers/aliceblue/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: opts?.apiKey,
          apiSecret: opts?.apiSecret,
        }),
      });
      const data = (await res.json()) as { loginUrl?: string; error?: string };
      if (!res.ok || !data.loginUrl) {
        throw new Error(data.error ?? "Failed to initiate Alice Blue login.");
      }
      window.location.href = data.loginUrl;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to initiate Alice Blue login.",
      );
      setBusyId(null);
    }
  };

  const handleFyersRedirectLogin = async (opts?: {
    apiKey?: string;
    apiSecret?: string;
    redirectUri?: string;
    totpSecret?: string;
  }) => {
    setBusyId("fyers");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/brokers/fyers/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: opts?.apiKey,
          apiSecret: opts?.apiSecret,
          redirectUri: opts?.redirectUri,
          totpSecret: opts?.totpSecret,
        }),
      });
      const data = (await res.json()) as { loginUrl?: string; error?: string };
      if (!res.ok || !data.loginUrl) {
        throw new Error(data.error ?? "Failed to initiate Fyers login.");
      }
      window.location.href = data.loginUrl;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to initiate Fyers login.",
      );
      setBusyId(null);
    }
  };

  const handleMotilalConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!clientId.trim() && !motilalMeta?.clientId) {
      setErrorMsg("Enter your Motilal Oswal Login ID (Client Code).");
      return;
    }
    if (!apiKey.trim() && !motilalMeta?.hasApiKey) {
      setErrorMsg("Paste your Motilal Oswal API Key.");
      return;
    }
    if (!apiSecret.trim() && !motilalMeta?.hasApiSecret) {
      setErrorMsg("Paste your Motilal Oswal API Secret Key.");
      return;
    }
    if (!totpSecret.trim() && !motilalMeta?.hasTotpSecret) {
      setErrorMsg("Paste your Motilal Oswal TOTP Secret Key.");
      return;
    }
    if (!password) {
      setErrorMsg("Enter your Motilal Oswal trading password.");
      return;
    }
    if (!motilalTwoFA.trim()) {
      setErrorMsg("Enter your PAN or DOB (dd/mm/yyyy) for 2FA.");
      return;
    }
    setBusyId("motilal");
    try {
      const res = await fetch("/api/brokers/motilal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userid: clientId.trim() || undefined,
          apiKey: apiKey.trim() || undefined,
          apiSecret: apiSecret.trim() || undefined,
          totpSecret: totpSecret.trim() || undefined,
          password,
          twoFA: motilalTwoFA.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Motilal Oswal login failed.");
      }
      setPassword("");
      setMotilalTwoFA("");
      setMotilalStage("connected");
      onReload?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Motilal Oswal login failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-broker-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <h2
                id="connect-broker-title"
                className="text-lg font-semibold tracking-tight text-white"
              >
                Connect Stock Broker Apps
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                {connectedBrokers.length} Connected
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Select a broker app to link your trading account for one-click
              order routing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          {selectedBroker ? (
            <div
              className={`mx-auto rounded-2xl border border-slate-700/80 bg-slate-800/60 p-6 ${
                selectedBroker.id === "angelone" ||
                selectedBroker.id === "groww" ||
                selectedBroker.id === "dhan" ||
                selectedBroker.id === "zerodha" ||
                selectedBroker.id === "upstox" ||
                selectedBroker.id === "icicidirect" ||
                selectedBroker.id === "hdfcsky" ||
                selectedBroker.id === "kotakneo" ||
                selectedBroker.id === "5paisa" ||
                selectedBroker.id === "fyers" ||
                selectedBroker.id === "motilal" ||
                selectedBroker.id === "aliceblue"
                  ? "max-w-2xl"
                  : "max-w-lg"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedBroker(null);
                  setErrorMsg(null);
                }}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
              >
                ← Back to all broker apps
              </button>

              <div className="flex items-center gap-4 border-b border-slate-700/70 pb-4">
                <BrokerLogo brokerId={selectedBroker.id} size={52} />
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {selectedBroker.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedBroker.id === "angelone"
                      ? angelStage === "steps"
                        ? "First-Time Setup Steps (SmartAPI)"
                        : angelStage === "profile"
                          ? "Connected via SmartAPI (Keys stored in MySQL)"
                          : "First-Time SmartAPI Login (Generates JWT & Refresh Token)"
                      : selectedBroker.id === "groww"
                        ? growwStage === "steps"
                          ? "First-Time Setup Steps (Groww Trading API)"
                          : growwStage === "connect"
                            ? "Ready to Connect (Auto-TOTP via Backend)"
                            : growwStage === "connected"
                              ? "Groww Access Token Active"
                              : "Enter Groww Credentials to Connect"
                        : selectedBroker.id === "dhan"
                          ? dhanStage === "steps"
                            ? "First-Time Setup Steps (DhanHQ TOTP)"
                            : dhanStage === "connected"
                              ? "Dhan Access Token Active"
                              : "Connect with Client ID, TOTP Secret & PIN"
                          : selectedBroker.id === "zerodha"
                            ? zerodhaStage === "steps"
                              ? "First-Time Setup Steps (Kite Connect v3)"
                              : zerodhaStage === "connect"
                                ? "Login via Zerodha Kite OAuth"
                                : zerodhaStage === "connected"
                                  ? "Connected via Kite Connect v3"
                                  : "Enter Kite API Key & API Secret"
                            : selectedBroker.id === "upstox"
                              ? upstoxStage === "steps"
                                ? "First-Time Setup Steps (Upstox TOTP)"
                                : upstoxStage === "connected"
                                  ? "Upstox Access Token Active"
                                  : "Connect with API Key, TOTP Secret & PIN"
                              : selectedBroker.id === "icicidirect"
                                ? iciciStage === "steps"
                                  ? "First-Time Setup Steps (Breeze API)"
                                  : iciciStage === "session"
                                    ? "Paste API_Session to Complete Login"
                                    : iciciStage === "connected"
                                      ? "Connected via Breeze API"
                                      : "Enter Breeze App Key & Secret"
                                : selectedBroker.id === "hdfcsky"
                                  ? hdfcStage === "steps"
                                    ? "First-Time Setup Steps (HDFC Sky Open API)"
                                    : hdfcStage === "otp"
                                      ? "Enter OTP Sent to Mobile / Email"
                                      : hdfcStage === "pin"
                                        ? "Verify 2FA / Security PIN"
                                        : hdfcStage === "connected"
                                          ? "HDFC Sky Access Token Active"
                                          : "Enter Username, API Key & API Secret"
                                  : selectedBroker.id === "kotakneo"
                                    ? kotakStage === "steps"
                                      ? "First-Time Setup Steps (Kotak Neo Trade API)"
                                      : kotakStage === "connected"
                                        ? "Trading Session Active (Dynamic Base URL)"
                                        : "Connect with UCC, Mobile, Token, TOTP & MPIN"
                                    : selectedBroker.id === "5paisa"
                                      ? fpStage === "steps"
                                        ? "First-Time Setup Steps (5paisa Xstream API)"
                                        : fpStage === "connected"
                                          ? "5paisa Access Token Active"
                                          : "Connect with User Key, Encryption Key, TOTP & PIN"
                                      : selectedBroker.id === "fyers"
                                        ? fyersStage === "steps"
                                          ? "First-Time Setup Steps (Fyers API v3)"
                                          : fyersStage === "connect"
                                            ? "Login via Fyers OAuth Redirect"
                                            : fyersStage === "connected"
                                              ? "Connected via Fyers API v3"
                                              : "Enter Fyers App ID & Secret"
                                        : selectedBroker.id === "motilal"
                                          ? motilalStage === "steps"
                                            ? "First-Time Setup Steps (Motilal Oswal Open API)"
                                            : motilalStage === "connected"
                                              ? "Motilal Oswal AuthToken Active"
                                              : "Connect with API Keys, TOTP, Password & 2FA"
                                          : selectedBroker.id === "aliceblue"
                                            ? aliceStage === "steps"
                                              ? "First-Time Setup Steps (Alice Blue ANT API)"
                                              : aliceStage === "connect"
                                                ? "Login via Alice Blue OAuth Redirect"
                                                : aliceStage === "connected"
                                                  ? "Connected via Alice Blue ANT API"
                                                  : "Enter Alice Blue App Code & App Secret"
                                            : selectedBroker.tagline}
                  </p>
                </div>
              </div>

              {selectedBroker.id === "angelone" && angelStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            angelStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {angelStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Log In to SmartAPI Portal
                        </span>
                      </button>

                      <a
                        href="https://smartapi.angelone.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open SmartAPI Portal ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Log in with your Angel One Client ID (active trading
                      account required).
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s2: !s.s2 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            angelStepsDone.s2
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {angelStepsDone.s2 ? "✓" : "2"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 2 — Create App &amp; Generate API Key
                        </span>
                      </button>

                      <a
                        href="https://smartapi.angelone.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s2: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Create App on SmartAPI ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Create An App → Type:{" "}
                      <span className="text-slate-200">Trading API</span> • Name
                      (no spaces) • Redirect:{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        http://127.0.0.1
                      </code>{" "}
                      → Copy <span className="text-slate-200">API Key</span>.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s3: !s.s3 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            angelStepsDone.s3
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {angelStepsDone.s3 ? "✓" : "3"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 3 — Enable TOTP &amp; Save Secret Key
                        </span>
                      </button>

                      <a
                        href="https://smartapi.angelone.in/enable-totp"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setAngelStepsDone((s) => ({ ...s, s3: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open TOTP Setup ↗
                      </a>
                    </div>
                    <p className="mt-2 ml-8 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      Save the base32 Secret Key below the QR code (shown once,
                      not the 6-digit OTP).
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setAngelStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "angelone" && angelStage === "profile" ? (
                <div className="mt-5 space-y-4">
                  {angelInfoMsg && (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                      {angelInfoMsg}
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {angelProfile?.name ||
                            angelMeta?.clientId ||
                            "Angel One Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Client:{" "}
                          {angelProfile?.clientcode ?? angelMeta?.clientId}
                          {angelProfile?.brokerid
                            ? ` • ${angelProfile.brokerid}`
                            : ""}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        TOKEN READY
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Exchanges: </span>
                        <span className="font-mono text-[11px]">
                          {Array.isArray(angelProfile?.exchanges)
                            ? angelProfile.exchanges.join(", ")
                            : (angelProfile?.exchanges ?? "NSE, BSE")}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Products: </span>
                        <span className="font-mono text-[11px]">
                          {Array.isArray(angelProfile?.products)
                            ? angelProfile.products.join(", ")
                            : (angelProfile?.products ??
                              "DELIVERY, INTRADAY")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDisconnect("angelone")}
                        disabled={busyId === "angelone"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setAngelStage("form");
                        }}
                        className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                      >
                        Re-login
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleRefreshAngel}
                      disabled={refreshingAngel}
                      className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {refreshingAngel
                        ? "Syncing..."
                        : "Refresh Profile (Use Refresh Token)"}
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "angelone" ? (
                <form onSubmit={handleConnectSubmit} className="mt-5 space-y-3.5">
                  {(() => {
                    const existingAngel = connectedMap.get("angelone");
                    const hasSavedBase =
                      Boolean(clientId.trim()) &&
                      Boolean(existingAngel?.hasApiKey);
                    const showFullFields = !hasSavedBase || editAngelSaved;

                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">
                            {hasSavedBase && !editAngelSaved
                              ? "Saved Client ID & API Key will be reused automatically"
                              : "Enter your SmartAPI credentials"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setAngelStage("steps");
                            }}
                            className="shrink-0 text-xs font-medium text-sky-300 hover:underline"
                          >
                            ← View Steps
                          </button>
                        </div>

                        {hasSavedBase && !editAngelSaved && (
                          <div className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-900/75 px-3.5 py-2.5 text-xs">
                            <div className="space-y-0.5">
                              <div className="font-mono font-semibold text-white">
                                Client: {clientId}
                              </div>
                              <div className="text-[11px] text-emerald-300">
                                API Key: Saved{" "}
                                {existingAngel?.hasTotpSecret
                                  ? "• TOTP Secret: Saved"
                                  : ""}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditAngelSaved(true)}
                              className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
                            >
                              Edit
                            </button>
                          </div>
                        )}

                        <div
                          className={`grid grid-cols-1 gap-3 ${
                            showFullFields ? "sm:grid-cols-2" : ""
                          }`}
                        >
                          {showFullFields && (
                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-300">
                                Angel One Client Code
                              </label>
                              <input
                                type="text"
                                value={clientId}
                                onChange={(e) => setClientId(e.target.value)}
                                placeholder="e.g. A123456"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                              />
                            </div>
                          )}

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-300">
                              4-Digit PIN / Password
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="4-digit MPIN"
                                autoFocus={hasSavedBase && !editAngelSaved}
                                autoComplete="off"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="shrink-0 rounded-lg border border-slate-700 px-2 py-2 text-[11px] text-slate-300 hover:text-white"
                              >
                                {showPassword ? "Hide" : "Show"}
                              </button>
                            </div>
                          </div>
                        </div>

                        {showFullFields && (
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-300">
                              API Key (X-PrivateKey)
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type={showApiKey ? "text" : "password"}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder={
                                  existingAngel?.hasApiKey
                                    ? "API Key saved (leave blank to keep)"
                                    : "Paste API Key from SmartAPI"
                                }
                                autoComplete="off"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowApiKey((v) => !v)}
                                className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                              >
                                {showApiKey ? "Hide" : "Show"}
                              </button>
                            </div>
                          </div>
                        )}

                        {(showFullFields || !existingAngel?.hasTotpSecret) && (
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-300">
                              TOTP Secret Key (Base32) or 6-digit TOTP
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type={showTotpSecret ? "text" : "password"}
                                value={totpSecret}
                                onChange={(e) => setTotpSecret(e.target.value)}
                                placeholder={
                                  existingAngel?.hasTotpSecret
                                    ? "TOTP Secret saved (leave blank to keep)"
                                    : "Paste Base32 TOTP Secret Key"
                                }
                                autoComplete="off"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowTotpSecret((v) => !v)}
                                className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                              >
                                {showTotpSecret ? "Hide" : "Show"}
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("angelone") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("angelone")}
                        disabled={busyId === "angelone"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "angelone"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "angelone"
                        ? "Logging in to SmartAPI..."
                        : "Login & Save Tokens"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "groww" && growwStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Groww Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setGrowwStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            growwStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {growwStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Groww Account &amp; Trading API Subscription
                        </span>
                      </button>

                      <a
                        href="https://groww.in/user/profile/trading-apis"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setGrowwStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open Groww Trading APIs ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Active Groww trading account + Trading API subscription
                      required. Order placement APIs are included in the{" "}
                      <span className="text-emerald-300">Free Trial</span> plan
                      (no paid plan needed).
                    </p>
                  </div>

                  {/* Groww Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setGrowwStepsDone((s) => ({ ...s, s2: !s.s2 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            growwStepsDone.s2
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {growwStepsDone.s2 ? "✓" : "2"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 2 — Generate TOTP Token &amp; Secret
                        </span>
                      </button>

                      <a
                        href="https://groww.in/user/profile/trading-apis"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setGrowwStepsDone((s) => ({ ...s, s2: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Generate TOTP Token ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Use TOTP Flow for authentication — token does not expire
                      daily (no daily re-login required).
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setGrowwStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "groww" && growwStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {growwMeta?.sessionName || "Groww Trading Session"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          UCC:{" "}
                          {growwUser?.ucc ?? growwMeta?.clientId ?? clientId}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        {growwMeta?.sessionActive ? "ACTIVE" : "TOKEN READY"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Available Cash: </span>
                        <span className="font-semibold text-emerald-300">
                          {typeof growwMargins?.clear_cash === "number"
                            ? `₹${growwMargins.clear_cash.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">UCC: </span>
                        <span>
                          {growwUser?.ucc || growwMeta?.clientId || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Ref ID: </span>
                        <span>{growwMeta?.tokenRefId || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Expiry: </span>
                        <span>{growwMeta?.expiry || "-"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("groww")}
                      disabled={busyId === "groww"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setGrowwStage("connect");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "groww" && growwStage === "connect" ? (
                <form onSubmit={handleConnectSubmit} className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3">
                    <span className="text-xs text-slate-400">
                      Saved ID:{" "}
                      <span className="font-mono text-slate-200">
                        {clientId}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setGrowwStage("form");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      Edit Saved Credentials
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("groww") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("groww")}
                        disabled={busyId === "groww"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "groww"}
                      className="ml-auto w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto"
                    >
                      {busyId === "groww"
                        ? "Connecting Groww..."
                        : "Connect Groww"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "groww" ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setErrorMsg(null);
                    if (!clientId.trim()) {
                      setErrorMsg("Enter your Groww Client ID.");
                      return;
                    }
                    if (!apiKey.trim()) {
                      setErrorMsg("Paste your Groww TOTP Token.");
                      return;
                    }
                    if (!totpSecret.trim()) {
                      setErrorMsg("Paste your Groww TOTP Secret Key.");
                      return;
                    }
                    onSaveGrowwCredentials(clientId, apiKey, totpSecret);
                    setBusyId("groww");
                    try {
                      await onConnect("groww", clientId.trim(), {
                        apiKey: apiKey.trim(),
                        totpSecret: totpSecret.trim(),
                      });
                      setGrowwStage("connected");
                    } catch (err) {
                      setErrorMsg(
                        err instanceof Error
                          ? err.message
                          : "Failed to connect Groww.",
                      );
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved permanently in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setGrowwStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Groww Client ID / UCC
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="Enter Groww Client ID"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Token (Bearer Token)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Paste Groww TOTP Token"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder="Paste Groww TOTP Secret"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("groww") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("groww")}
                        disabled={busyId === "groww"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "groww"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "groww"
                        ? "Connecting Groww..."
                        : "Save & Connect Groww"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "dhan" && dhanStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Dhan Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDhanStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            dhanStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {dhanStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Log in to Dhan Web
                        </span>
                      </button>

                      <a
                        href="https://web.dhan.co/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setDhanStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open web.dhan.co ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Sign in with your Dhan trading account.
                    </p>
                  </div>

                  {/* Dhan Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setDhanStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          dhanStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {dhanStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Open DhanHQ Trading APIs
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Click your Profile (top-right corner) →{" "}
                      <span className="text-slate-200">
                        Trading &amp; Data APIs
                      </span>{" "}
                      (or &ldquo;DhanHQ Trading APIs and Access&rdquo;).
                    </p>
                  </div>

                  {/* Dhan Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setDhanStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          dhanStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {dhanStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Start TOTP Setup
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Click{" "}
                      <span className="text-slate-200">
                        &ldquo;Setup TOTP&rdquo;
                      </span>{" "}
                      and confirm your identity with the OTP sent to your
                      registered mobile number and email.
                    </p>
                  </div>

                  {/* Dhan Step 4 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setDhanStepsDone((s) => ({ ...s, s4: !s.s4 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          dhanStepsDone.s4
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {dhanStepsDone.s4 ? "✓" : "4"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 4 — Copy Your TOTP Secret Key (Critical)
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-amber-200/90">
                      Copy the long Base32 text code (A–Z, 2–7) shown below or
                      near the QR code. Our backend uses it to generate 6-digit
                      codes automatically. It may not be shown again after
                      completing setup.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setDhanStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "dhan" && dhanStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {dhanClientName || "Dhan Trading Session"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Client ID: {dhanMeta?.clientId ?? clientId}
                          {dhanClientUcc ? ` • UCC: ${dhanClientUcc}` : ""}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Available Balance:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {typeof (
                            dhanFundLimit?.availabelBalance ??
                            dhanFundLimit?.availableBalance
                          ) === "number"
                            ? `₹${(
                                dhanFundLimit?.availabelBalance ??
                                dhanFundLimit?.availableBalance ??
                                0
                              ).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Withdrawable: </span>
                        <span>
                          {typeof dhanFundLimit?.withdrawableBalance ===
                          "number"
                            ? `₹${dhanFundLimit.withdrawableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Expiry: </span>
                        <span>{dhanMeta?.expiry || "-"}</span>
                      </div>
                    </div>

                    {dhanProfile && (
                      <details className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                        <summary className="cursor-pointer text-[11px] font-medium text-slate-400 hover:text-slate-200">
                          View /v2/profile response JSON
                        </summary>
                        <pre className="mt-2 max-h-48 overflow-auto font-mono text-[10px] text-emerald-200/90">
                          {JSON.stringify(dhanProfile, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("dhan")}
                      disabled={busyId === "dhan"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setPassword("");
                        setDhanStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "dhan" ? (
                <form onSubmit={handleConnectSubmit} className="mt-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Client ID &amp; TOTP Secret are saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setDhanStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Dhan Client ID
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="e.g. 1000000001"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Base32)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder="Paste Dhan TOTP Secret Key"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Dhan PIN (not saved)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your Dhan PIN"
                        inputMode="numeric"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("dhan") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("dhan")}
                        disabled={busyId === "dhan"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "dhan"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "dhan" ? "Connecting Dhan..." : "Connect Dhan"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "zerodha" && zerodhaStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Zerodha Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setZerodhaStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            zerodhaStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {zerodhaStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Open Kite Developer Console
                        </span>
                      </button>

                      <a
                        href="https://developers.kite.trade/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setZerodhaStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open developers.kite.trade ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Sign in and create a Kite Connect app.
                    </p>
                  </div>

                  {/* Zerodha Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setZerodhaStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          zerodhaStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {zerodhaStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Set Redirect URL
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Add this exact Redirect URL in your Kite app settings:
                    </p>
                    <code className="mt-2 ml-8 block overflow-x-auto rounded-lg bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-300">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/brokers/zerodha/callback`
                        : "http://localhost:3000/api/brokers/zerodha/callback"}
                    </code>
                  </div>

                  {/* Zerodha Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setZerodhaStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          zerodhaStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {zerodhaStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Copy API Key &amp; API Secret
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      We save them in MySQL ({" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        broker_connections
                      </code>{" "}
                      ) and use SHA-256 checksum exchange to generate your daily
                      access token.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setZerodhaStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter API Keys →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "zerodha" &&
                zerodhaStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {zerodhaProfile?.user_name || "Zerodha Kite Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          User ID: {zerodhaProfile?.user_id ?? zerodhaMeta?.clientId ?? "-"}
                          {zerodhaProfile?.broker
                            ? ` • ${zerodhaProfile.broker}`
                            : ""}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Available Cash: </span>
                        <span className="font-semibold text-emerald-300">
                          {typeof (
                            zerodhaMargins?.equity?.available?.live_balance ??
                            zerodhaMargins?.equity?.net
                          ) === "number"
                            ? `₹${(
                                zerodhaMargins?.equity?.available
                                  ?.live_balance ??
                                zerodhaMargins?.equity?.net ??
                                0
                              ).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Email: </span>
                        <span>{zerodhaProfile?.email || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Exchanges: </span>
                        <span>
                          {zerodhaProfile?.exchanges?.join(", ") || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Products: </span>
                        <span>
                          {zerodhaProfile?.products?.join(", ") || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("zerodha")}
                      disabled={busyId === "zerodha"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setZerodhaStage("form");
                        }}
                        className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                      >
                        Edit Keys
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleZerodhaKiteLogin()}
                        disabled={busyId === "zerodha"}
                        className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {busyId === "zerodha" ? "Redirecting..." : "Re-login"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedBroker.id === "zerodha" &&
                zerodhaStage === "connect" ? (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3">
                    <span className="text-xs text-slate-400">
                      Kite API Key &amp; Secret saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setZerodhaStage("form");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      Edit Saved Keys
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("zerodha") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("zerodha")}
                        disabled={busyId === "zerodha"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleZerodhaKiteLogin()}
                      disabled={busyId === "zerodha"}
                      className="ml-auto w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto"
                    >
                      {busyId === "zerodha"
                        ? "Redirecting to Kite..."
                        : "Login with Zerodha Kite →"}
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "zerodha" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setErrorMsg(null);
                    if (!apiKey.trim() && !zerodhaMeta?.hasApiKey) {
                      setErrorMsg("Enter your Kite Connect API Key.");
                      return;
                    }
                    if (!apiSecret.trim() && !zerodhaMeta?.hasApiSecret) {
                      setErrorMsg("Enter your Kite Connect API Secret.");
                      return;
                    }
                    void handleZerodhaKiteLogin({
                      apiKey: apiKey.trim() || undefined,
                      apiSecret: apiSecret.trim() || undefined,
                    });
                  }}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setZerodhaStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Kite API Key
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          zerodhaMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Kite Connect API Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Kite API Secret
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          zerodhaMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Kite Connect API Secret"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("zerodha") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("zerodha")}
                        disabled={busyId === "zerodha"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "zerodha"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "zerodha"
                        ? "Redirecting to Kite..."
                        : "Save & Login with Kite →"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "upstox" && upstoxStage === "steps" ? (
                <div className="mt-5 space-y-2.5">
                  {/* Upstox Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setUpstoxStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            upstoxStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {upstoxStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Log in to Upstox
                        </span>
                      </button>
                      <a
                        href="https://account.upstox.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setUpstoxStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open account.upstox.com ↗
                      </a>
                    </div>
                    <p className="mt-1 pl-8 text-xs text-slate-400">
                      Sign in to your Upstox account.
                    </p>
                  </div>

                  {/* Upstox Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setUpstoxStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          upstoxStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {upstoxStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Open TOTP Settings
                      </span>
                    </button>
                    <p className="mt-1 pl-8 text-xs text-slate-400">
                      Click on{" "}
                      <span className="text-slate-200">Profile</span> and select{" "}
                      <span className="text-slate-200">
                        Time-based OTP (TOTP)
                      </span>
                      .
                    </p>
                  </div>

                  {/* Upstox Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setUpstoxStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          upstoxStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {upstoxStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Start Setup
                      </span>
                    </button>
                    <p className="mt-1 pl-8 text-xs text-slate-400">
                      Click{" "}
                      <span className="text-slate-200">Enable TOTP</span>, enter
                      the 6-digit OTP sent to your registered mobile number, and
                      click <span className="text-slate-200">Continue</span>.
                    </p>
                  </div>

                  {/* Upstox Step 4 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setUpstoxStepsDone((s) => ({ ...s, s4: !s.s4 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          upstoxStepsDone.s4
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {upstoxStepsDone.s4 ? "✓" : "4"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 4 — Copy Your TOTP Secret Key
                      </span>
                    </button>
                    <p className="mt-1 pl-8 text-xs text-amber-200/90">
                      Below the QR code, click{" "}
                      <span className="font-semibold">
                        &ldquo;Unable to scan? Tap to copy the key&rdquo;
                      </span>
                      . Save it securely — it is shown only once.
                    </p>
                  </div>

                  {/* Upstox Step 5 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setUpstoxStepsDone((s) => ({ ...s, s5: !s.s5 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          upstoxStepsDone.s5
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {upstoxStepsDone.s5 ? "✓" : "5"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 5 — Confirm Setup on Upstox
                      </span>
                    </button>
                    <p className="mt-1 pl-8 text-xs text-slate-400">
                      Scan the QR code with Google Authenticator / Authy, enter
                      the 6-digit TOTP code on Upstox, and click{" "}
                      <span className="text-slate-200">Enable TOTP</span>.
                    </p>
                  </div>

                  {/* Upstox Step 6 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setUpstoxStepsDone((s) => ({ ...s, s6: !s.s6 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          upstoxStepsDone.s6
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {upstoxStepsDone.s6 ? "✓" : "6"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 6 — Paste API Key &amp; TOTP Secret Here
                      </span>
                    </button>
                    <p className="mt-1 pl-8 text-xs text-slate-400">
                      Click below to enter your Upstox API Key, TOTP Secret Key,
                      and 6-digit PIN. Our backend generates the 6-digit TOTP
                      code automatically using{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        otplib
                      </code>
                      .
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setUpstoxStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "upstox" &&
                upstoxStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {upstoxProfile?.user_name || "Upstox Trading Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          User ID:{" "}
                          {upstoxProfile?.user_id ?? upstoxMeta?.clientId ?? "-"}
                          {upstoxProfile?.broker
                            ? ` • ${upstoxProfile.broker}`
                            : ""}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Available Margin:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {typeof upstoxFunds?.equity?.available_margin ===
                          "number"
                            ? `₹${upstoxFunds.equity.available_margin.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Email: </span>
                        <span>{upstoxProfile?.email || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Exchanges: </span>
                        <span>
                          {upstoxProfile?.exchanges?.join(", ") || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Products: </span>
                        <span>
                          {upstoxProfile?.products?.join(", ") || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("upstox")}
                      disabled={busyId === "upstox"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setPassword("");
                        setUpstoxStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "upstox" ? (
                <form onSubmit={handleConnectSubmit} className="mt-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      API Key &amp; TOTP Secret saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setUpstoxStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Upstox API Key (x-api-key)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          upstoxMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Upstox API Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Base32)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          upstoxMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Upstox TOTP Secret Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Upstox 6-Digit PIN (not saved)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your 6-digit Upstox PIN"
                        inputMode="numeric"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("upstox") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("upstox")}
                        disabled={busyId === "upstox"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "upstox"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "upstox"
                        ? "Connecting Upstox..."
                        : "Connect Upstox"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "icicidirect" &&
                iciciStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* ICICI Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setIciciStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            iciciStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {iciciStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Create an API App (Get App Key + Secret)
                        </span>
                      </button>

                      <a
                        href="https://api.icicidirect.com/apiuser/home"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setIciciStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open Breeze Portal ↗
                      </a>
                    </div>
                    <ul className="mt-2 space-y-1 pl-8 text-xs text-slate-400">
                      <li>
                        • Go to{" "}
                        <span className="text-slate-200">Register an App</span>{" "}
                        and enter an App Name
                        ).
                      </li>
                      <li>
                        • Open{" "}
                        <span className="text-slate-200">View Apps</span> to
                        copy your{" "}
                        <span className="text-slate-200">App Key</span> and{" "}
                        <span className="text-slate-200">Secret Key</span>.
                      </li>
                
                    </ul>
                  </div>

                  {/* ICICI Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setIciciStepsDone((s) => ({ ...s, s2: !s.s2 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            iciciStepsDone.s2
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {iciciStepsDone.s2 ? "✓" : "2"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 2 — Enable TOTP &amp; Get Secret Key (Optional)
                        </span>
                      </button>

                      <a
                        href="https://secure.icicidirect.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setIciciStepsDone((s) => ({ ...s, s2: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open ICICI Direct ↗
                      </a>
                    </div>
                    <ul className="mt-2 space-y-1 pl-8 text-xs text-slate-400">
                      <li>
                        • Go to{" "}
                        <span className="text-slate-200">
                          Profile → Security Settings → 2FA / TOTP Settings
                        </span>
                        .
                      </li>
                      <li>
                        • Set up an external authenticator app and click{" "}
                        <span className="text-slate-200">
                          &ldquo;Can&apos;t scan? Copy this key&rdquo;
                        </span>{" "}
                        to save your Base32 TOTP Secret Key.
                      </li>
                    </ul>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setIciciStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "icicidirect" &&
                iciciStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {iciciProfile?.idirect_user_name ||
                            "ICICI Direct Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          User ID:{" "}
                          {iciciProfile?.idirect_userid ??
                            iciciMeta?.clientId ??
                            "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Unallocated Cash:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {iciciFunds?.unallocated_balance !== undefined
                            ? `₹${Number(iciciFunds.unallocated_balance).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Bank Balance: </span>
                        <span>
                          {iciciFunds?.total_bank_balance !== undefined
                            ? `₹${Number(iciciFunds.total_bank_balance).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">
                          Allocated Equity:{" "}
                        </span>
                        <span>
                          {iciciFunds?.allocated_equity !== undefined
                            ? `₹${Number(iciciFunds.allocated_equity).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Last Login: </span>
                        <span>
                          {iciciProfile?.idirect_lastlogin_time || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("icicidirect")}
                      disabled={busyId === "icicidirect"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setIciciStage("session");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "icicidirect" &&
                iciciStage === "session" ? (
                <form
                  onSubmit={handleIciciConnectSession}
                  className="mt-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3">
                    <span className="text-xs text-slate-400">
                      Complete login in the ICICI Direct tab, then paste{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        API_Session
                      </code>{" "}
                      from the redirect URL.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setIciciStage("form");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      Edit Saved Keys
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API_Session Token
                    </label>
                    <input
                      type="text"
                      value={iciciApiSession}
                      onChange={(e) => setIciciApiSession(e.target.value)}
                      placeholder="Paste API_Session from redirect URL"
                      autoComplete="off"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleIciciGetLoginUrl()}
                      disabled={busyId === "icicidirect"}
                      className="rounded-xl border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Open ICICI Login ↗
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === "icicidirect"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "icicidirect"
                        ? "Connecting..."
                        : "Connect ICICI Direct"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "icicidirect" ? (
                <div className="mt-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setIciciStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      App Key (API Key)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          iciciMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Breeze App Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Secret Key (API Secret)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          iciciMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Breeze Secret Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          iciciMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Base32 TOTP Secret (optional)"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("icicidirect") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("icicidirect")}
                        disabled={busyId === "icicidirect"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleIciciGetLoginUrl()}
                      disabled={busyId === "icicidirect"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "icicidirect"
                        ? "Opening Login..."
                        : "Save & Login with ICICI →"}
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "hdfcsky" && hdfcStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* HDFC Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setHdfcStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            hdfcStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {hdfcStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Register on HDFC Sky Developer Portal
                        </span>
                      </button>

                      <a
                        href="https://developer.hdfcsky.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setHdfcStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open developer.hdfcsky.com ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Sign in with your active HDFC Sky account, complete OTP
                      verification, and go to{" "}
                      <span className="text-slate-200">
                        My Apps → + Create
                      </span>
                      .
                    </p>
                  </div>

                  {/* HDFC Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setHdfcStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          hdfcStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {hdfcStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Configure Static IP &amp; Activate App
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Enter your App Name, Redirect URL, mandatory{" "}
                      <span className="text-slate-200">Primary Static IP</span>,
                      and select{" "}
                      <span className="text-slate-200">Trading API</span>. After
                      creating, activate the app under{" "}
                      <span className="text-slate-200">My Apps</span>.
                    </p>
                  </div>

                  {/* HDFC Step 3 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setHdfcStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          hdfcStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {hdfcStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 3 — Copy API Key &amp; API Secret
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-amber-200/90">
                      HDFC Sky uses daily mobile/email OTP + security PIN login
                      (no TOTP secret key). Static IP can only be changed once
                      every 7 days.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setHdfcStage("credentials");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "hdfcsky" &&
                hdfcStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          HDFC Sky Trading Session
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Username: {hdfcMeta?.clientId || clientId || "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                      Access token is active and stored securely in MySQL (
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        broker_connections
                      </code>
                      ). Daily re-authentication uses the OTP flow.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("hdfcsky")}
                      disabled={busyId === "hdfcsky"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setHdfcOtp("");
                        setHdfcPin("");
                        setHdfcStage("credentials");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Re-login (OTP)
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "hdfcsky" && hdfcStage === "otp" ? (
                <form
                  onSubmit={handleHdfcVerifyOtp}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
                    {hdfcOtpMsg || "OTP sent to your registered mobile/email."}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      OTP Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={hdfcOtp}
                      onChange={(e) =>
                        setHdfcOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Enter OTP"
                      autoFocus
                      autoComplete="one-time-code"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-lg tracking-[0.35em] text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleHdfcResendOtp()}
                      disabled={busyId === "hdfcsky"}
                      className="rounded-xl border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-50"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === "hdfcsky"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "hdfcsky" ? "Verifying..." : "Verify OTP →"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "hdfcsky" && hdfcStage === "pin" ? (
                <form
                  onSubmit={handleHdfcVerifyPin}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3 text-xs text-slate-300">
                    {hdfcQuestion}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Security PIN / 2FA Answer
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={hdfcPin}
                        onChange={(e) => setHdfcPin(e.target.value)}
                        placeholder="Enter your PIN"
                        autoFocus
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2.5 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setHdfcStage("credentials");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      ← Restart
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === "hdfcsky"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "hdfcsky"
                        ? "Connecting..."
                        : "Verify & Connect HDFC Sky"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "hdfcsky" ? (
                <form
                  onSubmit={handleHdfcSendOtp}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setHdfcStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      HDFC Sky Username
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="Enter your HDFC Sky Username"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API Key
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          hdfcMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste HDFC Sky API Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API Secret
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          hdfcMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste HDFC Sky API Secret"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("hdfcsky") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("hdfcsky")}
                        disabled={busyId === "hdfcsky"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "hdfcsky"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "hdfcsky" ? "Sending OTP..." : "Send OTP →"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "kotakneo" && kotakStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Kotak Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setKotakStepsDone((s) => ({ ...s, s1: !s.s1 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          kotakStepsDone.s1
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {kotakStepsDone.s1 ? "✓" : "1"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 1 — Get API Access Token (Consumer Key)
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Open Kotak Neo app/web →{" "}
                      <span className="text-slate-200">
                        More → Trade API → API Dashboard
                      </span>{" "}
                      (or <span className="text-slate-200">Invest</span>),
                      create an application, and copy the{" "}
                      <span className="text-slate-200">API Access Token</span>.
                    </p>
                  </div>

                  {/* Kotak Step 2 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setKotakStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          kotakStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {kotakStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 2 — Register TOTP &amp; Copy Setup Key
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-amber-200/90">
                      In the API Dashboard, click{" "}
                      <span className="font-semibold">TOTP Registration</span>,
                      verify mobile + OTP + UCC, scan the QR code with your
                      authenticator app, and save the Base32{" "}
                      <span className="font-semibold">Setup / Secret Key</span>{" "}
                      shown on screen. Confirm with the 6-digit code.
                    </p>
                  </div>

                  {/* Kotak Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setKotakStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          kotakStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {kotakStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Keep Your UCC &amp; 6-Digit MPIN Ready
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Find your 5-character{" "}
                      <span className="text-slate-200">UCC</span> under Profile,
                      and keep your trading{" "}
                      <span className="text-slate-200">6-digit MPIN</span> ready
                      (MPIN is never stored).
                    </p>
                  </div>

                  {/* Kotak Step 4 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setKotakStepsDone((s) => ({ ...s, s4: !s.s4 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          kotakStepsDone.s4
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {kotakStepsDone.s4 ? "✓" : "4"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 4 — Static IP Whitelist (Required for Orders)
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Under{" "}
                      <span className="text-slate-200">
                        API Dashboard → Add IP
                      </span>
                      , whitelist your IPv4 static IP (up to 2 IPs; changeable
                      once every 7 days).
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setKotakStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "kotakneo" &&
                kotakStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Kotak Neo Trading Session
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          UCC: {kotakMeta?.clientId || clientId || "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Net Balance: </span>
                        <span className="font-semibold text-emerald-300">
                          {kotakLimits?.Net !== undefined &&
                          kotakLimits.Net !== ""
                            ? `₹${Number(kotakLimits.Net).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Margin Used: </span>
                        <span>
                          {kotakLimits?.MarginUsed !== undefined &&
                          kotakLimits.MarginUsed !== ""
                            ? `₹${Number(kotakLimits.MarginUsed).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Collateral: </span>
                        <span>
                          {kotakLimits?.CollateralValue !== undefined &&
                          kotakLimits.CollateralValue !== ""
                            ? `₹${Number(kotakLimits.CollateralValue).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Entity ID: </span>
                        <span>{kotakLimits?.EntityId || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Mobile: </span>
                        <span>{kotakMeta?.mobileNumber || "-"}</span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-500">Base URL: </span>
                        <span className="text-emerald-300">
                          {kotakMeta?.baseUrl || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("kotakneo")}
                      disabled={busyId === "kotakneo"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setPassword("");
                        setKotakStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "kotakneo" ? (
                <form
                  onSubmit={handleKotakConnect}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setKotakStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        UCC (Client Code)
                      </label>
                      <input
                        type="text"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder="e.g. AB123"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white uppercase outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={kotakMobile}
                        onChange={(e) => setKotakMobile(e.target.value)}
                        placeholder="+91XXXXXXXXXX"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API Access Token (Consumer Key)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          kotakMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste plain API Access Token (no Bearer)"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Base32)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          kotakMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Kotak Neo TOTP Setup Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      6-Digit MPIN (not saved)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your 6-digit MPIN"
                        inputMode="numeric"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("kotakneo") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("kotakneo")}
                        disabled={busyId === "kotakneo"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "kotakneo"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "kotakneo"
                        ? "Connecting Kotak Neo..."
                        : "Connect Kotak Neo"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "5paisa" && fpStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* 5paisa Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFpStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            fpStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {fpStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Generate API Keys (Xstream Dashboard)
                        </span>
                      </button>

                      <a
                        href="https://login.5paisa.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setFpStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open 5paisa Login ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Go to{" "}
                      <span className="text-slate-200">
                        Profile → Xstream API → Get API Keys
                      </span>
                      , create a new app, and copy your{" "}
                      <span className="text-slate-200">User Key</span>,{" "}
                      <span className="text-slate-200">User ID</span>, and{" "}
                      <span className="text-slate-200">Encryption Key</span>.
                    </p>
                  </div>

                  {/* 5paisa Step 2 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setFpStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          fpStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {fpStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 2 — Enable TOTP &amp; Copy Text Key
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-amber-200/90">
                      In your profile, go to{" "}
                      <span className="font-semibold">Security Settings</span>{" "}
                      and enable <span className="font-semibold">TOTP</span>.
                      Copy the Base32{" "}
                      <span className="font-semibold">
                        Text Key (TOTP Secret)
                      </span>{" "}
                      shown near the QR code (shown only once), then confirm
                      with the 6-digit code.
                    </p>
                  </div>

                  {/* 5paisa Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setFpStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          fpStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {fpStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Note Your Client Code &amp; PIN
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Find your <span className="text-slate-200">Client Code</span>{" "}
                      in your 5paisa profile (or use registered Email/Mobile)
                      and keep your trading{" "}
                      <span className="text-slate-200">PIN (MPIN)</span> ready
                      (PIN is never stored).
                    </p>
                  </div>

                  {/* 5paisa Step 4 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setFpStepsDone((s) => ({ ...s, s4: !s.s4 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          fpStepsDone.s4
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {fpStepsDone.s4 ? "✓" : "4"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 4 — Static IP Whitelist (Required for Orders)
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Add your server&apos;s static IP in the{" "}
                      <span className="text-slate-200">
                        Xstream API Dashboard
                      </span>{" "}
                      under app/IP settings.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setFpStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "5paisa" && fpStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          5paisa Trading Session
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Client Code: {fpMeta?.clientId || clientId || "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Available Margin:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {typeof (
                            fpMargin?.EquityMargin?.[0]?.NetAvailableMargin ??
                            fpMargin?.EquityMargin?.[0]?.AvailableMargin ??
                            fpMargin?.EquityMargin?.[0]?.ClearCash
                          ) === "number"
                            ? `₹${(
                                fpMargin?.EquityMargin?.[0]
                                  ?.NetAvailableMargin ??
                                fpMargin?.EquityMargin?.[0]?.AvailableMargin ??
                                fpMargin?.EquityMargin?.[0]?.ClearCash ??
                                0
                              ).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">
                          Margin Utilized:{" "}
                        </span>
                        <span>
                          {typeof fpMargin?.EquityMargin?.[0]
                            ?.MarginUtilized === "number"
                            ? `₹${fpMargin.EquityMargin[0].MarginUtilized.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Collateral: </span>
                        <span>
                          {typeof fpMargin?.EquityMargin?.[0]?.Collateral ===
                          "number"
                            ? `₹${fpMargin.EquityMargin[0].Collateral.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">User ID: </span>
                        <span>{fpMeta?.userId || "-"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("5paisa")}
                      disabled={busyId === "5paisa"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setPassword("");
                        setFpStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "5paisa" ? (
                <form
                  onSubmit={handleFivePaisaConnect}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setFpStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Client Code / Email / Mobile
                      </label>
                      <input
                        type="text"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder="e.g. A123456"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        User ID (Xstream)
                      </label>
                      <input
                        type="text"
                        value={fpUserId}
                        onChange={(e) => setFpUserId(e.target.value)}
                        placeholder="Enter Xstream User ID"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      User Key (API Key)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          fpMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Xstream User Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Encryption Key (API Secret)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          fpMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Xstream Encryption Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Base32)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          fpMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste 5paisa TOTP Text Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      PIN / MPIN (not saved)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your 5paisa PIN"
                        inputMode="numeric"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("5paisa") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("5paisa")}
                        disabled={busyId === "5paisa"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "5paisa"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "5paisa"
                        ? "Connecting 5paisa..."
                        : "Connect 5paisa"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "fyers" && fyersStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Fyers Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFyersStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            fyersStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {fyersStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Create Fyers API App
                        </span>
                      </button>

                      <a
                        href="https://myapi.fyers.in/dashboard"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setFyersStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open myapi.fyers.in ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Click{" "}
                      <span className="text-slate-200">
                        Create App → Individual App
                      </span>
                      , add your Static IP, and copy{" "}
                      <span className="text-slate-200">App ID</span> (e.g.{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        XXXXXXXX-100
                      </code>
                      ) and <span className="text-slate-200">App Secret</span>.
                    </p>
                  </div>

                  {/* Fyers Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setFyersStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          fyersStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {fyersStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Set Redirect URL
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Register this Redirect URL in your Fyers app settings:
                    </p>
                    <code className="mt-2 ml-8 block overflow-x-auto rounded-lg bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-300">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/brokers/fyers/callback`
                        : "http://localhost:3000/api/brokers/fyers/callback"}
                    </code>
                  </div>

                  {/* Fyers Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFyersStepsDone((s) => ({ ...s, s3: !s.s3 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            fyersStepsDone.s3
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {fyersStepsDone.s3 ? "✓" : "3"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 3 — Enable External 2FA TOTP
                        </span>
                      </button>

                      <a
                        href="https://myaccount.fyers.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setFyersStepsDone((s) => ({ ...s, s3: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open myaccount.fyers.in ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Go to{" "}
                      <span className="text-slate-200">
                        Manage Account → Security Settings → External 2FA TOTP
                      </span>{" "}
                      and enable it with your authenticator app.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setFyersStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter App Keys →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "fyers" &&
                fyersStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {fyersProfile?.name || "Fyers Trading Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Fyers ID:{" "}
                          {fyersProfile?.fy_id ?? fyersMeta?.clientId ?? "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Available Balance:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {(() => {
                            const item =
                              fyersFunds?.fund_limit?.find(
                                (i) =>
                                  i.id === 10 ||
                                  /available balance/i.test(
                                    String(i.title ?? ""),
                                  ),
                              ) ??
                              fyersFunds?.fund_limit?.find((i) =>
                                /total balance/i.test(String(i.title ?? "")),
                              );
                            return typeof item?.equityAmount === "number"
                              ? `₹${item.equityAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                              : "-";
                          })()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Email: </span>
                        <span>{fyersProfile?.email_id || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Mobile: </span>
                        <span>{fyersProfile?.mobile_number || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">TOTP Enabled: </span>
                        <span>{fyersProfile?.totp ? "Yes" : "-"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("fyers")}
                      disabled={busyId === "fyers"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setFyersStage("form");
                        }}
                        className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                      >
                        Edit Keys
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFyersRedirectLogin()}
                        disabled={busyId === "fyers"}
                        className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {busyId === "fyers" ? "Redirecting..." : "Re-login"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedBroker.id === "fyers" && fyersStage === "connect" ? (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3">
                    <span className="text-xs text-slate-400">
                      Fyers App ID &amp; Secret saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setFyersStage("form");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      Edit Saved Keys
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("fyers") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("fyers")}
                        disabled={busyId === "fyers"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleFyersRedirectLogin()}
                      disabled={busyId === "fyers"}
                      className="ml-auto w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto"
                    >
                      {busyId === "fyers"
                        ? "Redirecting to Fyers..."
                        : "Login with Fyers →"}
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "fyers" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setErrorMsg(null);
                    if (!apiKey.trim() && !fyersMeta?.hasApiKey) {
                      setErrorMsg("Enter your Fyers App ID (e.g. XXXXXXXX-100).");
                      return;
                    }
                    if (!apiSecret.trim() && !fyersMeta?.hasApiSecret) {
                      setErrorMsg("Enter your Fyers App Secret.");
                      return;
                    }
                    void handleFyersRedirectLogin({
                      apiKey: apiKey.trim() || undefined,
                      apiSecret: apiSecret.trim() || undefined,
                      redirectUri: fyersRedirectUri.trim() || undefined,
                      totpSecret: totpSecret.trim() || undefined,
                    });
                  }}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setFyersStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      App ID / Client ID
                    </label>
                    <input
                      type="text"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={
                        fyersMeta?.hasApiKey
                          ? "Saved in MySQL (leave blank to keep)"
                          : "e.g. XXXXXXXX-100"
                      }
                      autoComplete="off"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      App Secret
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          fyersMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Fyers App Secret"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Redirect URL
                    </label>
                    <input
                      type="text"
                      value={fyersRedirectUri}
                      onChange={(e) => setFyersRedirectUri(e.target.value)}
                      placeholder="http://localhost:3000/api/brokers/fyers/callback"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          fyersMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Base32 TOTP Secret (optional)"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("fyers") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("fyers")}
                        disabled={busyId === "fyers"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "fyers"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "fyers"
                        ? "Redirecting to Fyers..."
                        : "Save & Login with Fyers →"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "motilal" &&
                motilalStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Motilal Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setMotilalStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            motilalStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {motilalStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Create an API App (Get API Key + Secret)
                        </span>
                      </button>

                      <a
                        href="https://invest.motilaloswal.com/moapi"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setMotilalStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open MO API Portal ↗
                      </a>
                    </div>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Go to{" "}
                      <span className="text-slate-200">
                        My Apps Dashboard → + Create an API key App
                      </span>
                      , register a Redirect URL, and copy your{" "}
                      <span className="text-slate-200">API Key</span> and{" "}
                      <span className="text-slate-200">API Secret Key</span>.
                    </p>
                  </div>

                  {/* Motilal Step 2 */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setMotilalStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          motilalStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        }`}
                      >
                        {motilalStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-amber-100">
                        Step 2 — Copy 32-Character TOTP Secret Key
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-amber-200/90">
                      On the API portal profile dashboard, copy your{" "}
                      <span className="font-semibold">
                        32-character TOTP Secret Key
                      </span>{" "}
                      and store it securely.
                    </p>
                  </div>

                  {/* Motilal Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setMotilalStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          motilalStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {motilalStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Static IP Whitelist (Required for Orders)
                      </span>
                    </button>
                    <p className="mt-1.5 pl-8 text-xs text-slate-400">
                      Add up to 2 static IPs per app in the portal (orders from
                      non-whitelisted IPs fail with error{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MO2035
                      </code>
                      ). Keep your{" "}
                      <span className="text-slate-200">Password</span> and{" "}
                      <span className="text-slate-200">
                        PAN / DOB (dd/mm/yyyy)
                      </span>{" "}
                      ready (never stored).
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setMotilalStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Setup Done — Enter Credentials →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "motilal" &&
                motilalStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {motilalProfile?.name || "Motilal Oswal Account"}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          Client ID:{" "}
                          {motilalProfile?.clientcode ??
                            motilalMeta?.clientId ??
                            "-"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                        CONNECTED
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">
                          Available Margin:{" "}
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {(() => {
                            const item =
                              motilalMargins?.find((i) =>
                                /total available margin/i.test(
                                  String(i.particulars ?? ""),
                                ),
                              ) ??
                              motilalMargins?.find((i) =>
                                /available/i.test(String(i.particulars ?? "")),
                              );
                            const amt =
                              item?.amount !== undefined && item.amount !== ""
                                ? Number(item.amount)
                                : null;
                            return amt !== null && Number.isFinite(amt)
                              ? `₹${amt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                              : "-";
                          })()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Email: </span>
                        <span>{motilalProfile?.email || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Mobile: </span>
                        <span>{motilalProfile?.mobileno || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Token Expiry: </span>
                        <span>Daily 6:00 AM IST</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("motilal")}
                      disabled={busyId === "motilal"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setPassword("");
                        setMotilalTwoFA("");
                        setMotilalStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "motilal" ? (
                <form
                  onSubmit={handleMotilalConnect}
                  className="mt-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Saved in{" "}
                      <code className="rounded bg-slate-800 px-1 text-slate-200">
                        MySQL (broker_connections)
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setMotilalStage("steps");
                      }}
                      className="text-xs font-medium text-sky-300 hover:underline"
                    >
                      ← View Setup Steps
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Login ID / Client Code
                      </label>
                      <input
                        type="text"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder="e.g. AA017"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white uppercase outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        2FA — PAN or DOB (not saved)
                      </label>
                      <input
                        type="text"
                        value={motilalTwoFA}
                        onChange={(e) => setMotilalTwoFA(e.target.value)}
                        placeholder="PAN or DD/MM/YYYY"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API Key
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder={
                          motilalMeta?.hasApiKey
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Motilal Oswal API Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      API Secret Key
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          motilalMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Motilal Oswal API Secret Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      TOTP Secret Key (32-char Base32)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showTotpSecret ? "text" : "password"}
                        value={totpSecret}
                        onChange={(e) => setTotpSecret(e.target.value)}
                        placeholder={
                          motilalMeta?.hasTotpSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste 32-char TOTP Secret Key"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTotpSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showTotpSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Trading Password (not saved)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter trading password"
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("motilal") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("motilal")}
                        disabled={busyId === "motilal"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "motilal"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "motilal"
                        ? "Connecting Motilal..."
                        : "Connect Motilal Oswal"}
                    </button>
                  </div>
                </form>
              ) : selectedBroker.id === "aliceblue" &&
                aliceStage === "steps" ? (
                <div className="mt-5 space-y-3">
                  {/* Alice Blue Step 1 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAliceStepsDone((s) => ({ ...s, s1: !s.s1 }))
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            aliceStepsDone.s1
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                          }`}
                        >
                          {aliceStepsDone.s1 ? "✓" : "1"}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Step 1 — Create App on Alice Blue Developer Portal
                        </span>
                      </button>

                      <a
                        href="https://ant.aliceblueonline.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setAliceStepsDone((s) => ({ ...s, s1: true }))
                        }
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
                      >
                        Open ant.aliceblueonline.com ↗
                      </a>
                    </div>
                    <p className="mt-2 pl-8 text-xs leading-relaxed text-slate-400">
                      Go to <strong className="text-slate-200">Apps</strong>,
                      create a new application, and copy your{" "}
                      <strong className="text-slate-200">App Code</strong> (API
                      Key) and{" "}
                      <strong className="text-slate-200">App Secret</strong>.
                    </p>
                  </div>

                  {/* Alice Blue Step 2 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setAliceStepsDone((s) => ({ ...s, s2: !s.s2 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          aliceStepsDone.s2
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {aliceStepsDone.s2 ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 2 — Set Redirect URL
                      </span>
                    </button>
                    <p className="mt-2 pl-8 text-xs leading-relaxed text-slate-400">
                      Register this Redirect URL in your Alice Blue app:
                    </p>
                    <div className="mt-2 ml-8 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-300 select-all">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/brokers/aliceblue/callback`
                        : "http://localhost:3000/api/brokers/aliceblue/callback"}
                    </div>
                  </div>

                  {/* Alice Blue Step 3 */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setAliceStepsDone((s) => ({ ...s, s3: !s.s3 }))
                      }
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          aliceStepsDone.s3
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 ring-1 ring-slate-600"
                        }`}
                      >
                        {aliceStepsDone.s3 ? "✓" : "3"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        Step 3 — Static IP &amp; Daily Web Login
                      </span>
                    </button>
                    <p className="mt-2 pl-8 text-xs leading-relaxed text-slate-400">
                      Whitelist your server&apos;s static IPv4 in the A3 Portal
                      (required for order placement — error{" "}
                      <code className="text-amber-300">EC097</code> otherwise),
                      and log in to{" "}
                      <strong className="text-slate-200">
                        ant.aliceblueonline.com
                      </strong>{" "}
                      once daily before connecting.
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setAliceStage("form");
                      }}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                    >
                      Continue to Keys →
                    </button>
                  </div>
                </div>
              ) : selectedBroker.id === "aliceblue" &&
                aliceStage === "connected" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {aliceProfile?.clientName ||
                            "Alice Blue Trading Account"}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-emerald-300">
                          Client ID:{" "}
                          {aliceProfile?.clientId ?? aliceMeta?.clientId ?? "-"}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                        Active
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3">
                      <p className="text-[11px] text-slate-400">
                        Trading Limit
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-emerald-300">
                        {typeof aliceLimits?.tradingLimit === "number"
                          ? `₹${aliceLimits.tradingLimit.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3">
                      <p className="text-[11px] text-slate-400">
                        Utilized Margin
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        {typeof aliceLimits?.utilizedMargin === "number"
                          ? `₹${aliceLimits.utilizedMargin.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3">
                      <p className="text-[11px] text-slate-400">Collateral</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        {typeof aliceLimits?.collateralMargin === "number"
                          ? `₹${aliceLimits.collateralMargin.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3 text-xs text-slate-300">
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Account Status</span>
                      <span>{aliceProfile?.accountStatus || "-"}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">TOTP Enabled</span>
                      <span>{aliceProfile?.isTotpEnabled || "-"}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">POA Provided</span>
                      <span>{aliceProfile?.isPoaProvided || "-"}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleDisconnect("aliceblue")}
                      disabled={busyId === "aliceblue"}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setAliceStage("form");
                        }}
                        className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
                      >
                        Edit Keys
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAliceLogin()}
                        disabled={busyId === "aliceblue"}
                        className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
                      >
                        {busyId === "aliceblue" ? "Redirecting..." : "Re-login"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedBroker.id === "aliceblue" &&
                aliceStage === "connect" ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-4 text-xs leading-relaxed text-sky-100">
                    Alice Blue App Code &amp; App Secret are saved in{" "}
                    <strong className="text-white">MySQL</strong>. Click below
                    to sign in via Alice Blue and generate your daily session.
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setAliceStage("form");
                      }}
                      className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
                    >
                      Edit Keys
                    </button>
                    <div className="flex items-center gap-2">
                      {connectedMap.has("aliceblue") && (
                        <button
                          type="button"
                          onClick={() => handleDisconnect("aliceblue")}
                          disabled={busyId === "aliceblue"}
                          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          Disconnect
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleAliceLogin()}
                        disabled={busyId === "aliceblue"}
                        className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {busyId === "aliceblue"
                          ? "Redirecting to Alice Blue..."
                          : "Login with Alice Blue →"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedBroker.id === "aliceblue" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setErrorMsg(null);
                    if (!apiKey.trim() && !aliceMeta?.hasApiKey) {
                      setErrorMsg("Enter your Alice Blue App Code (API Key).");
                      return;
                    }
                    if (!apiSecret.trim() && !aliceMeta?.hasApiSecret) {
                      setErrorMsg("Enter your Alice Blue App Secret.");
                      return;
                    }
                    void handleAliceLogin({
                      apiKey: apiKey.trim() || undefined,
                      apiSecret: apiSecret.trim() || undefined,
                    });
                  }}
                  className="mt-5 space-y-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">
                      Alice Blue ANT Credentials
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setAliceStage("steps");
                      }}
                      className="text-sky-400 hover:text-sky-300"
                    >
                      View Setup Steps
                    </button>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      App Code (API Key)
                    </label>
                    <input
                      type="text"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={
                        aliceMeta?.hasApiKey
                          ? "Saved in MySQL (leave blank to keep)"
                          : "Paste Alice Blue App Code"
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      App Secret
                    </label>
                    <div className="flex gap-2">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiSecret}
                        onChange={(e) => setApiSecret(e.target.value)}
                        placeholder={
                          aliceMeta?.hasApiSecret
                            ? "Saved in MySQL (leave blank to keep)"
                            : "Paste Alice Blue App Secret"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiSecret((v) => !v)}
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:text-white"
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {connectedMap.has("aliceblue") && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect("aliceblue")}
                        disabled={busyId === "aliceblue"}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === "aliceblue"}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === "aliceblue"
                        ? "Redirecting to Alice Blue..."
                        : "Save & Login with Alice Blue →"}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConnectSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Broker Client ID / UCC
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="e.g. ZG4821"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white outline-none transition focus:border-emerald-500"
                    />
                  </div>

                  {selectedBroker.authType === "apikey" ? (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        API Key / App Token
                      </label>
                      <input
                        type="text"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Enter broker API key"
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white outline-none transition focus:border-emerald-500"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3 text-xs leading-relaxed text-sky-200">
                      OAuth 2.0 Sandbox Session: Authorizes instant order
                      placement and live order status sync with{" "}
                      <span className="font-semibold text-white">
                        {selectedBroker.name}
                      </span>
                      .
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {connectedMap.has(selectedBroker.id) && (
                      <button
                        type="button"
                        onClick={() => handleDisconnect(selectedBroker.id)}
                        disabled={busyId === selectedBroker.id}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        Disconnect
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busyId === selectedBroker.id}
                      className="ml-auto rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busyId === selectedBroker.id
                        ? "Authorizing..."
                        : connectedMap.has(selectedBroker.id)
                          ? "Reconnect & Set Active"
                          : `Connect ${selectedBroker.shortName}`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <>
              {/* Search and filter */}
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search broker app (Zerodha, Groww, Dhan, Angel One...)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-500 sm:max-w-sm"
                />

                <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
                  {(
                    [
                      { id: "ALL", label: `All (${catalog.length})` },
                      { id: "POPULAR", label: "Popular" },
                      {
                        id: "CONNECTED",
                        label: `Connected (${connectedBrokers.length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        filter === tab.id
                          ? "bg-slate-800 text-white shadow-sm"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Broker Icons Grid */}
              {filteredBrokers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-700 py-12 text-center text-sm text-slate-400">
                  No broker apps match &ldquo;{search}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredBrokers.map((broker) => {
                    const connection = connectedMap.get(broker.id);
                    const isActive = activeBrokerId === broker.id;
                    const isBusy = busyId === broker.id;

                    return (
                      <div
                        key={broker.id}
                        onClick={
                          (broker.id === "angelone" ||
                            broker.id === "groww" ||
                            broker.id === "dhan" ||
                            broker.id === "zerodha" ||
                            broker.id === "upstox" ||
                            broker.id === "icicidirect" ||
                            broker.id === "hdfcsky" ||
                            broker.id === "kotakneo" ||
                            broker.id === "5paisa" ||
                            broker.id === "fyers" ||
                            broker.id === "motilal" ||
                            broker.id === "aliceblue") &&
                          !connection
                            ? () => openBrokerAuth(broker)
                            : undefined
                        }
                        className={`group flex flex-col justify-between rounded-2xl border p-4 transition ${
                          (broker.id === "angelone" ||
                            broker.id === "groww" ||
                            broker.id === "dhan" ||
                            broker.id === "zerodha" ||
                            broker.id === "upstox" ||
                            broker.id === "icicidirect" ||
                            broker.id === "hdfcsky" ||
                            broker.id === "kotakneo" ||
                            broker.id === "5paisa" ||
                            broker.id === "fyers" ||
                            broker.id === "motilal" ||
                            broker.id === "aliceblue") &&
                          !connection
                            ? "cursor-pointer"
                            : ""
                        } ${
                          isActive
                            ? "border-emerald-500/70 bg-emerald-500/10"
                            : connection
                              ? "border-slate-600 bg-slate-800/70"
                              : "border-slate-800 bg-slate-950/50 hover:border-slate-600 hover:bg-slate-800/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl shadow-md ring-1 ring-white/10 transition group-hover:scale-105">
                                <BrokerLogo brokerId={broker.id} size={46} />
                              </div>
                              <div>
                                <h3 className="text-sm font-semibold text-white">
                                  {broker.name}
                                </h3>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  {broker.segments.join(" • ")}
                                </p>
                              </div>
                            </div>

                            {isActive ? (
                              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                                ACTIVE
                              </span>
                            ) : connection ? (
                              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300 ring-1 ring-sky-500/30">
                                LINKED
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-3 text-xs leading-relaxed text-slate-400">
                            {broker.tagline}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                          {connection ? (
                            <>
                              <span className="font-mono text-[11px] text-slate-300">
                                ID: {connection.clientId}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {!isActive && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleActivate(broker.id)}
                                    className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/30"
                                  >
                                    Set Active
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openBrokerAuth(broker)}
                                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300"
                                >
                                  Setup
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDisconnect(broker.id)}
                                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
                                >
                                  Unlink
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                                {broker.authType === "oauth"
                                  ? "OAuth 2.0"
                                  : "API Key"}
                              </span>
                              <button
                                type="button"
                                onClick={() => openBrokerAuth(broker)}
                                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-slate-700 transition hover:bg-emerald-500 hover:text-slate-950 hover:ring-emerald-400"
                              >
                                Connect
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
