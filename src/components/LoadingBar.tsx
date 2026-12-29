import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { THEME } from "../config";

interface LoadingBarProps {
  progress: number;
  visible: boolean;
}

export function LoadingBar({ progress, visible }: LoadingBarProps) {
  if (!visible) return null;

  const widthPercent = `${Math.min(100, Math.max(6, Math.round(progress * 100)))}%` as const;

  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: widthPercent }]} />
    </View>
  );
}

interface InitialSplashProps {
  visible: boolean;
}

export function InitialSplash({ visible }: InitialSplashProps) {
  if (!visible) return null;

  return (
    <View style={styles.splash}>
      <View style={styles.logoBadge}>
        <Text style={styles.logoText}>SG</Text>
      </View>
      <Text style={styles.title}>StreetGains Demo</Text>
      <Text style={styles.subtitle}>NSE / BSE Equities Terminal</Text>
      <ActivityIndicator
        size="small"
        color={THEME.accent}
        style={styles.spinner}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 3,
    width: "100%",
    backgroundColor: THEME.surface,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: THEME.accent,
  },
  splash: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: THEME.bg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 20,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: THEME.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoText: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.bg,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: THEME.text,
  },
  subtitle: {
    fontSize: 13,
    color: THEME.muted,
    marginTop: 4,
  },
  spinner: {
    marginTop: 24,
  },
});
