import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { THEME } from "../config";

interface ErrorViewProps {
  url: string;
  message?: string | null;
  onRetry: () => void;
  onOpenBrowser: () => void;
}

export function ErrorView({
  url,
  message,
  onRetry,
  onOpenBrowser,
}: ErrorViewProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>!</Text>
        </View>

        <Text style={styles.title}>Cannot reach demo server</Text>
        <Text style={styles.description}>
          {message ||
            "Make sure the Next.js server is running and port forwarding is active."}
        </Text>

        <View style={styles.urlBox}>
          <Text style={styles.urlLabel}>TARGET URL</Text>
          <Text style={styles.urlText} numberOfLines={2}>
            {url}
          </Text>
        </View>

        <View style={styles.tipsBox}>
          <Text style={styles.tipsTitle}>Local emulator checklist:</Text>
          <Text style={styles.tipItem}>1. Run npm run dev in sg-order-place</Text>
          <Text style={styles.tipItem}>
            2. Run: adb reverse tcp:3000 tcp:3000
          </Text>
          <Text style={styles.tipItem}>
            3. Or set EXPO_PUBLIC_WEB_APP_URL=http://10.0.2.2:3000
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onRetry}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>

          <Pressable
            onPress={onOpenBrowser}
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryBtnText}>Open in Browser</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: THEME.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    zIndex: 30,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: THEME.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 24,
    alignItems: "center",
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  badgeText: {
    color: THEME.danger,
    fontSize: 22,
    fontWeight: "800",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.text,
    textAlign: "center",
  },
  description: {
    fontSize: 13,
    color: THEME.muted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  urlBox: {
    width: "100%",
    backgroundColor: THEME.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 16,
  },
  urlLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: THEME.muted,
    letterSpacing: 0.8,
  },
  urlText: {
    fontSize: 12,
    color: THEME.accent,
    marginTop: 4,
    fontFamily: "monospace",
  },
  tipsBox: {
    width: "100%",
    backgroundColor: "rgba(16, 185, 129, 0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    padding: 12,
    marginTop: 12,
  },
  tipsTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.text,
    marginBottom: 4,
  },
  tipItem: {
    fontSize: 11,
    color: THEME.muted,
    lineHeight: 17,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 18,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: THEME.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: {
    color: THEME.bg,
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: THEME.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: THEME.text,
    fontSize: 13,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.8,
  },
});
