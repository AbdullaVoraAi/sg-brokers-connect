import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Linking, Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import type {
  ShouldStartLoadRequest,
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
  WebViewProgressEvent,
} from "react-native-webview/lib/WebViewTypes";
import { ErrorView } from "./src/components/ErrorView";
import { InitialSplash, LoadingBar } from "./src/components/LoadingBar";
import { shouldLoadInWebView, THEME, WEB_APP_URL } from "./src/config";

SplashScreen.preventAutoHideAsync().catch(() => {});

function TradingWebViewShell() {
  const webViewRef = useRef<WebView<object>>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentUrl, setCurrentUrl] = useState(WEB_APP_URL);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (errorMessage) {
          return false;
        }
        if (canGoBack && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      },
    );

    return () => subscription.remove();
  }, [canGoBack, errorMessage]);

  const handleOpenExternal = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

  const handleShouldStartLoadWithRequest = useCallback(
    (request: ShouldStartLoadRequest) => {
      const targetUrl = request.url;
      if (shouldLoadInWebView(targetUrl)) {
        return true;
      }
      handleOpenExternal(targetUrl);
      return false;
    },
    [handleOpenExternal],
  );

  const handleOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      const targetUrl = event.nativeEvent.targetUrl;
      if (!targetUrl) return;

      if (shouldLoadInWebView(targetUrl)) {
        setCurrentUrl(targetUrl);
      } else {
        handleOpenExternal(targetUrl);
      }
    },
    [handleOpenExternal],
  );

  const handleNavigationStateChange = useCallback(
    (navState: WebViewNavigation) => {
      setCanGoBack(navState.canGoBack);
    },
    [],
  );

  const handleLoadProgress = useCallback((event: WebViewProgressEvent) => {
    setProgress(event.nativeEvent.progress);
  }, []);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
  }, []);

  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    setInitialLoaded(true);
  }, []);

  const handleError = useCallback((event: WebViewErrorEvent) => {
    const { description, code } = event.nativeEvent;
    setIsLoading(false);
    setInitialLoaded(true);
    setErrorMessage(
      description
        ? `${description} (code: ${code})`
        : "Unable to connect to the local server.",
    );
  }, []);

  const handleHttpError = useCallback((event: WebViewHttpErrorEvent) => {
    const { statusCode, description, url } = event.nativeEvent;
    if (statusCode >= 500 && url.startsWith(WEB_APP_URL)) {
      setIsLoading(false);
      setInitialLoaded(true);
      setErrorMessage(
        `Server returned HTTP ${statusCode}${description ? `: ${description}` : ""}`,
      );
    }
  }, []);

  const handleRetry = useCallback(() => {
    setErrorMessage(null);
    setIsLoading(true);
    if (currentUrl !== WEB_APP_URL) {
      setCurrentUrl(WEB_APP_URL);
    } else {
      webViewRef.current?.reload();
    }
  }, [currentUrl]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style="light" />

      <LoadingBar progress={progress} visible={isLoading && !errorMessage} />

      <View style={styles.webContainer}>
        <WebView<object>
          ref={webViewRef}
          source={{ uri: currentUrl }}
          style={styles.webView}
          javaScriptEnabled
          domStorageEnabled
          thirdPartyCookiesEnabled
          sharedCookiesEnabled
          setSupportMultipleWindows={false}
          pullToRefreshEnabled
          allowsBackForwardNavigationGestures
          mixedContentMode="compatibility"
          originWhitelist={["*"]}
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onOpenWindow={handleOpenWindow}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadProgress={handleLoadProgress}
          onLoadStart={handleLoadStart}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
          onHttpError={handleHttpError}
          startInLoadingState={false}
          overScrollMode="never"
        />

        <InitialSplash visible={!initialLoaded && !errorMessage} />

        {errorMessage && (
          <ErrorView
            url={WEB_APP_URL}
            message={errorMessage}
            onRetry={handleRetry}
            onOpenBrowser={() => handleOpenExternal(WEB_APP_URL)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <TradingWebViewShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  webContainer: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  webView: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
});
